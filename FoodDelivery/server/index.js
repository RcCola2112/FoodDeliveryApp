const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { init } = require('./db');

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

const PORT = process.env.PORT || 3000;
const jwtSecret = process.env.JWT_SECRET || 'change-me';

async function start() {
  const pool = await init();

  // Simple health check
  app.get('/health', (req, res) => res.json({ ok: true }));

  // Auth: login
  app.post('/auth/login', async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) return res.status(400).json({ error: 'Missing credentials' });
      const [rows] = await pool.query(
        'SELECT id, email, name, phone, password_hash FROM users WHERE email = ? LIMIT 1',
        [email]
      );
      const user = rows[0];
      if (!user) return res.status(401).json({ error: 'User not found' });

      const match = await bcrypt.compare(password, user.password_hash || '');
      if (!match) return res.status(401).json({ error: 'Invalid password' });

      const token = jwt.sign({ sub: user.id, email: user.email }, jwtSecret, { expiresIn: '7d' });
      res.json({ token, user: { id: user.id, email: user.email, name: user.name, phone: user.phone } });
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Users
  app.post('/users', async (req, res) => {
    try {
      const { email, password, name, phone } = req.body;
      if (!email || !password || !name) return res.status(400).json({ error: 'Missing fields' });
      const [dupe] = await pool.query('SELECT id FROM users WHERE email = ? LIMIT 1', [email]);
      if (dupe.length > 0) {
        return res.status(409).json({ error: 'Email already exists' });
      }

      const [newRows] = await pool.query('SELECT UUID() AS id');
      const userId = newRows[0].id;

      const hashed = await bcrypt.hash(password, 10);

      await pool.query(
        'INSERT INTO users (id, email, password_hash, name, phone) VALUES (?, ?, ?, ?, ?)',
        [userId, email, hashed, name, phone || null]
      );

      const [rows] = await pool.query('SELECT id, email, name, phone, created_at FROM users WHERE id = ?', [userId]);
      res.status(201).json(rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.get('/users', async (req, res) => {
    try {
      const [rows] = await pool.query('SELECT id, email, name, phone, created_at FROM users');
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Restaurants
  app.get('/restaurants', async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT id, name, description, rating_avg, created_at FROM restaurants ORDER BY created_at DESC'
      );
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.get('/restaurants/:id', async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT id, name, description, rating_avg, created_at FROM restaurants WHERE id = ? LIMIT 1',
        [req.params.id]
      );
      if (rows.length === 0) return res.status(404).json({ error: 'Restaurant not found' });
      res.json(rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.get('/restaurants/:id/menu', async (req, res) => {
    try {
      const [rows] = await pool.query(
        'SELECT id, restaurant_id, name, description, price_cents, currency, active FROM menu_items WHERE restaurant_id = ? AND active = 1 ORDER BY updated_at DESC',
        [req.params.id]
      );
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  // Orders
  app.post('/orders', async (req, res) => {
    try {
      const { userId, restaurantId, items, subtotal, deliveryFee, serviceFee, total, deliveryAddress } = req.body;
      if (!userId || !restaurantId || !items) return res.status(400).json({ error: 'Missing fields' });

      const [orderIdRows] = await pool.query('SELECT UUID() AS id');
      const orderId = orderIdRows[0].id;

      const subtotalCents = Math.round(Number(subtotal || 0) * 100);
      const deliveryCents = Math.round(Number(deliveryFee || 0) * 100);
      const serviceCents = Math.round(Number(serviceFee || 0) * 100);
      const totalCents = Math.round(Number(total || 0) * 100);

      await pool.query(
        'INSERT INTO orders (id, customer_id, restaurant_id, subtotal_cents, delivery_fee_cents, tax_cents, discount_cents, total_cents, status) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [orderId, userId, restaurantId, subtotalCents, deliveryCents, 0, serviceCents, totalCents, 'pending']
      );

      const itemPromises = items.map((it) => {
        return pool.query(
          'INSERT INTO order_items (id, order_id, menu_item_id, name_snapshot, unit_price_cents, quantity, total_price_cents) VALUES (UUID(), ?, ?, ?, ?, ?, ?)',
          [
            orderId,
            it.menuItemId || null,
            it.name || null,
            Math.round(Number(it.price || 0) * 100),
            Number(it.quantity || 1),
            Math.round(Number(it.price || 0) * Number(it.quantity || 1) * 100),
          ]
        );
      });
      await Promise.all(itemPromises);

      const [rows] = await pool.query('SELECT * FROM orders WHERE id = ?', [orderId]);
      res.status(201).json(rows[0]);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.get('/orders', async (req, res) => {
    try {
      const userId = req.query.userId;
      if (userId) {
        const [rows] = await pool.query('SELECT * FROM orders WHERE customer_id = ? ORDER BY created_at DESC', [userId]);
        return res.json(rows);
      }
      const [rows] = await pool.query('SELECT * FROM orders ORDER BY created_at DESC');
      res.json(rows);
    } catch (err) {
      console.error(err);
      res.status(500).json({ error: 'Server error' });
    }
  });

  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
}

start().catch((err) => {
  console.error('Failed to start server', err);
  process.exit(1);
});
