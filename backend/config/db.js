const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'warehouse_dispatch',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

const STATUS_ENUM_VALUES = [
  'Pending',
  'Packed',
  'Dispatched',
  'In Transit',
  'Delivered',
  'Returned',
  'Shipped',
  'Cancelled',
];

// Initialize database and tables
const initDatabase = async () => {
  try {
    // Create a temporary pool without database to create the database
    const tempPool = mysql.createPool({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: process.env.DB_PASSWORD || '',
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });

    // Create database if not exists
    await tempPool.query(`CREATE DATABASE IF NOT EXISTS warehouse_dispatch`);
    await tempPool.end();

    // Use the database
    await pool.query(`USE warehouse_dispatch`);

    // Create users table if it doesn't exist (do not drop to preserve data)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id INT PRIMARY KEY AUTO_INCREMENT,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        name VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create dispatches table if it doesn't exist.
    await pool.query(`
      CREATE TABLE IF NOT EXISTS dispatches (
        id INT PRIMARY KEY AUTO_INCREMENT,
        dispatch_number VARCHAR(50) UNIQUE NOT NULL,
        client_name VARCHAR(255) NOT NULL,
        product_name VARCHAR(255) NOT NULL,
        quantity INT NOT NULL,
        unit_price DECIMAL(10, 2) DEFAULT 0,
        total_price DECIMAL(10, 2) DEFAULT 0,
        mode_of_transport ENUM('Air', 'Sea', 'Road', 'Rail') NOT NULL,
        destination TEXT NOT NULL,
        dispatch_date DATE,
        notes TEXT,
        status ENUM('Pending', 'Packed', 'Dispatched', 'In Transit', 'Delivered', 'Returned') DEFAULT 'Pending',
        priority ENUM('High', 'Medium', 'Low') DEFAULT 'Medium',
        stock_deducted TINYINT(1) DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // Create inventory table for stock checks and low-stock alerts
    await pool.query(`
      CREATE TABLE IF NOT EXISTS inventory_items (
        id INT PRIMARY KEY AUTO_INCREMENT,
        product_name VARCHAR(255) UNIQUE NOT NULL,
        available_stock INT NOT NULL DEFAULT 0,
        low_stock_threshold INT NOT NULL DEFAULT 20,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
      )
    `);

    // if the old SKU or tracking_id columns still exist from previous schema, drop them so UI stays simple
    try {
      await pool.query(`
        ALTER TABLE dispatches
        DROP COLUMN product_sku
      `);
    } catch (err) {
      if (err && err.errno !== 1091) {
        throw err;
      }
    }
    try {
      await pool.query(`
        ALTER TABLE dispatches
        DROP COLUMN tracking_id
      `);
    } catch (err) {
      if (err && err.errno !== 1091) {
        throw err;
      }
    }

    // Migrate old status values to the new workflow
    // Sanitize any invalid/empty status rows so enum changes do not fail.
    await pool.query(
      `
      UPDATE dispatches
      SET status = 'Pending'
      WHERE status IS NULL
         OR status = ''
         OR status NOT IN (${STATUS_ENUM_VALUES.map(() => '?').join(',')})
      `,
      STATUS_ENUM_VALUES
    ).catch(() => {});

    // Ensure columns exist for older databases
    try {
      await pool.query(`
        ALTER TABLE dispatches
        ADD COLUMN priority ENUM('High', 'Medium', 'Low') DEFAULT 'Medium'
      `);
    } catch (err) {
      if (!err || err.errno !== 1060) {
        throw err;
      }
    }

    try {
      await pool.query(`
        ALTER TABLE dispatches
        ADD COLUMN stock_deducted TINYINT(1) DEFAULT 0
      `);
    } catch (err) {
      if (!err || err.errno !== 1060) {
        throw err;
      }
    }

    // Keep both legacy and new values in enum to prevent "Data truncated" during transition.
    await pool.query(`
      ALTER TABLE dispatches
      MODIFY COLUMN status ENUM('Pending', 'Packed', 'Dispatched', 'In Transit', 'Delivered', 'Returned', 'Shipped', 'Cancelled') DEFAULT 'Pending'
    `).catch((err) => {
      console.warn('Could not alter dispatch status enum:', err.message);
    });

    // Migrate legacy status names to new workflow names.
    await pool.query(`
      UPDATE dispatches
      SET status = 'Dispatched'
      WHERE status = 'Shipped'
    `).catch(() => {});

    await pool.query(`
      UPDATE dispatches
      SET status = 'Returned'
      WHERE status = 'Cancelled'
    `).catch(() => {});

    // Seed inventory with known products if missing
    await pool.query(`
      INSERT IGNORE INTO inventory_items (product_name, available_stock, low_stock_threshold)
      SELECT DISTINCT product_name, 100, 20
      FROM dispatches
      WHERE product_name IS NOT NULL AND product_name <> ''
    `);

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Error initializing database:', error.message);
    console.log('Please ensure MySQL is running and update credentials in backend/.env');
  }
};

module.exports = pool;
module.exports.initDatabase = initDatabase;
