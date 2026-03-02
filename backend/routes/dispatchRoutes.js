const express = require('express');
const router = express.Router();
const db = require('../config/db');
const authMiddleware = require('../middleware/authMiddleware');

const STATUS_VALUES = ['Pending', 'Packed', 'Dispatched', 'In Transit', 'Delivered', 'Returned'];
const PRIORITY_VALUES = ['High', 'Medium', 'Low'];
const STOCK_DEDUCT_STATUSES = new Set(['Dispatched', 'In Transit', 'Delivered']);
const STATUS_CACHE_TTL_MS = 60 * 1000;

let cachedStatusEnumInfo = {
  fetchedAt: 0,
  supportsExtended: true,
};

const generateDispatchNumber = () => {
  const prefix = 'DIS';
  const timestamp = Date.now().toString().slice(-6);
  const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
  return `${prefix}-${timestamp}-${random}`;
};

const createHttpError = (statusCode, message, details) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  error.details = details;
  return error;
};

const normalizeStatus = (status) => {
  if (!status) return 'Pending';
  if (status === 'Shipped') return 'Dispatched';
  if (status === 'Cancelled') return 'Returned';
  return status;
};

const isDeductibleStatus = (status) => STOCK_DEDUCT_STATUSES.has(normalizeStatus(status));

const getSupportsExtendedStatus = async () => {
  const now = Date.now();
  if (now - cachedStatusEnumInfo.fetchedAt < STATUS_CACHE_TTL_MS) {
    return cachedStatusEnumInfo.supportsExtended;
  }

  try {
    const [rows] = await db.query("SHOW COLUMNS FROM dispatches LIKE 'status'");
    const type = rows?.[0]?.Type || rows?.[0]?.type || '';
    const supportsExtended =
      type.includes("'Dispatched'") && type.includes("'In Transit'") && type.includes("'Returned'");

    cachedStatusEnumInfo = {
      fetchedAt: now,
      supportsExtended,
    };
    return supportsExtended;
  } catch (error) {
    // Fallback assumes extended schema; create/update catches DB errors if not.
    cachedStatusEnumInfo = {
      fetchedAt: now,
      supportsExtended: true,
    };
    return true;
  }
};

const toDbStatus = async (statusInput) => {
  const normalized = normalizeStatus(statusInput);
  const supportsExtended = await getSupportsExtendedStatus();

  if (supportsExtended) {
    return normalized;
  }

  // Legacy enum fallback: map new statuses to old schema to keep CRUD functional.
  if (normalized === 'Pending' || normalized === 'Packed') return 'Pending';
  if (normalized === 'Dispatched' || normalized === 'In Transit') return 'Shipped';
  if (normalized === 'Delivered') return 'Delivered';
  if (normalized === 'Returned') return 'Cancelled';
  return 'Pending';
};

const getOrCreateInventoryRow = async (connection, productName, lockForUpdate = true) => {
  let query = 'SELECT * FROM inventory_items WHERE product_name = ?';
  if (lockForUpdate) {
    query += ' FOR UPDATE';
  }

  let [rows] = await connection.query(query, [productName]);

  if (rows.length === 0) {
    await connection.query(
      'INSERT INTO inventory_items (product_name, available_stock, low_stock_threshold) VALUES (?, ?, ?)',
      [productName, 100, 20]
    );
    [rows] = await connection.query(query, [productName]);
  }

  return rows[0];
};

const getStockCheckResult = (inventory, requestedQty) => {
  const available = Number(inventory.available_stock || 0);
  const threshold = Number(inventory.low_stock_threshold || 0);
  const remaining = available - requestedQty;

  if (available < requestedQty) {
    return {
      status: 'insufficient',
      availableStock: available,
      requiredQuantity: requestedQty,
      lowStockThreshold: threshold,
      message: `Insufficient stock. Available: ${available}, required: ${requestedQty}.`,
    };
  }

  if (remaining <= threshold) {
    return {
      status: 'low',
      availableStock: available,
      requiredQuantity: requestedQty,
      lowStockThreshold: threshold,
      message: `Low stock warning. Remaining after dispatch: ${remaining}.`,
    };
  }

  return {
    status: 'ok',
    availableStock: available,
    requiredQuantity: requestedQty,
    lowStockThreshold: threshold,
    message: `Stock available. Remaining after dispatch: ${remaining}.`,
  };
};

const deductStock = async (connection, productName, quantity) => {
  const inventory = await getOrCreateInventoryRow(connection, productName, true);
  const available = Number(inventory.available_stock || 0);

  if (available < quantity) {
    throw createHttpError(400, 'Insufficient stock for dispatch.', {
      product_name: productName,
      available_stock: available,
      required_quantity: quantity,
    });
  }

  await connection.query(
    'UPDATE inventory_items SET available_stock = available_stock - ? WHERE id = ?',
    [quantity, inventory.id]
  );
};

const restoreStock = async (connection, productName, quantity) => {
  const inventory = await getOrCreateInventoryRow(connection, productName, true);
  await connection.query(
    'UPDATE inventory_items SET available_stock = available_stock + ? WHERE id = ?',
    [quantity, inventory.id]
  );
};

// Real-time stock check endpoint
router.get('/inventory/check', authMiddleware, async (req, res) => {
  try {
    const productName = (req.query.product_name || '').trim();
    const quantity = Number(req.query.quantity || 1);

    if (!productName) {
      return res.status(400).json({ message: 'product_name is required' });
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      return res.status(400).json({ message: 'quantity must be a positive number' });
    }

    const connection = await db.getConnection();
    try {
      const inventory = await getOrCreateInventoryRow(connection, productName, false);
      const result = getStockCheckResult(inventory, quantity);
      res.json({
        product_name: productName,
        ...result,
      });
    } finally {
      connection.release();
    }
  } catch (error) {
    console.error('Error checking inventory:', error);
    res.status(500).json({ message: 'Error checking inventory', error: error.message });
  }
});

// Low stock alert list
router.get('/inventory/alerts', authMiddleware, async (req, res) => {
  try {
    const [items] = await db.query(
      `SELECT id, product_name, available_stock, low_stock_threshold, updated_at
       FROM inventory_items
       WHERE available_stock <= low_stock_threshold
       ORDER BY available_stock ASC, product_name ASC`
    );

    res.json({ alerts: items });
  } catch (error) {
    console.error('Error fetching low stock alerts:', error);
    res.status(500).json({ message: 'Error fetching low stock alerts', error: error.message });
  }
});

// Get all dispatches with filters, pagination and optional sorting
router.get('/', authMiddleware, async (req, res) => {
  try {
    const { search, mode, status, priority, page = 1, limit = 6, sortBy, sortOrder } = req.query;

    let query = 'SELECT * FROM dispatches WHERE 1=1';
    const params = [];

    if (search) {
      query += ' AND (client_name LIKE ? OR product_name LIKE ? OR destination LIKE ?)';
      params.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }

    if (mode) {
      query += ' AND mode_of_transport = ?';
      params.push(mode);
    }

    if (status) {
      query += ' AND status = ?';
      params.push(await toDbStatus(status));
    }

    if (priority) {
      query += ' AND priority = ?';
      params.push(priority);
    }

    const allowedSorts = [
      'id',
      'dispatch_number',
      'client_name',
      'product_name',
      'quantity',
      'unit_price',
      'total_price',
      'mode_of_transport',
      'status',
      'priority',
      'dispatch_date',
      'created_at',
    ];
    if (sortBy && allowedSorts.includes(sortBy)) {
      const order = sortOrder && sortOrder.toLowerCase() === 'desc' ? 'DESC' : 'ASC';
      query += ` ORDER BY ${sortBy} ${order}`;
    } else {
      query += ' ORDER BY created_at DESC';
    }

    const offset = (page - 1) * limit;
    query += ' LIMIT ? OFFSET ?';
    params.push(parseInt(limit, 10), parseInt(offset, 10));

    const [dispatches] = await db.query(query, params);

    let countQuery = 'SELECT COUNT(*) as total FROM dispatches WHERE 1=1';
    const countParams = [];

    if (search) {
      countQuery += ' AND (client_name LIKE ? OR product_name LIKE ? OR destination LIKE ?)';
      countParams.push(`%${search}%`, `%${search}%`, `%${search}%`);
    }
    if (mode) {
      countQuery += ' AND mode_of_transport = ?';
      countParams.push(mode);
    }
    if (status) {
      countQuery += ' AND status = ?';
      countParams.push(await toDbStatus(status));
    }
    if (priority) {
      countQuery += ' AND priority = ?';
      countParams.push(priority);
    }

    const [countResult] = await db.query(countQuery, countParams);
    const total = countResult[0].total;

    res.json({
      dispatches,
      pagination: {
        page: parseInt(page, 10),
        limit: parseInt(limit, 10),
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error('Error fetching dispatches:', error);
    res.status(500).json({ message: 'Error fetching dispatches', error: error.message });
  }
});

// Get single dispatch
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const [dispatches] = await db.query('SELECT * FROM dispatches WHERE id = ?', [req.params.id]);

    if (dispatches.length === 0) {
      return res.status(404).json({ message: 'Dispatch not found' });
    }

    res.json(dispatches[0]);
  } catch (error) {
    console.error('Error fetching dispatch:', error);
    res.status(500).json({ message: 'Error fetching dispatch', error: error.message });
  }
});

// Create dispatch
router.post('/', authMiddleware, async (req, res) => {
  const connection = await db.getConnection();
  try {
    const {
      client_name,
      product_name,
      quantity,
      unit_price,
      mode_of_transport,
      destination,
      dispatch_date,
      notes,
      status,
      priority,
    } = req.body;

    const normalizedStatus = normalizeStatus(status);
    const dbStatus = await toDbStatus(normalizedStatus);
    const normalizedPriority = priority || 'Medium';
    const quantityValue = Number(quantity);
    const unitPriceValue = Number(unit_price || 0);

    if (!client_name || !product_name || !quantity || !mode_of_transport || !destination) {
      throw createHttpError(400, 'Please provide all required fields');
    }

    if (!Number.isFinite(quantityValue) || quantityValue <= 0) {
      throw createHttpError(400, 'Quantity must be a positive number');
    }

    if (!Number.isFinite(unitPriceValue) || unitPriceValue < 0) {
      throw createHttpError(400, 'Unit price must be zero or positive');
    }

    if (!STATUS_VALUES.includes(normalizedStatus)) {
      throw createHttpError(400, 'Invalid status value');
    }

    if (!PRIORITY_VALUES.includes(normalizedPriority)) {
      throw createHttpError(400, 'Invalid priority value');
    }

    const dispatch_number = generateDispatchNumber();
    const total_price = (quantityValue * unitPriceValue).toFixed(2);
    let stockDeducted = 0;

    await connection.beginTransaction();

    if (isDeductibleStatus(normalizedStatus)) {
      await deductStock(connection, product_name, quantityValue);
      stockDeducted = 1;
    } else {
      await getOrCreateInventoryRow(connection, product_name, true);
    }

    const [result] = await connection.query(
      `INSERT INTO dispatches (
        dispatch_number, client_name, product_name, quantity, unit_price, total_price,
        mode_of_transport, destination, dispatch_date, notes, status, priority, stock_deducted
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        dispatch_number,
        client_name,
        product_name,
        quantityValue,
        unitPriceValue,
        total_price,
        mode_of_transport,
        destination,
        dispatch_date || null,
        notes || '',
        dbStatus,
        normalizedPriority,
        stockDeducted,
      ]
    );

    const [newDispatch] = await connection.query('SELECT * FROM dispatches WHERE id = ?', [result.insertId]);
    await connection.commit();

    res.status(201).json({
      success: true,
      message: 'Dispatch created successfully',
      dispatch: newDispatch[0],
    });
  } catch (error) {
    await connection.rollback();
    console.error('Error creating dispatch:', error);
    res.status(error.statusCode || 500).json({
      message: error.message || 'Error creating dispatch',
      error: error.details || error.message,
    });
  } finally {
    connection.release();
  }
});

// Update dispatch
router.put('/:id', authMiddleware, async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      'SELECT * FROM dispatches WHERE id = ? FOR UPDATE',
      [req.params.id]
    );
    if (existingRows.length === 0) {
      throw createHttpError(404, 'Dispatch not found');
    }

    const existing = existingRows[0];
    const next = {
      client_name: req.body.client_name ?? existing.client_name,
      product_name: req.body.product_name ?? existing.product_name,
      quantity: Number(req.body.quantity ?? existing.quantity),
      unit_price: Number(req.body.unit_price ?? existing.unit_price ?? 0),
      mode_of_transport: req.body.mode_of_transport ?? existing.mode_of_transport,
      destination: req.body.destination ?? existing.destination,
      dispatch_date: req.body.dispatch_date ?? existing.dispatch_date,
      notes: req.body.notes ?? existing.notes,
      status: normalizeStatus(req.body.status ?? existing.status),
      priority: req.body.priority ?? existing.priority ?? 'Medium',
    };

    if (!next.client_name || !next.product_name || !next.mode_of_transport || !next.destination) {
      throw createHttpError(400, 'Please provide all required fields');
    }

    if (!Number.isFinite(next.quantity) || next.quantity <= 0) {
      throw createHttpError(400, 'Quantity must be a positive number');
    }

    if (!Number.isFinite(next.unit_price) || next.unit_price < 0) {
      throw createHttpError(400, 'Unit price must be zero or positive');
    }

    if (!STATUS_VALUES.includes(next.status)) {
      throw createHttpError(400, 'Invalid status value');
    }

    if (!PRIORITY_VALUES.includes(next.priority)) {
      throw createHttpError(400, 'Invalid priority value');
    }

    const dbStatus = await toDbStatus(next.status);

    const wasDeducted = Number(existing.stock_deducted || 0) === 1;
    const shouldBeDeducted = isDeductibleStatus(next.status);
    let nextStockDeducted = wasDeducted ? 1 : 0;

    if (wasDeducted && !shouldBeDeducted) {
      await restoreStock(connection, existing.product_name, Number(existing.quantity));
      nextStockDeducted = 0;
    } else if (!wasDeducted && shouldBeDeducted) {
      await deductStock(connection, next.product_name, next.quantity);
      nextStockDeducted = 1;
    } else if (wasDeducted && shouldBeDeducted) {
      const oldQuantity = Number(existing.quantity);
      if (existing.product_name !== next.product_name) {
        await restoreStock(connection, existing.product_name, oldQuantity);
        await deductStock(connection, next.product_name, next.quantity);
      } else {
        const delta = next.quantity - oldQuantity;
        if (delta > 0) {
          await deductStock(connection, next.product_name, delta);
        } else if (delta < 0) {
          await restoreStock(connection, next.product_name, Math.abs(delta));
        }
      }
      nextStockDeducted = 1;
    } else {
      // keep inventory item fresh even when not deducting
      await getOrCreateInventoryRow(connection, next.product_name, true);
    }

    const totalPrice = (next.quantity * next.unit_price).toFixed(2);

    await connection.query(
      `UPDATE dispatches
       SET client_name = ?, product_name = ?, quantity = ?, unit_price = ?, total_price = ?,
           mode_of_transport = ?, destination = ?, dispatch_date = ?, notes = ?, status = ?,
           priority = ?, stock_deducted = ?
       WHERE id = ?`,
      [
        next.client_name,
        next.product_name,
        next.quantity,
        next.unit_price,
        totalPrice,
        next.mode_of_transport,
        next.destination,
        next.dispatch_date || null,
        next.notes || '',
        dbStatus,
        next.priority,
        nextStockDeducted,
        req.params.id,
      ]
    );

    const [updatedDispatch] = await connection.query('SELECT * FROM dispatches WHERE id = ?', [req.params.id]);
    await connection.commit();

    res.json({
      success: true,
      message: 'Dispatch updated successfully',
      dispatch: updatedDispatch[0],
    });
  } catch (error) {
    await connection.rollback();
    console.error('Error updating dispatch:', error);
    res.status(error.statusCode || 500).json({
      message: error.message || 'Error updating dispatch',
      error: error.details || error.message,
    });
  } finally {
    connection.release();
  }
});

// Delete dispatch (cancel order)
router.delete('/:id', authMiddleware, async (req, res) => {
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();

    const [existingRows] = await connection.query(
      'SELECT * FROM dispatches WHERE id = ? FOR UPDATE',
      [req.params.id]
    );
    if (existingRows.length === 0) {
      throw createHttpError(404, 'Dispatch not found');
    }

    const existing = existingRows[0];
    if (Number(existing.stock_deducted || 0) === 1) {
      await restoreStock(connection, existing.product_name, Number(existing.quantity));
    }

    await connection.query('DELETE FROM dispatches WHERE id = ?', [req.params.id]);
    await connection.commit();

    res.json({
      success: true,
      message: 'Dispatch deleted successfully',
    });
  } catch (error) {
    await connection.rollback();
    console.error('Error deleting dispatch:', error);
    res.status(error.statusCode || 500).json({
      message: error.message || 'Error deleting dispatch',
      error: error.details || error.message,
    });
  } finally {
    connection.release();
  }
});

module.exports = router;
