const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const multer = require('multer');
const path = require('path');
const { v4: uuidv4 } = require('uuid');
const { query } = require('../db');
const { jwtSecret } = require('../config');
const { authRequired } = require('../middleware/auth');
const { resolveRestaurantForUser } = require('../utils/restaurant');

const router = express.Router();
const uploadsDir = path.resolve(__dirname, '../../uploads');

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadsDir),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname || '').toLowerCase();
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
  },
});
const upload = multer({ storage });

function toCents(price) {
  const num = Number(price);
  if (Number.isNaN(num)) return null;
  return Math.round(num * 100);
}

function fromCents(cents) {
  const n = Number(cents || 0);
  return Number((n / 100).toFixed(2));
}

async function getUserByEmail(email) {
  const rows = await query(
    `SELECT u.id, u.name, u.email, u.password_hash, r.name AS role_name
     FROM users u
     LEFT JOIN roles r ON r.id = u.role_id
     WHERE u.email = ?
     LIMIT 1`,
    [email]
  );
  return rows[0] || null;
}

router.post('/login', async (req, res) => {
  try {
    const { email, password, restaurantId } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'Email and password are required' });
    }

    const user = await getUserByEmail(email);
    if (!user || !user.password_hash) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const isBcrypt = user.password_hash.startsWith('$2a$') || user.password_hash.startsWith('$2b$');
    const ok = isBcrypt
      ? await bcrypt.compare(password, user.password_hash)
      : user.password_hash === password;

    if (!ok) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const restaurant = await resolveRestaurantForUser(user.id, restaurantId);
    const token = jwt.sign(
      {
        sub: user.id,
        email: user.email,
        restaurantId: restaurant ? restaurant.id : null,
      },
      jwtSecret,
      { expiresIn: '7d' }
    );

    return res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role_name || null,
      },
      restaurant: restaurant || null,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Login failed', error: error.message });
  }
});

router.post('/signup', async (req, res) => {
  try {
    const { name, email, phone, password, restaurantName } = req.body;
    if (!email || !password || !restaurantName) {
      return res.status(400).json({ message: 'Email, password and restaurantName are required' });
    }

    const existing = await getUserByEmail(email);
    if (existing) {
      return res.status(409).json({ message: 'Email already in use' });
    }

    const hashed = await bcrypt.hash(password, 10);

    const roleRows = await query(`SELECT id FROM roles WHERE name = 'restaurant_owner' LIMIT 1`);
    const roleId = roleRows[0] ? roleRows[0].id : null;

    const userId = uuidv4();
    await query(
      `INSERT INTO users (id, name, email, phone, password_hash, role_id)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [userId, name || null, email, phone || null, hashed, roleId]
    );

    const restaurantId = uuidv4();
    await query(
      `INSERT INTO restaurants (id, owner_id, name, status)
       VALUES (?, ?, ?, 'active')`,
      [restaurantId, userId, restaurantName]
    );

    const token = jwt.sign({ sub: userId, email, restaurantId }, jwtSecret, { expiresIn: '7d' });
    return res.status(201).json({ token, user: { id: userId, name, email }, restaurant: { id: restaurantId, name: restaurantName } });
  } catch (error) {
    return res.status(500).json({ message: 'Signup failed', error: error.message });
  }
});

router.get('/menu', authRequired, async (req, res) => {
  try {
    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const items = await query(
      `SELECT
         mi.id,
         mi.name,
         mi.description,
         mi.price_cents,
         mi.active,
         mi.created_at,
         (
           SELECT mii.image_url
           FROM menu_item_images mii
           WHERE mii.menu_item_id = mi.id
           LIMIT 1
         ) AS image
       FROM menu_items mi
       WHERE mi.restaurant_id = ?
       ORDER BY mi.created_at DESC`,
      [restaurant.id]
    );

    return res.json({
      items: items.map((it) => ({
        id: it.id,
        name: it.name,
        description: it.description,
        price: fromCents(it.price_cents),
        active: Boolean(it.active),
        image: it.image,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load menu', error: error.message });
  }
});

router.post('/menu/add', authRequired, upload.single('image'), async (req, res) => {
  try {
    const { name, description, price, categoryId } = req.body;
    if (!name || !price) {
      return res.status(400).json({ message: 'name and price are required' });
    }

    const cents = toCents(price);
    if (cents === null) {
      return res.status(400).json({ message: 'Invalid price' });
    }

    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const menuItemId = uuidv4();
    await query(
      `INSERT INTO menu_items (id, restaurant_id, category_id, name, description, price_cents, active)
       VALUES (?, ?, ?, ?, ?, ?, 1)`,
      [menuItemId, restaurant.id, categoryId || null, name, description || null, cents]
    );

    let imageUrl = null;
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
      await query(
        `INSERT INTO menu_item_images (id, menu_item_id, image_url)
         VALUES (?, ?, ?)`,
        [uuidv4(), menuItemId, imageUrl]
      );
    }

    return res.status(201).json({
      id: menuItemId,
      name,
      description: description || null,
      price: fromCents(cents),
      image: imageUrl,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to add item', error: error.message });
  }
});

router.put('/menu/update/:id', authRequired, upload.single('image'), async (req, res) => {
  try {
    const { id } = req.params;
    const { name, description, price, active } = req.body;

    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const currentRows = await query(
      `SELECT id, price_cents
       FROM menu_items
       WHERE id = ? AND restaurant_id = ?
       LIMIT 1`,
      [id, restaurant.id]
    );

    if (!currentRows.length) {
      return res.status(404).json({ message: 'Menu item not found' });
    }

    const current = currentRows[0];
    const cents = price !== undefined ? toCents(price) : current.price_cents;
    if (cents === null) {
      return res.status(400).json({ message: 'Invalid price' });
    }

    await query(
      `UPDATE menu_items
       SET name = COALESCE(?, name),
           description = COALESCE(?, description),
           price_cents = ?,
           active = CASE WHEN ? IS NULL THEN active ELSE ? END
       WHERE id = ?`,
      [name || null, description || null, cents, active, active, id]
    );

    let imageUrl = null;
    if (req.file) {
      imageUrl = `/uploads/${req.file.filename}`;
      await query(`DELETE FROM menu_item_images WHERE menu_item_id = ?`, [id]);
      await query(
        `INSERT INTO menu_item_images (id, menu_item_id, image_url)
         VALUES (?, ?, ?)`,
        [uuidv4(), id, imageUrl]
      );
    }

    return res.json({
      id,
      name,
      description,
      price: fromCents(cents),
      image: imageUrl,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to update item', error: error.message });
  }
});

router.delete('/menu/delete/:id', authRequired, async (req, res) => {
  try {
    const { id } = req.params;
    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const result = await query(
      `DELETE FROM menu_items
       WHERE id = ? AND restaurant_id = ?`,
      [id, restaurant.id]
    );

    if (!result.affectedRows) {
      return res.status(404).json({ message: 'Menu item not found' });
    }

    return res.json({ success: true });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to delete item', error: error.message });
  }
});

router.get('/dashboard', authRequired, async (req, res) => {
  try {
    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const [today] = await query(
      `SELECT
         COUNT(*) AS todaysOrders,
         SUM(CASE WHEN status IN ('pending','confirmed','preparing','ready_for_pickup','assigned','picked_up') THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS completed,
         SUM(COALESCE(total_cents, 0)) AS revenueCents
       FROM orders
       WHERE restaurant_id = ?
         AND DATE(created_at) = CURDATE()`,
      [restaurant.id]
    );

    const recentOrders = await query(
      `SELECT
         o.id,
         o.status,
         o.total_cents,
         o.created_at,
         COALESCE(u.name, u.email, 'Unknown Customer') AS customer_name
       FROM orders o
       LEFT JOIN users u ON u.id = o.customer_id
       WHERE o.restaurant_id = ?
       ORDER BY o.created_at DESC
       LIMIT 10`,
      [restaurant.id]
    );

    return res.json({
      stats: {
        todaysOrders: Number(today?.todaysOrders || 0),
        pending: Number(today?.pending || 0),
        completed: Number(today?.completed || 0),
        revenue: fromCents(today?.revenueCents || 0),
      },
      recentOrders: recentOrders.map((o) => ({
        id: o.id,
        name: o.customer_name,
        status: o.status,
        total: fromCents(o.total_cents),
        createdAt: o.created_at,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load dashboard', error: error.message });
  }
});

router.get('/orders', authRequired, async (req, res) => {
  try {
    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const orders = await query(
      `SELECT
         o.id,
         o.status,
         o.total_cents,
         o.created_at,
         COALESCE(u.name, u.email, 'Unknown Customer') AS customer_name
       FROM orders o
       LEFT JOIN users u ON u.id = o.customer_id
       WHERE o.restaurant_id = ?
       ORDER BY o.created_at DESC
       LIMIT 100`,
      [restaurant.id]
    );

    return res.json({
      items: orders.map((o) => ({
        id: o.id,
        name: o.customer_name,
        status: o.status,
        total: fromCents(o.total_cents),
        time: o.created_at,
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load orders', error: error.message });
  }
});

router.get('/analytics', authRequired, async (req, res) => {
  try {
    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const weeklySales = await query(
      `SELECT
         DATE(created_at) AS date,
         COUNT(*) AS orders_count,
         SUM(COALESCE(total_cents, 0)) AS revenue_cents
       FROM orders
       WHERE restaurant_id = ?
         AND created_at >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
       GROUP BY DATE(created_at)
       ORDER BY DATE(created_at) ASC`,
      [restaurant.id]
    );

    const topItems = await query(
      `SELECT
         COALESCE(oi.name_snapshot, mi.name, 'Unknown Item') AS name,
         SUM(COALESCE(oi.quantity, 0)) AS sold,
         SUM(COALESCE(oi.total_price_cents, 0)) AS revenue_cents
       FROM order_items oi
       INNER JOIN orders o ON o.id = oi.order_id
       LEFT JOIN menu_items mi ON mi.id = oi.menu_item_id
       WHERE o.restaurant_id = ?
         AND o.created_at >= DATE_SUB(CURDATE(), INTERVAL 30 DAY)
       GROUP BY COALESCE(oi.name_snapshot, mi.name, 'Unknown Item')
       ORDER BY sold DESC
       LIMIT 10`,
      [restaurant.id]
    );

    return res.json({
      weeklySales: weeklySales.map((row) => ({
        date: row.date,
        orders: Number(row.orders_count || 0),
        revenue: fromCents(row.revenue_cents || 0),
      })),
      topItems: topItems.map((row) => ({
        name: row.name,
        sold: Number(row.sold || 0),
        revenue: fromCents(row.revenue_cents || 0),
      })),
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load analytics', error: error.message });
  }
});

router.get('/settings', authRequired, async (req, res) => {
  try {
    const restaurant = await resolveRestaurantForUser(req.user.sub, req.user.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ message: 'No restaurant found for this account' });
    }

    const rows = await query(
      `SELECT
         r.id,
         r.name,
         r.description,
         r.phone,
         r.status,
         r.rating_avg,
         a.line1,
         a.line2,
         a.city,
         a.state,
         a.postal_code,
         a.country
       FROM restaurants r
       LEFT JOIN addresses a ON a.id = r.address_id
       WHERE r.id = ?
       LIMIT 1`,
      [restaurant.id]
    );

    const hours = await query(
      `SELECT day_of_week, open_time, close_time
       FROM restaurant_hours
       WHERE restaurant_id = ?
       ORDER BY day_of_week ASC`,
      [restaurant.id]
    );

    return res.json({
      profile: rows[0] || null,
      hours,
    });
  } catch (error) {
    return res.status(500).json({ message: 'Failed to load settings', error: error.message });
  }
});

module.exports = router;
