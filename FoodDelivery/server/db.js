const mysql = require('mysql2/promise');
const dotenv = require('dotenv');
dotenv.config();

const DB_HOST = process.env.DB_HOST || '127.0.0.1';
const DB_PORT = Number(process.env.DB_PORT || 3306);
const DB_USER = process.env.DB_USER || 'u549992181_FD_Adin';
const DB_PASSWORD = process.env.DB_PASSWORD || 'Admin_01_FD';
const DB_NAME = process.env.DB_NAME || 'u549992181_Food_Delivery';

let pool;

async function init() {
  if (pool) return pool;
  console.log(`Connecting to MySQL at ${DB_HOST}:${DB_PORT} using DB ${DB_NAME}`);
  pool = mysql.createPool({
    host: DB_HOST,
    port: DB_PORT,
    user: DB_USER,
    password: DB_PASSWORD,
    database: DB_NAME,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
  });

  await pool.query('SELECT 1');

  // Create lightweight fallback tables only if the target schema is not present.
  // If your full schema already exists, these statements are no-ops.
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id CHAR(36) NOT NULL PRIMARY KEY,
      name VARCHAR(255),
      email VARCHAR(255) NOT NULL UNIQUE,
      password_hash TEXT,
      phone VARCHAR(50),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS restaurants (
      id CHAR(36) NOT NULL PRIMARY KEY,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      rating_avg DECIMAL(3,2),
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS menu_items (
      id CHAR(36) NOT NULL PRIMARY KEY,
      restaurant_id CHAR(36) NOT NULL,
      name VARCHAR(255) NOT NULL,
      description TEXT,
      price_cents BIGINT,
      currency VARCHAR(10) DEFAULT 'USD',
      active TINYINT(1) DEFAULT 1,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS orders (
      id CHAR(36) NOT NULL PRIMARY KEY,
      customer_id CHAR(36) NOT NULL,
      restaurant_id CHAR(36) NOT NULL,
      subtotal_cents BIGINT,
      delivery_fee_cents BIGINT,
      tax_cents BIGINT,
      discount_cents BIGINT,
      total_cents BIGINT,
      currency VARCHAR(10) DEFAULT 'USD',
      status VARCHAR(50) DEFAULT 'pending',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      FOREIGN KEY (customer_id) REFERENCES users(id),
      FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
    ) ENGINE=InnoDB;
  `);

  await pool.query(`
    CREATE TABLE IF NOT EXISTS order_items (
      id CHAR(36) NOT NULL PRIMARY KEY,
      order_id CHAR(36) NOT NULL,
      menu_item_id CHAR(36),
      name_snapshot VARCHAR(255),
      unit_price_cents BIGINT,
      quantity INT,
      total_price_cents BIGINT,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE
    ) ENGINE=InnoDB;
  `);

  return pool;
}

module.exports = { init };
