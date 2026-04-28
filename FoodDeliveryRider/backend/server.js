require('dotenv').config({ path: require('path').join(__dirname, '.env') });

const crypto = require('crypto');
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const mysql = require('mysql2/promise');

const app = express();

const port = Number(process.env.PORT || 4000);
const dbHost = process.env.DB_HOST || process.env.MYSQL_HOST || process.env.MYSQLHOST || 'localhost';
const dbPort = Number(process.env.DB_PORT || process.env.MYSQL_PORT || process.env.MYSQLPORT || 3306);
const dbUser = process.env.DB_USER || process.env.MYSQL_USER || process.env.MYSQLUSER;
const dbPassword = process.env.DB_PASSWORD || process.env.MYSQL_PASSWORD || process.env.MYSQLPASSWORD;
const dbName = process.env.DB_NAME || process.env.MYSQL_DATABASE || process.env.MYSQLDATABASE;
const dbSsl = String(process.env.DB_SSL || '').toLowerCase() === 'true';

const pool = mysql.createPool({
  host: dbHost,
  port: dbPort,
  user: dbUser,
  password: dbPassword,
  database: dbName,
  ssl: dbSsl ? { rejectUnauthorized: false } : undefined,
  connectTimeout: 15000,
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

app.use(cors());
app.use(express.json());

function parseJson(value, fallback = null) {
  if (!value) {
    return fallback;
  }

  if (typeof value === 'object') {
    return value;
  }

  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
}

function centsToAmount(value) {
  return Number((Number(value || 0) / 100).toFixed(2));
}

function buildAddress(prefix, row) {
  const parts = [
    row[`${prefix}_line1`],
    row[`${prefix}_line2`],
    row[`${prefix}_city`],
    row[`${prefix}_state`],
    row[`${prefix}_postal_code`],
    row[`${prefix}_country`],
  ].filter(Boolean);

  return parts.join(', ');
}

function toCoordinate(lat, lng) {
  if (lat == null || lng == null) {
    return null;
  }

  return {
    latitude: Number(lat),
    longitude: Number(lng),
  };
}

function haversineKm(origin, destination) {
  if (!origin || !destination) {
    return null;
  }

  const radiusKm = 6371;
  const dLat = ((destination.latitude - origin.latitude) * Math.PI) / 180;
  const dLng = ((destination.longitude - origin.longitude) * Math.PI) / 180;
  const lat1 = (origin.latitude * Math.PI) / 180;
  const lat2 = (destination.latitude * Math.PI) / 180;

  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.sin(dLng / 2) * Math.sin(dLng / 2) * Math.cos(lat1) * Math.cos(lat2);

  return Number((2 * radiusKm * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a))).toFixed(1));
}

function mapOrderRow(row, riderLocation) {
  const restaurantCoords = toCoordinate(row.restaurant_lat, row.restaurant_lng);
  const customerCoords = toCoordinate(row.customer_lat, row.customer_lng);

  return {
    id: row.id,
    status: row.status,
    earnings: centsToAmount(row.delivery_fee_cents),
    pickupDistance: `${haversineKm(riderLocation, restaurantCoords) ?? 0} km`,
    customerDistance: `${haversineKm(restaurantCoords, customerCoords) ?? 0} km`,
    restaurant: {
      id: row.restaurant_id,
      name: row.restaurant_name,
      coords: restaurantCoords,
      address: buildAddress('restaurant', row),
    },
    customer: {
      id: row.customer_id,
      name: row.customer_name || 'Customer',
      address: buildAddress('customer', row),
      coords: customerCoords,
    },
    assignmentStatus: row.assignment_status || null,
    acceptedAt: row.accepted_at || null,
    pickedUpAt: row.picked_up_at || null,
    deliveredAt: row.delivered_at || null,
  };
}

async function getLatestRiderLocation(userId) {
  const [rows] = await pool.query(
    `SELECT lat, lng
     FROM rider_locations
     WHERE rider_id = ?
     ORDER BY recorded_at DESC
     LIMIT 1`,
    [userId]
  );

  if (!rows.length) {
    return null;
  }

  return toCoordinate(rows[0].lat, rows[0].lng);
}

async function getOrderRows(whereClause, params) {
  const [rows] = await pool.query(
    `SELECT
       o.id,
       o.status,
       o.delivery_fee_cents,
       r.id AS restaurant_id,
       r.name AS restaurant_name,
       restaurant_address.line1 AS restaurant_line1,
       restaurant_address.line2 AS restaurant_line2,
       restaurant_address.city AS restaurant_city,
       restaurant_address.state AS restaurant_state,
       restaurant_address.postal_code AS restaurant_postal_code,
       restaurant_address.country AS restaurant_country,
       restaurant_address.latitude AS restaurant_lat,
       restaurant_address.longitude AS restaurant_lng,
       customer.id AS customer_id,
       customer.name AS customer_name,
       customer_address.line1 AS customer_line1,
       customer_address.line2 AS customer_line2,
       customer_address.city AS customer_city,
       customer_address.state AS customer_state,
       customer_address.postal_code AS customer_postal_code,
       customer_address.country AS customer_country,
       customer_address.latitude AS customer_lat,
       customer_address.longitude AS customer_lng,
       assignment.status AS assignment_status,
       assignment.accepted_at,
       assignment.picked_up_at,
       assignment.delivered_at
     FROM orders o
     INNER JOIN restaurants r ON r.id = o.restaurant_id
     LEFT JOIN addresses restaurant_address ON restaurant_address.id = r.address_id
     INNER JOIN users customer ON customer.id = o.customer_id
     LEFT JOIN addresses customer_address ON customer_address.id = o.delivery_address_id
     LEFT JOIN rider_assignments assignment ON assignment.order_id = o.id
     ${whereClause}
     ORDER BY o.created_at DESC`,
    params
  );

  return rows;
}

async function getAvailableOrders() {
  return getOrderRows(
    `WHERE assignment.id IS NULL
       AND o.status IN ('confirmed', 'preparing', 'ready_for_pickup')`,
    []
  );
}

async function getAssignedOrders(userId, deliveredOnly) {
  return getOrderRows(
    `WHERE assignment.rider_id = ?
       AND ${deliveredOnly ? "o.status = 'delivered'" : "o.status NOT IN ('delivered', 'cancelled', 'failed', 'refunded')"}`,
    [userId]
  );
}

async function getRiderProfile(userId) {
  const [rows] = await pool.query(
    `SELECT
       u.id AS user_id,
       u.name,
       u.email,
       u.phone,
       rp.id AS rider_profile_id,
       rp.vehicle,
       rp.status,
       rp.rating_avg,
       rp.on_shift,
       (
         SELECT COUNT(*)
         FROM rider_assignments ra
         INNER JOIN orders o ON o.id = ra.order_id
         WHERE ra.rider_id = u.id AND o.status = 'delivered'
       ) AS deliveries_completed
     FROM users u
     INNER JOIN rider_profiles rp ON rp.user_id = u.id
     WHERE u.id = ?
     LIMIT 1`,
    [userId]
  );

  return rows[0] || null;
}

async function getOrderDetails(orderId) {
  const [orderRows] = await pool.query(
    `SELECT
       o.id,
       o.status,
       o.delivery_fee_cents,
       o.total_cents,
       JSON_UNQUOTE(JSON_EXTRACT(o.metadata, '$.instructions')) AS instructions,
       r.id AS restaurant_id,
       r.name AS restaurant_name,
       restaurant_address.line1 AS restaurant_line1,
       restaurant_address.line2 AS restaurant_line2,
       restaurant_address.city AS restaurant_city,
       restaurant_address.state AS restaurant_state,
       restaurant_address.postal_code AS restaurant_postal_code,
       restaurant_address.country AS restaurant_country,
       restaurant_address.latitude AS restaurant_lat,
       restaurant_address.longitude AS restaurant_lng,
       customer.id AS customer_id,
       customer.name AS customer_name,
       customer_address.line1 AS customer_line1,
       customer_address.line2 AS customer_line2,
       customer_address.city AS customer_city,
       customer_address.state AS customer_state,
       customer_address.postal_code AS customer_postal_code,
       customer_address.country AS customer_country,
       customer_address.latitude AS customer_lat,
       customer_address.longitude AS customer_lng,
       assignment.rider_id AS assigned_rider_id,
       assignment.status AS assignment_status,
       assignment.accepted_at,
       assignment.picked_up_at,
       assignment.delivered_at
     FROM orders o
     INNER JOIN restaurants r ON r.id = o.restaurant_id
     LEFT JOIN addresses restaurant_address ON restaurant_address.id = r.address_id
     INNER JOIN users customer ON customer.id = o.customer_id
     LEFT JOIN addresses customer_address ON customer_address.id = o.delivery_address_id
     LEFT JOIN rider_assignments assignment ON assignment.order_id = o.id
     WHERE o.id = ?
     LIMIT 1`,
    [orderId]
  );

  if (!orderRows.length) {
    return null;
  }

  const [itemRows] = await pool.query(
    `SELECT name_snapshot, quantity
     FROM order_items
     WHERE order_id = ?
     ORDER BY created_at ASC`,
    [orderId]
  );

  return { row: orderRows[0], items: itemRows };
}

async function createSession(userId, token, device, ipAddress) {
  await pool.query(
    `INSERT INTO user_sessions (id, user_id, token, device, ip_address, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
    [crypto.randomUUID(), userId, token, device || 'mobile', ipAddress || null]
  );
}

async function verifyPassword(password, storedHash) {
  if (!storedHash) {
    return false;
  }

  if (storedHash.startsWith('$2')) {
    return bcrypt.compare(password, storedHash);
  }

  return password === storedHash;
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true });
  } catch (error) {
    res.status(500).json({ ok: false, error: 'Database connection failed.' });
  }
});

app.post('/api/auth/login', async (req, res) => {
  try {
    const { identifier, password } = req.body || {};

    if (!identifier || !password) {
      return res.status(400).json({ error: 'Identifier and password are required.' });
    }

    const [rows] = await pool.query(
      `SELECT
         u.id AS user_id,
         u.name,
         u.email,
         u.phone,
         u.password_hash,
         rp.id AS rider_profile_id,
         rp.on_shift,
         rp.status,
         rp.rating_avg,
         rp.vehicle
       FROM users u
       INNER JOIN rider_profiles rp ON rp.user_id = u.id
       WHERE u.email = ? OR u.phone = ?
       LIMIT 1`,
      [identifier, identifier]
    );

    if (!rows.length) {
      return res.status(401).json({ error: 'Invalid login credentials.' });
    }

    const rider = rows[0];
    const isValid = await verifyPassword(password, rider.password_hash || '');

    if (!isValid) {
      return res.status(401).json({ error: 'Invalid login credentials.' });
    }

    const token = jwt.sign({ sub: rider.user_id, email: rider.email }, jwtSecret, { expiresIn: '30d' });
    await createSession(rider.user_id, token, req.headers['user-agent'], req.ip);

    return res.json({
      token,
      userId: rider.user_id,
      riderProfileId: rider.rider_profile_id,
      name: rider.name,
      email: rider.email,
      phone: rider.phone,
      onShift: Boolean(rider.on_shift),
      rating: Number(rider.rating_avg || 0),
      vehicle: parseJson(rider.vehicle, {}),
      status: rider.status,
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to log in right now.' });
  }
});

app.post('/api/auth/signup', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { name, identifier, password, profile_picture, vehicle } = req.body || {};

    if (!name || !identifier || !password) {
      return res.status(400).json({ error: 'Name, identifier, and password are required.' });
    }

    await connection.beginTransaction();

    const [existingUsers] = await connection.query(
      `SELECT id FROM users WHERE email = ? OR phone = ? LIMIT 1`,
      [identifier, identifier]
    );

    if (existingUsers.length) {
      await connection.rollback();
      return res.status(409).json({ error: 'A user with that email or phone already exists.' });
    }

    const [roleRows] = await connection.query(
      `SELECT id FROM roles WHERE name = 'rider' LIMIT 1`
    );

    let roleId = roleRows[0]?.id;

    if (!roleId) {
      roleId = crypto.randomUUID();
      await connection.query(
        `INSERT INTO roles (id, name, description) VALUES (?, 'rider', 'Delivery rider')`,
        [roleId]
      );
    }

    const userId = crypto.randomUUID();
    const riderProfileId = crypto.randomUUID();
    const passwordHash = await bcrypt.hash(password, 10);
    const isEmail = identifier.includes('@');

    await connection.query(
      `INSERT INTO users (id, name, email, phone, password_hash, role_id, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [userId, name, isEmail ? identifier : null, isEmail ? null : identifier, passwordHash, roleId]
    );

    const vehicleObj = vehicle && typeof vehicle === 'object' ? vehicle : { type: 'motorcycle' };
    const vehicleJson = JSON.stringify(vehicleObj);
    await connection.query(
      `INSERT INTO rider_profiles (id, user_id, vehicle, status, rating_avg, on_shift, profile_picture, created_at)
       VALUES (?, ?, ?, 'available', 0, 0, ?, NOW())`,
      [riderProfileId, userId, vehicleJson, profile_picture || null]
    );

    const token = jwt.sign({ sub: userId, email: isEmail ? identifier : null }, jwtSecret, { expiresIn: '30d' });
    await connection.query(
      `INSERT INTO user_sessions (id, user_id, token, device, ip_address, created_at, expires_at)
       VALUES (?, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
      [crypto.randomUUID(), userId, token, req.headers['user-agent'] || 'mobile', req.ip || null]
    );

    await connection.commit();

    return res.status(201).json({
      token,
      userId,
      riderProfileId,
      name,
      email: isEmail ? identifier : null,
      phone: isEmail ? null : identifier,
      onShift: false,
      rating: 0,
      vehicle: vehicleObj,
      profile_picture: profile_picture || null,
      status: 'available',
    });
  } catch (error) {
    await connection.rollback();
    return res.status(500).json({ error: 'Unable to create account right now.' });
  } finally {
    connection.release();
  }
});

app.get('/api/riders/:userId/home', async (req, res) => {
  try {
    const { userId } = req.params;
    const [profileRows, availableRows, statsRows, riderLocation] = await Promise.all([
      getRiderProfile(userId),
      getAvailableOrders(),
      pool.query(
        `SELECT
           COUNT(*) AS deliveries_today,
           COALESCE(SUM(o.delivery_fee_cents), 0) AS earnings_today_cents
         FROM rider_assignments ra
         INNER JOIN orders o ON o.id = ra.order_id
         WHERE ra.rider_id = ?
           AND o.status = 'delivered'
           AND DATE(COALESCE(ra.delivered_at, o.updated_at, o.created_at)) = CURDATE()`,
        [userId]
      ),
      getLatestRiderLocation(userId),
    ]);

    const profile = profileRows;
    const [statsResult] = statsRows;
    const stats = statsResult[0] || { deliveries_today: 0, earnings_today_cents: 0 };
    const availableOrders = availableRows.map((row) => mapOrderRow(row, riderLocation));

    return res.json({
      online: Boolean(profile?.on_shift),
      stats: {
        ordersToday: Number(stats.deliveries_today || 0),
        earningsToday: centsToAmount(stats.earnings_today_cents),
        rating: Number(profile?.rating_avg || 0),
      },
      availableOrders,
      mapRestaurants: availableOrders
        .filter((order) => order.restaurant.coords)
        .map((order) => order.restaurant),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load rider home data.' });
  }
});

app.patch('/api/riders/:userId/shift', async (req, res) => {
  try {
    const { userId } = req.params;
    const { onShift } = req.body || {};
    const normalized = onShift ? 1 : 0;

    await pool.query(
      `UPDATE rider_profiles
       SET on_shift = ?, status = ?
       WHERE user_id = ?`,
      [normalized, normalized ? 'available' : 'offline', userId]
    );

    return res.json({ onShift: Boolean(normalized) });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to update rider shift state.' });
  }
});

app.get('/api/riders/:userId/orders', async (req, res) => {
  try {
    const { userId } = req.params;
    const riderLocation = await getLatestRiderLocation(userId);
    const [activeRows, historyRows] = await Promise.all([
      getAssignedOrders(userId, false),
      getAssignedOrders(userId, true),
    ]);

    return res.json({
      active: activeRows.map((row) => mapOrderRow(row, riderLocation)),
      history: historyRows.map((row) => mapOrderRow(row, riderLocation)),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load rider orders.' });
  }
});

app.get('/api/riders/:userId/earnings', async (req, res) => {
  try {
    const { userId } = req.params;
    const [totalsRows, historyRows] = await Promise.all([
      pool.query(
        `SELECT
           COALESCE(SUM(CASE WHEN DATE(COALESCE(ra.delivered_at, o.updated_at, o.created_at)) = CURDATE() THEN o.delivery_fee_cents END), 0) AS today_cents,
           COALESCE(SUM(CASE WHEN YEARWEEK(COALESCE(ra.delivered_at, o.updated_at, o.created_at), 1) = YEARWEEK(CURDATE(), 1) THEN o.delivery_fee_cents END), 0) AS week_cents,
           COALESCE(SUM(CASE WHEN DATE_FORMAT(COALESCE(ra.delivered_at, o.updated_at, o.created_at), '%Y-%m') = DATE_FORMAT(CURDATE(), '%Y-%m') THEN o.delivery_fee_cents END), 0) AS month_cents
         FROM rider_assignments ra
         INNER JOIN orders o ON o.id = ra.order_id
         WHERE ra.rider_id = ? AND o.status = 'delivered'`,
        [userId]
      ),
      getAssignedOrders(userId, true),
    ]);

    const [totalsResult] = totalsRows;
    const totals = totalsResult[0] || { today_cents: 0, week_cents: 0, month_cents: 0 };
    const riderLocation = await getLatestRiderLocation(userId);

    return res.json({
      cards: [
        { id: 'today', title: 'Today', amount: centsToAmount(totals.today_cents) },
        { id: 'week', title: 'This Week', amount: centsToAmount(totals.week_cents) },
        { id: 'month', title: 'This Month', amount: centsToAmount(totals.month_cents) },
      ],
      recentDeliveries: historyRows.slice(0, 10).map((row) => mapOrderRow(row, riderLocation)),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load rider earnings.' });
  }
});

app.get('/api/riders/:userId/notifications', async (req, res) => {
  try {
    const { userId } = req.params;
    const [rows] = await pool.query(
      `SELECT id, title, body, channel, status, created_at
       FROM notifications
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 30`,
      [userId]
    );

    return res.json({ notifications: rows });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load notifications.' });
  }
});

app.get('/api/riders/:userId/profile', async (req, res) => {
  try {
    const profile = await getRiderProfile(req.params.userId);

    if (!profile) {
      return res.status(404).json({ error: 'Rider profile not found.' });
    }

    const vehicle = parseJson(profile.vehicle, {});
    return res.json({
      id: profile.user_id,
      name: profile.name,
      email: profile.email,
      phone: profile.phone,
      vehicle: vehicle.type || vehicle.name || 'Bike',
      plate: vehicle.plate || 'Not set',
      rating: Number(profile.rating_avg || 0),
      deliveries: Number(profile.deliveries_completed || 0),
      status: profile.status,
      onShift: Boolean(profile.on_shift),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load rider profile.' });
  }
});

app.get('/api/orders/:orderId', async (req, res) => {
  try {
    const details = await getOrderDetails(req.params.orderId);

    if (!details) {
      return res.status(404).json({ error: 'Order not found.' });
    }

    const riderLocation = details.row.assigned_rider_id
      ? await getLatestRiderLocation(details.row.assigned_rider_id)
      : null;
    const order = mapOrderRow(details.row, riderLocation);

    return res.json({
      ...order,
      total: centsToAmount(details.row.total_cents),
      instructions: details.row.instructions || 'No delivery instructions provided.',
      items: details.items.map((item) => ({
        name: item.name_snapshot || 'Item',
        qty: Number(item.quantity || 1),
      })),
    });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to load order details.' });
  }
});

app.post('/api/orders/:orderId/accept', async (req, res) => {
  const connection = await pool.getConnection();

  try {
    const { riderId } = req.body || {};

    if (!riderId) {
      return res.status(400).json({ error: 'Rider id is required.' });
    }

    await connection.beginTransaction();

    const [existing] = await connection.query(
      `SELECT id FROM rider_assignments WHERE order_id = ? LIMIT 1`,
      [req.params.orderId]
    );

    if (existing.length) {
      await connection.rollback();
      return res.status(409).json({ error: 'This order is already assigned.' });
    }

    await connection.query(
      `INSERT INTO rider_assignments (id, order_id, rider_id, assigned_at, accepted_at, status)
       VALUES (?, ?, ?, NOW(), NOW(), 'accepted')`,
      [crypto.randomUUID(), req.params.orderId, riderId]
    );

    await connection.query(
      `UPDATE orders SET status = 'assigned', updated_at = NOW() WHERE id = ?`,
      [req.params.orderId]
    );

    await connection.commit();
    return res.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    return res.status(500).json({ error: 'Unable to accept order.' });
  } finally {
    connection.release();
  }
});

app.post('/api/orders/:orderId/pickup', async (req, res) => {
  try {
    const { riderId } = req.body || {};

    if (!riderId) {
      return res.status(400).json({ error: 'Rider id is required.' });
    }

    await pool.query(
      `UPDATE rider_assignments
       SET picked_up_at = NOW(), status = 'picked_up'
       WHERE order_id = ? AND rider_id = ?`,
      [req.params.orderId, riderId]
    );

    await pool.query(
      `UPDATE orders SET status = 'picked_up', updated_at = NOW() WHERE id = ?`,
      [req.params.orderId]
    );

    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to mark order as picked up.' });
  }
});

app.post('/api/orders/:orderId/deliver', async (req, res) => {
  try {
    const { riderId } = req.body || {};

    if (!riderId) {
      return res.status(400).json({ error: 'Rider id is required.' });
    }

    await pool.query(
      `UPDATE rider_assignments
       SET delivered_at = NOW(), status = 'delivered'
       WHERE order_id = ? AND rider_id = ?`,
      [req.params.orderId, riderId]
    );

    await pool.query(
      `UPDATE orders SET status = 'delivered', updated_at = NOW() WHERE id = ?`,
      [req.params.orderId]
    );

    return res.json({ ok: true });
  } catch (error) {
    return res.status(500).json({ error: 'Unable to mark order as delivered.' });
  }
});

app.listen(port, async () => {
  try {
    await pool.query('SELECT 1');
    console.log(`FoodDeliveryRider backend running on port ${port}`);
    console.log(`MySQL connected to ${dbHost}:${dbPort}/${dbName}`);
  } catch (error) {
    console.error(`MySQL connection failed on startup (${dbHost}:${dbPort}/${dbName}).`, error.message);
  }
});

const jwtSecret = process.env.JWT_SECRET || 'change-me';