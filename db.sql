-- MySQL-compatible schema for FoodDelivery platforms
-- UUIDs stored as CHAR(36); JSON used for flexible fields; DATETIME for timestamps.
-- Run this on a MySQL 5.7+ / MariaDB 10.2+ server.

SET FOREIGN_KEY_CHECKS = 0;

-- Roles & Permissions
CREATE TABLE IF NOT EXISTS roles (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE,
  description TEXT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS permissions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL UNIQUE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS role_permissions (
  role_id CHAR(36) NOT NULL,
  permission_id CHAR(36) NOT NULL,
  PRIMARY KEY (role_id, permission_id),
  FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE CASCADE,
  FOREIGN KEY (permission_id) REFERENCES permissions(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Users
CREATE TABLE IF NOT EXISTS users (
  id CHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255),
  email VARCHAR(255) UNIQUE,
  phone VARCHAR(50) UNIQUE,
  password_hash TEXT,
  role_id CHAR(36),
  profile_image TEXT,
  profile JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  deleted_at DATETIME,
  FOREIGN KEY (role_id) REFERENCES roles(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- User sessions
CREATE TABLE IF NOT EXISTS user_sessions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token TEXT,
  device TEXT,
  ip_address VARCHAR(100),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  expires_at DATETIME,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Email verification codes for new accounts
CREATE TABLE IF NOT EXISTS email_verifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  code VARCHAR(10) NOT NULL,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Password reset tokens
CREATE TABLE IF NOT EXISTS password_resets (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  token VARCHAR(128) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  INDEX (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Addresses
CREATE TABLE IF NOT EXISTS addresses (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  label VARCHAR(255),
  line1 TEXT,
  line2 TEXT,
  house_number VARCHAR(255),
  building_name VARCHAR(255),
  city VARCHAR(255),
  state VARCHAR(255),
  postal_code VARCHAR(50),
  country VARCHAR(100),
  latitude DOUBLE,
  longitude DOUBLE,
    recipient_name VARCHAR(255),
    contact_number VARCHAR(20),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Restaurants
CREATE TABLE IF NOT EXISTS restaurants (
  id CHAR(36) NOT NULL PRIMARY KEY,
  owner_id CHAR(36),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  phone VARCHAR(50),
  address_id CHAR(36),
  rating_avg DECIMAL(3,2),
  status VARCHAR(50) DEFAULT 'active',
  settings JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users(id) ON DELETE SET NULL,
  FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Restaurant staff
CREATE TABLE IF NOT EXISTS restaurant_staff (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  user_id CHAR(36),
  role VARCHAR(50) DEFAULT 'staff',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Restaurant hours
CREATE TABLE IF NOT EXISTS restaurant_hours (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  day_of_week TINYINT,
  open_time TIME,
  close_time TIME,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Menu categories & items
CREATE TABLE IF NOT EXISTS menu_categories (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  position INT DEFAULT 0,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS menu_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  category_id CHAR(36),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price_cents BIGINT,
  currency VARCHAR(10) DEFAULT 'USD',
  active TINYINT(1) DEFAULT 1,
  metadata JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  FOREIGN KEY (category_id) REFERENCES menu_categories(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS menu_item_images (
  id CHAR(36) NOT NULL PRIMARY KEY,
  menu_item_id CHAR(36) NOT NULL,
  image_url TEXT,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS item_option_groups (
  id CHAR(36) NOT NULL PRIMARY KEY,
  menu_item_id CHAR(36) NOT NULL,
  name VARCHAR(255),
  min_choice INT DEFAULT 0,
  max_choice INT DEFAULT 1,
  required TINYINT(1) DEFAULT 0,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS item_option_choices (
  id CHAR(36) NOT NULL PRIMARY KEY,
  option_group_id CHAR(36) NOT NULL,
  name VARCHAR(255),
  price_delta_cents BIGINT DEFAULT 0,
  FOREIGN KEY (option_group_id) REFERENCES item_option_groups(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Cart
CREATE TABLE IF NOT EXISTS carts (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS cart_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  cart_id CHAR(36) NOT NULL,
  menu_item_id CHAR(36),
  quantity INT DEFAULT 1,
  options JSON,
  FOREIGN KEY (cart_id) REFERENCES carts(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Orders
CREATE TABLE IF NOT EXISTS orders (
  id CHAR(36) NOT NULL PRIMARY KEY,
  customer_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  delivery_address_id CHAR(36),
  subtotal_cents BIGINT,
  delivery_fee_cents BIGINT,
  tax_cents BIGINT,
  discount_cents BIGINT,
  total_cents BIGINT,
  currency VARCHAR(10) DEFAULT 'USD',
  status ENUM('pending','confirmed','preparing','ready_for_pickup','assigned','picked_up','delivered','cancelled','failed','refunded') DEFAULT 'pending',
  metadata JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES users(id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id),
  FOREIGN KEY (delivery_address_id) REFERENCES addresses(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_restaurant_status ON orders(restaurant_id, status);

CREATE TABLE IF NOT EXISTS order_items (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  menu_item_id CHAR(36),
  name_snapshot VARCHAR(255),
  unit_price_cents BIGINT,
  quantity INT DEFAULT 1,
  total_price_cents BIGINT,
  options JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS order_status_history (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  status ENUM('pending','confirmed','preparing','ready_for_pickup','assigned','picked_up','delivered','cancelled','failed','refunded'),
  changed_by_user_id CHAR(36),
  notes TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (changed_by_user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Riders
CREATE TABLE IF NOT EXISTS rider_profiles (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL UNIQUE,
  vehicle JSON,
  status VARCHAR(50) DEFAULT 'available',
  rating_avg DECIMAL(3,2) DEFAULT 0,
  profile_picture TEXT,
  on_shift TINYINT(1) DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rider_assignments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36) NOT NULL,
  rider_id CHAR(36),
  assigned_at DATETIME,
  accepted_at DATETIME,
  picked_up_at DATETIME,
  delivered_at DATETIME,
  status VARCHAR(50) DEFAULT 'assigned',
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (rider_id) REFERENCES users(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rider_locations (
  id CHAR(36) NOT NULL PRIMARY KEY,
  rider_id CHAR(36) NOT NULL,
  lat DOUBLE,
  lng DOUBLE,
  recorded_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rider_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Delivery zones
CREATE TABLE IF NOT EXISTS delivery_zones (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  name VARCHAR(255),
  polygon_geojson JSON,
  min_fee_cents BIGINT DEFAULT 0,
  max_distance_meters INT DEFAULT 0,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Payments & Finance
CREATE TABLE IF NOT EXISTS payments (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36),
  provider VARCHAR(255),
  provider_payment_id VARCHAR(255),
  amount_cents BIGINT,
  currency VARCHAR(10) DEFAULT 'USD',
  status ENUM('pending','completed','failed','refunded','cancelled') DEFAULT 'pending',
  raw_response JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS transactions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  payment_id CHAR(36),
  type ENUM('charge','refund','fee','payout'),
  amount_cents BIGINT,
  metadata JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (payment_id) REFERENCES payments(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS payouts (
  id CHAR(36) NOT NULL PRIMARY KEY,
  recipient_type VARCHAR(50),
  recipient_id CHAR(36),
  amount_cents BIGINT,
  status VARCHAR(50) DEFAULT 'pending',
  processed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Promotions
CREATE TABLE IF NOT EXISTS promotions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  code VARCHAR(100) UNIQUE,
  type VARCHAR(50),
  value DECIMAL(10,2),
  conditions JSON,
  valid_from DATETIME,
  valid_to DATETIME,
  usage_limit INT,
  applied_count INT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS promotion_redemptions (
  id CHAR(36) NOT NULL PRIMARY KEY,
  promotion_id CHAR(36),
  user_id CHAR(36),
  order_id CHAR(36),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (promotion_id) REFERENCES promotions(id),
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (order_id) REFERENCES orders(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Reviews, favorites, messaging
CREATE TABLE IF NOT EXISTS reviews (
  id CHAR(36) NOT NULL PRIMARY KEY,
  reviewer_id CHAR(36),
  subject_type VARCHAR(50),
  subject_id CHAR(36),
  rating TINYINT,
  comment TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reviewer_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS favorites (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  restaurant_id CHAR(36) NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS messages (
  id CHAR(36) NOT NULL PRIMARY KEY,
  order_id CHAR(36),
  sender_id CHAR(36),
  message TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (sender_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Notifications & Audit
CREATE TABLE IF NOT EXISTS notifications (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  title TEXT,
  body TEXT,
  channel VARCHAR(50),
  payload JSON,
  status VARCHAR(50) DEFAULT 'pending',
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS audit_logs (
  id CHAR(36) NOT NULL PRIMARY KEY,
  actor_id CHAR(36),
  action TEXT NOT NULL,
  target_type VARCHAR(100),
  target_id CHAR(36),
  details JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (actor_id) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Analytics
CREATE TABLE IF NOT EXISTS order_metrics (
  id CHAR(36) NOT NULL PRIMARY KEY,
  date DATE NOT NULL,
  total_orders INT DEFAULT 0,
  completed_orders INT DEFAULT 0,
  cancelled_orders INT DEFAULT 0,
  total_revenue_cents BIGINT DEFAULT 0,
  avg_order_value_cents BIGINT DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS restaurant_metrics (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  date DATE,
  orders_count INT DEFAULT 0,
  revenue_cents BIGINT DEFAULT 0,
  avg_preparation_time_minutes INT,
  rating_avg DECIMAL(3,2),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS rider_metrics (
  id CHAR(36) NOT NULL PRIMARY KEY,
  rider_id CHAR(36) NOT NULL,
  date DATE,
  deliveries_completed INT DEFAULT 0,
  deliveries_cancelled INT DEFAULT 0,
  total_earnings_cents BIGINT DEFAULT 0,
  avg_delivery_time_minutes INT,
  rating_avg DECIMAL(3,2),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (rider_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS platform_metrics (
  id CHAR(36) NOT NULL PRIMARY KEY,
  date DATE,
  gross_revenue_cents BIGINT DEFAULT 0,
  platform_fees_cents BIGINT DEFAULT 0,
  rider_payouts_cents BIGINT DEFAULT 0,
  restaurant_payouts_cents BIGINT DEFAULT 0,
  net_profit_cents BIGINT DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS customer_metrics (
  id CHAR(36) NOT NULL PRIMARY KEY,
  user_id CHAR(36) NOT NULL,
  total_orders INT DEFAULT 0,
  total_spent_cents BIGINT DEFAULT 0,
  favorite_restaurant_id CHAR(36),
  last_order_date DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id),
  FOREIGN KEY (favorite_restaurant_id) REFERENCES restaurants(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS item_metrics (
  id CHAR(36) NOT NULL PRIMARY KEY,
  menu_item_id CHAR(36) NOT NULL,
  date DATE,
  orders_count INT DEFAULT 0,
  revenue_cents BIGINT DEFAULT 0,
  FOREIGN KEY (menu_item_id) REFERENCES menu_items(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS analytics_reports (
  id CHAR(36) NOT NULL PRIMARY KEY,
  report_type VARCHAR(255),
  generated_by CHAR(36),
  parameters JSON,
  result JSON,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (generated_by) REFERENCES users(id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

CREATE TABLE IF NOT EXISTS fraud_flags (
  id CHAR(36) NOT NULL PRIMARY KEY,
  entity_type VARCHAR(100),
  entity_id CHAR(36),
  reason TEXT,
  severity VARCHAR(50),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Indexes
CREATE INDEX IF NOT EXISTS idx_rider_locations_rider ON rider_locations(rider_id);
CREATE INDEX IF NOT EXISTS idx_transactions_payment ON transactions(payment_id);

-- UUID BEFORE INSERT TRIGGERS
DELIMITER $$

-- helper pattern: create one trigger per table to set id = UUID() when missing
CREATE TRIGGER trg_roles_before_insert BEFORE INSERT ON roles FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_permissions_before_insert BEFORE INSERT ON permissions FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_users_before_insert BEFORE INSERT ON users FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_user_sessions_before_insert BEFORE INSERT ON user_sessions FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_addresses_before_insert BEFORE INSERT ON addresses FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_restaurants_before_insert BEFORE INSERT ON restaurants FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_restaurant_staff_before_insert BEFORE INSERT ON restaurant_staff FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_restaurant_hours_before_insert BEFORE INSERT ON restaurant_hours FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_menu_categories_before_insert BEFORE INSERT ON menu_categories FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_menu_items_before_insert BEFORE INSERT ON menu_items FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_menu_item_images_before_insert BEFORE INSERT ON menu_item_images FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_item_option_groups_before_insert BEFORE INSERT ON item_option_groups FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_item_option_choices_before_insert BEFORE INSERT ON item_option_choices FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_carts_before_insert BEFORE INSERT ON carts FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_cart_items_before_insert BEFORE INSERT ON cart_items FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_orders_before_insert BEFORE INSERT ON orders FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_order_items_before_insert BEFORE INSERT ON order_items FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_order_status_history_before_insert BEFORE INSERT ON order_status_history FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_rider_profiles_before_insert BEFORE INSERT ON rider_profiles FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_rider_assignments_before_insert BEFORE INSERT ON rider_assignments FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_rider_locations_before_insert BEFORE INSERT ON rider_locations FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_delivery_zones_before_insert BEFORE INSERT ON delivery_zones FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_payments_before_insert BEFORE INSERT ON payments FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_transactions_before_insert BEFORE INSERT ON transactions FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_payouts_before_insert BEFORE INSERT ON payouts FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_promotions_before_insert BEFORE INSERT ON promotions FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_promotion_redemptions_before_insert BEFORE INSERT ON promotion_redemptions FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_reviews_before_insert BEFORE INSERT ON reviews FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_favorites_before_insert BEFORE INSERT ON favorites FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_messages_before_insert BEFORE INSERT ON messages FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_notifications_before_insert BEFORE INSERT ON notifications FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_audit_logs_before_insert BEFORE INSERT ON audit_logs FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_order_metrics_before_insert BEFORE INSERT ON order_metrics FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_restaurant_metrics_before_insert BEFORE INSERT ON restaurant_metrics FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_rider_metrics_before_insert BEFORE INSERT ON rider_metrics FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_platform_metrics_before_insert BEFORE INSERT ON platform_metrics FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_customer_metrics_before_insert BEFORE INSERT ON customer_metrics FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_item_metrics_before_insert BEFORE INSERT ON item_metrics FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_analytics_reports_before_insert BEFORE INSERT ON analytics_reports FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_fraud_flags_before_insert BEFORE INSERT ON fraud_flags FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_email_verifications_before_insert BEFORE INSERT ON email_verifications FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

CREATE TRIGGER trg_password_resets_before_insert BEFORE INSERT ON password_resets FOR EACH ROW
BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END$$

DELIMITER ;

SET FOREIGN_KEY_CHECKS = 1;

-- End of MySQL schema

-- --------------------------------------------------
-- Restaurant onboarding, documents, payout accounts
-- --------------------------------------------------
SET FOREIGN_KEY_CHECKS = 0;

-- New table: restaurant_documents
CREATE TABLE IF NOT EXISTS restaurant_documents (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  document_type ENUM('business_permit','government_id','sanitary_permit','bir_certificate','dti_registration','sec_registration') NOT NULL,
  file_url TEXT,
  status ENUM('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  reviewed_by CHAR(36),
  reviewed_at DATETIME,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_restaurant_documents_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  CONSTRAINT fk_restaurant_documents_reviewed_by FOREIGN KEY (reviewed_by) REFERENCES users(id) ON DELETE SET NULL,
  INDEX idx_restaurant_documents_restaurant_id (restaurant_id),
  INDEX idx_restaurant_documents_reviewed_by (reviewed_by)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- New table: restaurant_onboarding
CREATE TABLE IF NOT EXISTS restaurant_onboarding (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  step_completed INT NOT NULL DEFAULT 0,
  is_submitted TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_restaurant_onboarding_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  INDEX idx_restaurant_onboarding_restaurant_id (restaurant_id),
  INDEX idx_restaurant_onboarding_step (step_completed)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- New table: restaurant_payout_accounts
CREATE TABLE IF NOT EXISTS restaurant_payout_accounts (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  type ENUM('bank','gcash','paymaya') NOT NULL,
  account_name VARCHAR(255),
  account_number VARCHAR(255),
  provider VARCHAR(255),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_restaurant_payout_accounts_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  INDEX idx_restaurant_payout_accounts_restaurant_id (restaurant_id),
  INDEX idx_restaurant_payout_accounts_type (type),
  INDEX idx_restaurant_payout_accounts_account_number (account_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- Optional advanced: restaurant_branches
CREATE TABLE IF NOT EXISTS restaurant_branches (
  id CHAR(36) NOT NULL PRIMARY KEY,
  restaurant_id CHAR(36) NOT NULL,
  name VARCHAR(255) NOT NULL,
  address_id CHAR(36),
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_restaurant_branches_restaurant FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE,
  CONSTRAINT fk_restaurant_branches_address FOREIGN KEY (address_id) REFERENCES addresses(id) ON DELETE SET NULL,
  INDEX idx_restaurant_branches_restaurant_id (restaurant_id),
  INDEX idx_restaurant_branches_address_id (address_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

-- --------------------------------------------------
-- ALTER existing tables: restaurants, restaurant_hours
-- --------------------------------------------------

-- 2. Update restaurants.status string values if necessary, then convert column to ENUM
-- Map legacy 'active' -> 'approved' to align with new lifecycle
UPDATE restaurants
SET status = 'approved'
WHERE status = 'active';

ALTER TABLE restaurants
  MODIFY COLUMN status ENUM('pending','under_review','approved','rejected','suspended') NOT NULL DEFAULT 'pending';

-- 3 & 4 & 8 & 9 & 10B & 10C: add structured settings, media, admin review, menu flag, commission and tax fields
ALTER TABLE restaurants
  ADD COLUMN cuisine_type VARCHAR(255) NULL AFTER description,
  ADD COLUMN delivery_fee_cents BIGINT NULL AFTER cuisine_type,
  ADD COLUMN minimum_order_cents BIGINT NULL AFTER delivery_fee_cents,
  ADD COLUMN preparation_time_minutes INT NULL AFTER minimum_order_cents,
  ADD COLUMN delivery_mode ENUM('platform','restaurant','both') NOT NULL DEFAULT 'platform' AFTER preparation_time_minutes,
  ADD COLUMN logo_url TEXT NULL AFTER settings,
  ADD COLUMN cover_image_url TEXT NULL AFTER logo_url,
  ADD COLUMN rejection_reason TEXT NULL AFTER cover_image_url,
  ADD COLUMN approved_at DATETIME NULL AFTER rejection_reason,
  ADD COLUMN approved_by CHAR(36) NULL AFTER approved_at,
  ADD COLUMN is_menu_ready TINYINT(1) NOT NULL DEFAULT 0 AFTER approved_by,
  ADD COLUMN commission_rate DECIMAL(5,2) NULL AFTER is_menu_ready,
  ADD COLUMN vat_enabled TINYINT(1) NOT NULL DEFAULT 0 AFTER commission_rate,
  ADD COLUMN tax_rate DECIMAL(5,2) NOT NULL DEFAULT 0.00 AFTER vat_enabled;

-- Add FK for approved_by -> users.id
ALTER TABLE restaurants
  ADD CONSTRAINT fk_restaurants_approved_by_users FOREIGN KEY (approved_by) REFERENCES users(id) ON DELETE SET NULL;

-- 7. Improve restaurant_hours table: add is_closed, break_start, break_end
ALTER TABLE restaurant_hours
  ADD COLUMN is_closed TINYINT(1) NOT NULL DEFAULT 0 AFTER close_time,
  ADD COLUMN break_start TIME NULL AFTER is_closed,
  ADD COLUMN break_end TIME NULL AFTER break_start;

-- 6. Add indexes for new restaurant-related columns
CREATE INDEX IF NOT EXISTS idx_restaurants_owner_id ON restaurants(owner_id);
CREATE INDEX IF NOT EXISTS idx_restaurants_status ON restaurants(status);
CREATE INDEX IF NOT EXISTS idx_restaurants_cuisine_type ON restaurants(cuisine_type);

SET FOREIGN_KEY_CHECKS = 1;

-- End of MySQL schema (extended)
