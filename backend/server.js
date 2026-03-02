require('dotenv').config();
const express = require('express');
const cors = require('cors');
const authRoutes = require('./routes/authRoutes');
const dispatchRoutes = require('./routes/dispatchRoutes');
const errorMiddleware = require('./middleware/errorMiddleware');
const db = require('./config/db');

const app = express();
const PORT = process.env.PORT || 5001;

// Initialize database on startup
db.initDatabase();

// Middleware
app.use(cors());
app.use(express.json());

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/dispatches', dispatchRoutes);

// Dashboard stats endpoint
app.get('/api/dashboard/stats', async (req, res) => {
  try {
    const [totalDispatches] = await db.query('SELECT COUNT(*) as count FROM dispatches');
    const [pendingDispatches] = await db.query("SELECT COUNT(*) as count FROM dispatches WHERE status IN ('Pending', 'Packed')");
    const [shippedDispatches] = await db.query("SELECT COUNT(*) as count FROM dispatches WHERE status IN ('Dispatched', 'In Transit')");
    const [deliveredDispatches] = await db.query("SELECT COUNT(*) as count FROM dispatches WHERE status = 'Delivered'");
    const [revenueResult] = await db.query('SELECT COALESCE(SUM(total_price), 0) as total FROM dispatches');
    const [quantityResult] = await db.query('SELECT COALESCE(SUM(quantity), 0) as total FROM dispatches');
    
    res.json({
      totalDispatches: totalDispatches[0].count,
      pendingDispatches: pendingDispatches[0].count,
      shippedDispatches: shippedDispatches[0].count,
      deliveredDispatches: deliveredDispatches[0].count,
      totalRevenue: parseFloat(revenueResult[0].total || 0),
      totalQuantity: parseInt(quantityResult[0].total || 0)
    });
  } catch (error) {
    res.status(500).json({ message: 'Error fetching stats', error: error.message });
  }
});

// Weekly dispatches endpoint
app.get('/api/dashboard/weekly-dispatches', async (req, res) => {
  try {
    const [dispatches] = await db.query(`
      SELECT DATE(created_at) as date, COUNT(*) as count 
      FROM dispatches 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 7 DAY)
      GROUP BY DATE(created_at)
      ORDER BY date ASC
    `);
    
    // Generate last 7 days with zero counts for missing days
    const result = [];
    for (let i = 6; i >= 0; i--) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      const dateStr = date.toISOString().split('T')[0];
      const found = dispatches.find(d => d.date && d.date.toISOString().split('T')[0] === dateStr);
      result.push({
        date: dateStr,
        day: date.toLocaleDateString('en-US', { weekday: 'short' }),
        count: found ? found.count : 0
      });
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching weekly dispatches', error: error.message });
  }
});

// Monthly data endpoint
app.get('/api/dashboard/monthly-data', async (req, res) => {
  try {
    const [dispatches] = await db.query(`
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as count,
        COALESCE(SUM(total_price), 0) as revenue
      FROM dispatches 
      WHERE created_at >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month ASC
    `);
    
    // Generate last 6 months with data
    const result = [];
    for (let i = 5; i >= 0; i--) {
      const date = new Date();
      date.setMonth(date.getMonth() - i);
      const monthStr = date.toISOString().slice(0, 7);
      const found = dispatches.find(d => d.month === monthStr);
      result.push({
        month: date.toLocaleDateString('en-US', { month: 'short' }),
        count: found ? parseInt(found.count) : 0,
        revenue: found ? parseFloat(found.revenue) : 0
      });
    }
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching monthly data', error: error.message });
  }
});

// Transport mode distribution endpoint
app.get('/api/dashboard/transport-distribution', async (req, res) => {
  try {
    const [dispatches] = await db.query(`
      SELECT 
        mode_of_transport as mode, 
        COUNT(*) as count,
        COALESCE(SUM(quantity), 0) as quantity
      FROM dispatches 
      GROUP BY mode_of_transport
    `);
    
    const modeColors = {
      'Air': '#3B82F6',
      'Sea': '#10B981',
      'Road': '#F59E0B',
      'Rail': '#8B5CF6'
    };
    
    const result = dispatches.map(d => ({
      name: d.mode,
      value: parseInt(d.count),
      quantity: parseInt(d.quantity),
      color: modeColors[d.mode] || '#64748B'
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching transport distribution', error: error.message });
  }
});

// Status distribution endpoint
app.get('/api/dashboard/status-distribution', async (req, res) => {
  try {
    const [dispatches] = await db.query(`
      SELECT status, COUNT(*) as count 
      FROM dispatches 
      GROUP BY status
    `);
    
    const statusColors = {
      'Pending': '#F59E0B',
      'Packed': '#FB923C',
      'Dispatched': '#3B82F6',
      'In Transit': '#6366F1',
      'Delivered': '#10B981',
      'Returned': '#EF4444'
    };
    
    const result = dispatches.map(d => ({
      name: d.status,
      value: parseInt(d.count),
      color: statusColors[d.status] || '#64748B'
    }));
    
    res.json(result);
  } catch (error) {
    res.status(500).json({ message: 'Error fetching status distribution', error: error.message });
  }
});

// Error handling middleware
app.use(errorMiddleware);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
