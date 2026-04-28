-- phpMyAdmin SQL Dump
-- version 5.2.2
-- https://www.phpmyadmin.net/
--
-- Host: 127.0.0.1:3306
-- Generation Time: Mar 24, 2026 at 01:27 AM
-- Server version: 11.8.3-MariaDB-log
-- PHP Version: 7.2.34

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Database: `u549992181_FD_DB_01`
--

-- --------------------------------------------------------

--
-- Table structure for table `addresses`
--

CREATE TABLE `addresses` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `label` varchar(255) DEFAULT NULL,
  `line1` text DEFAULT NULL,
  `line2` text DEFAULT NULL,
  `house_number` varchar(255) DEFAULT NULL,
  `building_name` varchar(255) DEFAULT NULL,
  `city` varchar(255) DEFAULT NULL,
  `state` varchar(255) DEFAULT NULL,
  `postal_code` varchar(50) DEFAULT NULL,
  `country` varchar(100) DEFAULT NULL,
  `latitude` double DEFAULT NULL,
  `longitude` double DEFAULT NULL,
  `recipient_name` varchar(255) DEFAULT NULL,
  `contact_number` varchar(20) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `addresses`
--
DELIMITER $$
CREATE TRIGGER `trg_addresses_before_insert` BEFORE INSERT ON `addresses` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `analytics_reports`
--

CREATE TABLE `analytics_reports` (
  `id` char(36) NOT NULL,
  `report_type` varchar(255) DEFAULT NULL,
  `generated_by` char(36) DEFAULT NULL,
  `parameters` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`parameters`)),
  `result` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`result`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `analytics_reports`
--
DELIMITER $$
CREATE TRIGGER `trg_analytics_reports_before_insert` BEFORE INSERT ON `analytics_reports` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `audit_logs`
--

CREATE TABLE `audit_logs` (
  `id` char(36) NOT NULL,
  `actor_id` char(36) DEFAULT NULL,
  `action` text NOT NULL,
  `target_type` varchar(100) DEFAULT NULL,
  `target_id` char(36) DEFAULT NULL,
  `details` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`details`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `audit_logs`
--
DELIMITER $$
CREATE TRIGGER `trg_audit_logs_before_insert` BEFORE INSERT ON `audit_logs` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `carts`
--

CREATE TABLE `carts` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `carts`
--
DELIMITER $$
CREATE TRIGGER `trg_carts_before_insert` BEFORE INSERT ON `carts` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `cart_items`
--

CREATE TABLE `cart_items` (
  `id` char(36) NOT NULL,
  `cart_id` char(36) NOT NULL,
  `menu_item_id` char(36) DEFAULT NULL,
  `quantity` int(11) DEFAULT 1,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`options`))
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `cart_items`
--
DELIMITER $$
CREATE TRIGGER `trg_cart_items_before_insert` BEFORE INSERT ON `cart_items` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `customer_metrics`
--

CREATE TABLE `customer_metrics` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `total_orders` int(11) DEFAULT 0,
  `total_spent_cents` bigint(20) DEFAULT 0,
  `favorite_restaurant_id` char(36) DEFAULT NULL,
  `last_order_date` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `customer_metrics`
--
DELIMITER $$
CREATE TRIGGER `trg_customer_metrics_before_insert` BEFORE INSERT ON `customer_metrics` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `delivery_zones`
--

CREATE TABLE `delivery_zones` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `polygon_geojson` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`polygon_geojson`)),
  `min_fee_cents` bigint(20) DEFAULT 0,
  `max_distance_meters` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `delivery_zones`
--
DELIMITER $$
CREATE TRIGGER `trg_delivery_zones_before_insert` BEFORE INSERT ON `delivery_zones` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `email_verifications`
--

-- --------------------------------------------------------

--
-- Table structure for table `delivery_proofs`
--

CREATE TABLE `delivery_proofs` (
  `id` char(36) NOT NULL,
  `order_id` char(36) NOT NULL,
  `rider_id` char(36) DEFAULT NULL,
  `image_url` text NOT NULL,
  `notes` text DEFAULT NULL,
  `latitude` double DEFAULT NULL,
  `longitude` double DEFAULT NULL,
  `uploaded_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `delivery_proofs`
--
DELIMITER $$
CREATE TRIGGER `trg_delivery_proofs_before_insert` BEFORE INSERT ON `delivery_proofs` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `email_verifications`
--

CREATE TABLE `email_verifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `code` varchar(10) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `email_verifications`
--

INSERT INTO `email_verifications` (`id`, `user_id`, `code`, `expires_at`, `created_at`) VALUES
('a702a433-240c-11f1-843f-942d22244e1b', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', '836805', '2026-03-20 03:41:58', '2026-03-20 03:26:58');

--
-- Triggers `email_verifications`
--
DELIMITER $$
CREATE TRIGGER `trg_email_verifications_before_insert` BEFORE INSERT ON `email_verifications` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `favorites`
--

CREATE TABLE `favorites` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `favorites`
--
DELIMITER $$
CREATE TRIGGER `trg_favorites_before_insert` BEFORE INSERT ON `favorites` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `fraud_flags`
--

CREATE TABLE `fraud_flags` (
  `id` char(36) NOT NULL,
  `entity_type` varchar(100) DEFAULT NULL,
  `entity_id` char(36) DEFAULT NULL,
  `reason` text DEFAULT NULL,
  `severity` varchar(50) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `fraud_flags`
--
DELIMITER $$
CREATE TRIGGER `trg_fraud_flags_before_insert` BEFORE INSERT ON `fraud_flags` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `item_metrics`
--

CREATE TABLE `item_metrics` (
  `id` char(36) NOT NULL,
  `menu_item_id` char(36) NOT NULL,
  `date` date DEFAULT NULL,
  `orders_count` int(11) DEFAULT 0,
  `revenue_cents` bigint(20) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `item_metrics`
--
DELIMITER $$
CREATE TRIGGER `trg_item_metrics_before_insert` BEFORE INSERT ON `item_metrics` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `item_option_choices`
--

CREATE TABLE `item_option_choices` (
  `id` char(36) NOT NULL,
  `option_group_id` char(36) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `price_delta_cents` bigint(20) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `item_option_choices`
--
DELIMITER $$
CREATE TRIGGER `trg_item_option_choices_before_insert` BEFORE INSERT ON `item_option_choices` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `item_option_groups`
--

CREATE TABLE `item_option_groups` (
  `id` char(36) NOT NULL,
  `menu_item_id` char(36) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `min_choice` int(11) DEFAULT 0,
  `max_choice` int(11) DEFAULT 1,
  `required` tinyint(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `item_option_groups`
--
DELIMITER $$
CREATE TRIGGER `trg_item_option_groups_before_insert` BEFORE INSERT ON `item_option_groups` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `menu_categories`
--

CREATE TABLE `menu_categories` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `position` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `menu_categories`
--
DELIMITER $$
CREATE TRIGGER `trg_menu_categories_before_insert` BEFORE INSERT ON `menu_categories` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `menu_items`
--

CREATE TABLE `menu_items` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `category_id` char(36) DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `price_cents` bigint(20) DEFAULT NULL,
  `currency` varchar(10) DEFAULT 'USD',
  `active` tinyint(1) DEFAULT 1,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `menu_items`
--
DELIMITER $$
CREATE TRIGGER `trg_menu_items_before_insert` BEFORE INSERT ON `menu_items` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `menu_item_images`
--

CREATE TABLE `menu_item_images` (
  `id` char(36) NOT NULL,
  `menu_item_id` char(36) NOT NULL,
  `image_url` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `menu_item_images`
--
DELIMITER $$
CREATE TRIGGER `trg_menu_item_images_before_insert` BEFORE INSERT ON `menu_item_images` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `messages`
--

CREATE TABLE `messages` (
  `id` char(36) NOT NULL,
  `order_id` char(36) DEFAULT NULL,
  `sender_id` char(36) DEFAULT NULL,
  `message` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `messages`
--
DELIMITER $$
CREATE TRIGGER `trg_messages_before_insert` BEFORE INSERT ON `messages` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `notifications`
--

CREATE TABLE `notifications` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `title` text DEFAULT NULL,
  `body` text DEFAULT NULL,
  `channel` varchar(50) DEFAULT NULL,
  `payload` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`payload`)),
  `status` varchar(50) DEFAULT 'pending',
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `notifications`
--
DELIMITER $$
CREATE TRIGGER `trg_notifications_before_insert` BEFORE INSERT ON `notifications` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `orders`
--

CREATE TABLE `orders` (
  `id` char(36) NOT NULL,
  `customer_id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `delivery_address_id` char(36) DEFAULT NULL,
  `subtotal_cents` bigint(20) DEFAULT NULL,
  `delivery_fee_cents` bigint(20) DEFAULT NULL,
  `tax_cents` bigint(20) DEFAULT NULL,
  `discount_cents` bigint(20) DEFAULT NULL,
  `total_cents` bigint(20) DEFAULT NULL,
  `currency` varchar(10) DEFAULT 'USD',
  `status` enum('pending','confirmed','preparing','ready_for_pickup','assigned','picked_up','delivered','cancelled','failed','refunded') DEFAULT 'pending',
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `orders`
--
DELIMITER $$
CREATE TRIGGER `trg_orders_before_insert` BEFORE INSERT ON `orders` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `order_items`
--

CREATE TABLE `order_items` (
  `id` char(36) NOT NULL,
  `order_id` char(36) NOT NULL,
  `menu_item_id` char(36) DEFAULT NULL,
  `name_snapshot` varchar(255) DEFAULT NULL,
  `unit_price_cents` bigint(20) DEFAULT NULL,
  `quantity` int(11) DEFAULT 1,
  `total_price_cents` bigint(20) DEFAULT NULL,
  `options` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`options`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `order_items`
--
DELIMITER $$
CREATE TRIGGER `trg_order_items_before_insert` BEFORE INSERT ON `order_items` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `order_metrics`
--

CREATE TABLE `order_metrics` (
  `id` char(36) NOT NULL,
  `date` date NOT NULL,
  `total_orders` int(11) DEFAULT 0,
  `completed_orders` int(11) DEFAULT 0,
  `cancelled_orders` int(11) DEFAULT 0,
  `total_revenue_cents` bigint(20) DEFAULT 0,
  `avg_order_value_cents` bigint(20) DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `order_metrics`
--
DELIMITER $$
CREATE TRIGGER `trg_order_metrics_before_insert` BEFORE INSERT ON `order_metrics` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `order_status_history`
--

CREATE TABLE `order_status_history` (
  `id` char(36) NOT NULL,
  `order_id` char(36) NOT NULL,
  `status` enum('pending','confirmed','preparing','ready_for_pickup','assigned','picked_up','delivered','cancelled','failed','refunded') DEFAULT NULL,
  `changed_by_user_id` char(36) DEFAULT NULL,
  `notes` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `order_status_history`
--
DELIMITER $$
CREATE TRIGGER `trg_order_status_history_before_insert` BEFORE INSERT ON `order_status_history` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `password_resets`
--

CREATE TABLE `password_resets` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `token` varchar(128) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `password_resets`
--
DELIMITER $$
CREATE TRIGGER `trg_password_resets_before_insert` BEFORE INSERT ON `password_resets` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `payments`
--

CREATE TABLE `payments` (
  `id` char(36) NOT NULL,
  `order_id` char(36) DEFAULT NULL,
  `provider` varchar(255) DEFAULT NULL,
  `provider_payment_id` varchar(255) DEFAULT NULL,
  `amount_cents` bigint(20) DEFAULT NULL,
  `currency` varchar(10) DEFAULT 'USD',
  `status` enum('pending','completed','failed','refunded','cancelled') DEFAULT 'pending',
  `raw_response` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`raw_response`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `payments`
--
DELIMITER $$
CREATE TRIGGER `trg_payments_before_insert` BEFORE INSERT ON `payments` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `payouts`
--

CREATE TABLE `payouts` (
  `id` char(36) NOT NULL,
  `recipient_type` varchar(50) DEFAULT NULL,
  `recipient_id` char(36) DEFAULT NULL,
  `amount_cents` bigint(20) DEFAULT NULL,
  `status` varchar(50) DEFAULT 'pending',
  `processed_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `payouts`
--
DELIMITER $$
CREATE TRIGGER `trg_payouts_before_insert` BEFORE INSERT ON `payouts` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `permissions`
--

CREATE TABLE `permissions` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `permissions`
--
DELIMITER $$
CREATE TRIGGER `trg_permissions_before_insert` BEFORE INSERT ON `permissions` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `platform_metrics`
--

CREATE TABLE `platform_metrics` (
  `id` char(36) NOT NULL,
  `date` date DEFAULT NULL,
  `gross_revenue_cents` bigint(20) DEFAULT 0,
  `platform_fees_cents` bigint(20) DEFAULT 0,
  `rider_payouts_cents` bigint(20) DEFAULT 0,
  `restaurant_payouts_cents` bigint(20) DEFAULT 0,
  `net_profit_cents` bigint(20) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `platform_metrics`
--
DELIMITER $$
CREATE TRIGGER `trg_platform_metrics_before_insert` BEFORE INSERT ON `platform_metrics` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `promotions`
--

CREATE TABLE `promotions` (
  `id` char(36) NOT NULL,
  `code` varchar(100) DEFAULT NULL,
  `type` varchar(50) DEFAULT NULL,
  `value` decimal(10,2) DEFAULT NULL,
  `conditions` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`conditions`)),
  `valid_from` datetime DEFAULT NULL,
  `valid_to` datetime DEFAULT NULL,
  `usage_limit` int(11) DEFAULT NULL,
  `applied_count` int(11) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `promotions`
--
DELIMITER $$
CREATE TRIGGER `trg_promotions_before_insert` BEFORE INSERT ON `promotions` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `promotion_redemptions`
--

CREATE TABLE `promotion_redemptions` (
  `id` char(36) NOT NULL,
  `promotion_id` char(36) DEFAULT NULL,
  `user_id` char(36) DEFAULT NULL,
  `order_id` char(36) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `promotion_redemptions`
--
DELIMITER $$
CREATE TRIGGER `trg_promotion_redemptions_before_insert` BEFORE INSERT ON `promotion_redemptions` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `restaurants`
--

CREATE TABLE `restaurants` (
  `id` char(36) NOT NULL,
  `owner_id` char(36) DEFAULT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL,
  `cuisine_type` varchar(255) DEFAULT NULL,
  `delivery_fee_cents` bigint(20) DEFAULT NULL,
  `minimum_order_cents` bigint(20) DEFAULT NULL,
  `preparation_time_minutes` int(11) DEFAULT NULL,
  `delivery_mode` enum('platform','restaurant','both') NOT NULL DEFAULT 'platform',
  `phone` varchar(50) DEFAULT NULL,
  `address_id` char(36) DEFAULT NULL,
  `rating_avg` decimal(3,2) DEFAULT NULL,
  `status` enum('pending','under_review','approved','rejected','suspended') NOT NULL DEFAULT 'pending',
  `settings` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`settings`)),
  `logo_url` text DEFAULT NULL,
  `cover_image_url` text DEFAULT NULL,
  `rejection_reason` text DEFAULT NULL,
  `approved_at` datetime DEFAULT NULL,
  `approved_by` char(36) DEFAULT NULL,
  `is_menu_ready` tinyint(1) NOT NULL DEFAULT 0,
  `commission_rate` decimal(5,2) DEFAULT NULL,
  `vat_enabled` tinyint(1) NOT NULL DEFAULT 0,
  `tax_rate` decimal(5,2) NOT NULL DEFAULT 0.00,
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `restaurants`
--

INSERT INTO `restaurants` (`id`, `owner_id`, `name`, `description`, `cuisine_type`, `delivery_fee_cents`, `minimum_order_cents`, `preparation_time_minutes`, `delivery_mode`, `phone`, `address_id`, `rating_avg`, `status`, `settings`, `logo_url`, `cover_image_url`, `rejection_reason`, `approved_at`, `approved_by`, `is_menu_ready`, `commission_rate`, `vat_enabled`, `tax_rate`, `created_at`, `updated_at`) VALUES
('dbe812b8-3442-45de-9f4e-27a1ac172d14', '578445fd-0c2c-4d6a-821d-6dc26b9a0448', 'Banwbrbd', 'Jdjebfbdjs', NULL, NULL, NULL, NULL, 'platform', NULL, NULL, NULL, 'pending', NULL, 'https://tuypureflow.com/FoodDelivery/uploads/logos/69c0dd7c687966.82072407_1774247292.jpg', NULL, NULL, NULL, NULL, 0, NULL, 0, 0.00, '2026-03-23 06:28:12', '2026-03-23 06:28:12');

--
-- Triggers `restaurants`
--
DELIMITER $$
CREATE TRIGGER `trg_restaurants_before_insert` BEFORE INSERT ON `restaurants` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `restaurant_branches`
--

CREATE TABLE `restaurant_branches` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `address_id` char(36) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `restaurant_documents`
--

CREATE TABLE `restaurant_documents` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `document_type` enum('business_permit','government_id','sanitary_permit','bir_certificate','dti_registration','sec_registration') NOT NULL,
  `file_url` text DEFAULT NULL,
  `status` enum('pending','approved','rejected') NOT NULL DEFAULT 'pending',
  `reviewed_by` char(36) DEFAULT NULL,
  `reviewed_at` datetime DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `restaurant_hours`
--

CREATE TABLE `restaurant_hours` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `day_of_week` tinyint(4) DEFAULT NULL,
  `open_time` time DEFAULT NULL,
  `close_time` time DEFAULT NULL,
  `is_closed` tinyint(1) NOT NULL DEFAULT 0,
  `break_start` time DEFAULT NULL,
  `break_end` time DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `restaurant_hours`
--
DELIMITER $$
CREATE TRIGGER `trg_restaurant_hours_before_insert` BEFORE INSERT ON `restaurant_hours` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `restaurant_metrics`
--

CREATE TABLE `restaurant_metrics` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `date` date DEFAULT NULL,
  `orders_count` int(11) DEFAULT 0,
  `revenue_cents` bigint(20) DEFAULT 0,
  `avg_preparation_time_minutes` int(11) DEFAULT NULL,
  `rating_avg` decimal(3,2) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `restaurant_metrics`
--
DELIMITER $$
CREATE TRIGGER `trg_restaurant_metrics_before_insert` BEFORE INSERT ON `restaurant_metrics` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `restaurant_onboarding`
--

CREATE TABLE `restaurant_onboarding` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `step_completed` int(11) NOT NULL DEFAULT 0,
  `is_submitted` tinyint(1) NOT NULL DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `restaurant_payout_accounts`
--

CREATE TABLE `restaurant_payout_accounts` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `type` enum('bank','gcash','paymaya') NOT NULL,
  `account_name` varchar(255) DEFAULT NULL,
  `account_number` varchar(255) DEFAULT NULL,
  `provider` varchar(255) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `restaurant_staff`
--

CREATE TABLE `restaurant_staff` (
  `id` char(36) NOT NULL,
  `restaurant_id` char(36) NOT NULL,
  `user_id` char(36) DEFAULT NULL,
  `role` varchar(50) DEFAULT 'staff',
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `restaurant_staff`
--
DELIMITER $$
CREATE TRIGGER `trg_restaurant_staff_before_insert` BEFORE INSERT ON `restaurant_staff` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `reviews`
--

CREATE TABLE `reviews` (
  `id` char(36) NOT NULL,
  `reviewer_id` char(36) DEFAULT NULL,
  `subject_type` varchar(50) DEFAULT NULL,
  `subject_id` char(36) DEFAULT NULL,
  `rating` tinyint(4) DEFAULT NULL,
  `comment` text DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `reviews`
--
DELIMITER $$
CREATE TRIGGER `trg_reviews_before_insert` BEFORE INSERT ON `reviews` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `rider_assignments`
--

CREATE TABLE `rider_assignments` (
  `id` char(36) NOT NULL,
  `order_id` char(36) NOT NULL,
  `rider_id` char(36) DEFAULT NULL,
  `assigned_at` datetime DEFAULT NULL,
  `accepted_at` datetime DEFAULT NULL,
  `picked_up_at` datetime DEFAULT NULL,
  `delivered_at` datetime DEFAULT NULL,
  `status` varchar(50) DEFAULT 'assigned'
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `rider_assignments`
--
DELIMITER $$
CREATE TRIGGER `trg_rider_assignments_before_insert` BEFORE INSERT ON `rider_assignments` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `rider_locations`
--

CREATE TABLE `rider_locations` (
  `id` char(36) NOT NULL,
  `rider_id` char(36) NOT NULL,
  `lat` double DEFAULT NULL,
  `lng` double DEFAULT NULL,
  `recorded_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `rider_locations`
--
DELIMITER $$
CREATE TRIGGER `trg_rider_locations_before_insert` BEFORE INSERT ON `rider_locations` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `rider_metrics`
--

CREATE TABLE `rider_metrics` (
  `id` char(36) NOT NULL,
  `rider_id` char(36) NOT NULL,
  `date` date DEFAULT NULL,
  `deliveries_completed` int(11) DEFAULT 0,
  `deliveries_cancelled` int(11) DEFAULT 0,
  `total_earnings_cents` bigint(20) DEFAULT 0,
  `avg_delivery_time_minutes` int(11) DEFAULT NULL,
  `rating_avg` decimal(3,2) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `rider_metrics`
--
DELIMITER $$
CREATE TRIGGER `trg_rider_metrics_before_insert` BEFORE INSERT ON `rider_metrics` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `rider_profiles`
--

CREATE TABLE `rider_profiles` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `vehicle` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`vehicle`)),
  `status` varchar(50) DEFAULT 'available',
  `rating_avg` decimal(3,2) DEFAULT 0.00,
  `on_shift` tinyint(1) DEFAULT 0,
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `rider_profiles`
--
DELIMITER $$
CREATE TRIGGER `trg_rider_profiles_before_insert` BEFORE INSERT ON `rider_profiles` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `roles`
--

CREATE TABLE `roles` (
  `id` char(36) NOT NULL,
  `name` varchar(255) NOT NULL,
  `description` text DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `roles`
--

INSERT INTO `roles` (`id`, `name`, `description`) VALUES
('d8bb0ea6-229c-11f1-843f-942d22244e1b', 'admin', NULL),
('d8bc1499-229c-11f1-843f-942d22244e1b', 'merchant', NULL),
('d8bcdac8-229c-11f1-843f-942d22244e1b', 'customer', NULL),
('d8bd7b4d-229c-11f1-843f-942d22244e1b', 'rider', NULL);

--
-- Triggers `roles`
--
DELIMITER $$
CREATE TRIGGER `trg_roles_before_insert` BEFORE INSERT ON `roles` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `role_permissions`
--

CREATE TABLE `role_permissions` (
  `role_id` char(36) NOT NULL,
  `permission_id` char(36) NOT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

-- --------------------------------------------------------

--
-- Table structure for table `transactions`
--

CREATE TABLE `transactions` (
  `id` char(36) NOT NULL,
  `payment_id` char(36) DEFAULT NULL,
  `type` enum('charge','refund','fee','payout') DEFAULT NULL,
  `amount_cents` bigint(20) DEFAULT NULL,
  `metadata` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`metadata`)),
  `created_at` datetime DEFAULT current_timestamp()
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Triggers `transactions`
--
DELIMITER $$
CREATE TRIGGER `trg_transactions_before_insert` BEFORE INSERT ON `transactions` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `users`
--

CREATE TABLE `users` (
  `id` char(36) NOT NULL,
  `name` varchar(255) DEFAULT NULL,
  `email` varchar(255) DEFAULT NULL,
  `phone` varchar(50) DEFAULT NULL,
  `password_hash` text DEFAULT NULL,
  `role_id` char(36) DEFAULT NULL,
  `profile_image` text DEFAULT NULL,
  `profile` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL CHECK (json_valid(`profile`)),
  `created_at` datetime DEFAULT current_timestamp(),
  `updated_at` datetime DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `deleted_at` datetime DEFAULT NULL,
  `is_verified` tinyint(1) DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `users`
--

INSERT INTO `users` (`id`, `name`, `email`, `phone`, `password_hash`, `role_id`, `profile_image`, `profile`, `created_at`, `updated_at`, `deleted_at`, `is_verified`) VALUES
('1800e946-7555-4fec-a76b-257ced09bfe5', 'Alissa Manrique', 'ar.manrique.upwork@gmail.com', NULL, '$2y$10$1nYv9pqMMxmM5QxYoG/Qn.c8QBGYk1RKwjI5LLYLbjMg03xsl803m', 'd8bcdac8-229c-11f1-843f-942d22244e1b', NULL, NULL, '2026-03-21 02:38:16', '2026-03-21 02:39:07', NULL, 1),
('1db0d3b8-bb11-44e3-a158-3b87492c6f76', 'John Rc Denver M. Roxas', 'denvermartinez2112@gmail.com', NULL, '$2y$10$AsllMAAKUaGaoLCpJP4i9.6/gSQ4LKuX8vzxblqPE8Dfs/hzn37bC', 'd8bcdac8-229c-11f1-843f-942d22244e1b', NULL, NULL, '2026-03-19 05:46:31', '2026-03-19 05:47:04', NULL, 1),
('578445fd-0c2c-4d6a-821d-6dc26b9a0448', 'Jsnenf', 'rccol061718@gmail.com', NULL, '$2y$10$.iuPRMum0yIb3IsQYqvGb.dw9n7r.NuESu2MFf13jrzZVgcS.53Pe', 'd8bc1499-229c-11f1-843f-942d22244e1b', NULL, NULL, '2026-03-23 06:28:12', '2026-03-23 06:28:12', NULL, 0),
('c212d6a3-9785-41c7-8d67-a41588bd79d6', 'Balmari', 'balmarihome@gmail.com', NULL, '$2y$10$XawutSMJTnGrmQZVItVIw.M1tpWw4j8UVGQ7gB8dEGuI9pFVYoZB.', 'd8bb0ea6-229c-11f1-843f-942d22244e1b', NULL, NULL, '2026-03-20 03:26:58', '2026-03-20 05:19:09', NULL, 0);

--
-- Triggers `users`
--
DELIMITER $$
CREATE TRIGGER `trg_users_before_insert` BEFORE INSERT ON `users` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

-- --------------------------------------------------------

--
-- Table structure for table `user_sessions`
--

CREATE TABLE `user_sessions` (
  `id` char(36) NOT NULL,
  `user_id` char(36) NOT NULL,
  `token` text DEFAULT NULL,
  `device` text DEFAULT NULL,
  `ip_address` varchar(100) DEFAULT NULL,
  `created_at` datetime DEFAULT current_timestamp(),
  `expires_at` datetime DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Dumping data for table `user_sessions`
--

INSERT INTO `user_sessions` (`id`, `user_id`, `token`, `device`, `ip_address`, `created_at`, `expires_at`) VALUES
('12a6b877-2e27-44d9-bb50-de7d986fe849', '1800e946-7555-4fec-a76b-257ced09bfe5', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxODAwZTk0Ni03NTU1LTRmZWMtYTc2Yi0yNTdjZWQwOWJmZTUiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzQwNjA3OTMsImV4cCI6MTc3NjY1Mjc5M30.ZmOvfy50wQmQv2mCu8ycJ9LXl9dAx2h5Iu4ot5dCv34', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6b45:8f1d:b3f5:90c1', '2026-03-21 02:39:53', '2026-04-20 02:39:53'),
('1fc5341a-3193-4b3b-9b9d-bd7a55d49706', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzM5ODMwODMsImV4cCI6MTc3NjU3NTA4M30.GIie6j0Uu7h2FeC2a1inuT9HjD9Ss3GGESxqxezBYf0', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6366:2878:1c8f:8b37', '2026-03-20 05:04:43', '2026-04-19 05:04:43'),
('23ec2c33-2d26-4071-8fc7-01db2b5c9c84', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzM5ODM0MTIsImV4cCI6MTc3NjU3NTQxMn0.YqPM3YjtZV5Or_ChuHUmVS99Sbrv9uN3wT1ag3us0Rk', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6366:2878:1c8f:8b37', '2026-03-20 05:10:12', '2026-04-19 05:10:12'),
('260adcb4-17c1-49a1-94c8-2800737d87de', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzQyNTE5NjMsImV4cCI6MTc3Njg0Mzk2M30.Q1n6KHB-WH5rZoBJbGSYZvzSo3Y3XkE5mc_etcsUhoY', 'okhttp/4.12.0', '2405:8d40:4c91:ee0a:bcec:337:1c01:1e1', '2026-03-23 07:46:03', '2026-04-22 07:46:03'),
('30aaedc5-23ef-4c7b-8d97-394913abf4bd', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzQzMTUyMTcsImV4cCI6MTc3NjkwNzIxN30.VUS9XfWFvOEt9YIipM6uwIRA9ol-OWD5eZ_43WlDbVs', 'okhttp/4.12.0', '2405:8d40:4c91:ee0a:e81:30c7:8602:5d69', '2026-03-24 01:20:17', '2026-04-23 01:20:17'),
('593150a5-c444-411b-8554-2037638454d2', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzQyMzY3OTgsImV4cCI6MTc3NjgyODc5OH0.Jr7ori1tBMVC4pTRDO-0M8TzcE6Y-nviOfwSqUH5k8c', 'okhttp/4.12.0', '2405:8d40:4c91:ee0a:dcbd:6874:4286:5b56', '2026-03-23 03:33:18', '2026-04-22 03:33:18'),
('65434063-455b-40a7-9a82-9cf6417e4921', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzQwNjE2MTQsImV4cCI6MTc3NjY1MzYxNH0.z4BPoNi1w4gTYi10OdnzUDJfU-cjhOraRFgyMwwJtlw', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6b45:8f1d:b3f5:90c1', '2026-03-21 02:53:34', '2026-04-20 02:53:34'),
('777a25c2-d3d4-45e8-89cd-a196b648054a', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzM5ODM4MzUsImV4cCI6MTc3NjU3NTgzNX0.8yP9gZdtL5pSnHRrW7234gzSWzSaSWaOY--uSpMgP4w', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6366:2878:1c8f:8b37', '2026-03-20 05:17:15', '2026-04-19 05:17:15'),
('7ff4151a-f739-4f4a-83b6-7ee15e98c424', '1db0d3b8-bb11-44e3-a158-3b87492c6f76', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxZGIwZDNiOC1iYjExLTQ0ZTMtYTE1OC0zYjg3NDkyYzZmNzYiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzM4OTkyMzksImV4cCI6MTc3NjQ5MTIzOX0.HXD2VsudD5RWKhpbQqhwNyw_YWQZL6AbI5sOnTML_tw', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6e47:2d25:f17d:4fc6', '2026-03-19 05:47:19', '2026-04-18 05:47:19'),
('b3518b80-3d81-4672-8e4b-191aceab1d77', '1db0d3b8-bb11-44e3-a158-3b87492c6f76', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxZGIwZDNiOC1iYjExLTQ0ZTMtYTE1OC0zYjg3NDkyYzZmNzYiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzM5MDU3NDQsImV4cCI6MTc3NjQ5Nzc0NH0._bOXK-7-TYvA-8uwIAXcYqObcpBPc0APUanppjoC5YA', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:960c:e7d1:28ec:61e2', '2026-03-19 07:35:44', '2026-04-18 07:35:44'),
('bd721fcc-8866-4be3-ac49-ce7c60efe46b', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzM5NzcyODUsImV4cCI6MTc3NjU2OTI4NX0.7v0uFSXjW_fYFBgVp4ApzNcblcCkwhjDeTlXgVhog54', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:a065:9640:4d59:49e1', '2026-03-20 03:28:05', '2026-04-19 03:28:05'),
('cf7c9811-4bc7-4098-bdca-ab9caf6f02ee', '1800e946-7555-4fec-a76b-257ced09bfe5', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxODAwZTk0Ni03NTU1LTRmZWMtYTc2Yi0yNTdjZWQwOWJmZTUiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzQwNjE0MDksImV4cCI6MTc3NjY1MzQwOX0.hJoZmokqPUmsAcpDxl5VCjdal9BkfFypyjtZ_LQKk8Y', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6b45:8f1d:b3f5:90c1', '2026-03-21 02:50:09', '2026-04-20 02:50:09'),
('d64c07b7-5816-433e-96bf-8d6abc8812f6', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzM5ODQwMzQsImV4cCI6MTc3NjU3NjAzNH0.y2VghMuMPV8kPekMzbRnn1TRTTmyNRwp14rGsiFRYUk', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6366:2878:1c8f:8b37', '2026-03-20 05:20:34', '2026-04-19 05:20:34'),
('d79f7965-f821-40ee-9539-2a1ecb9d2020', '1db0d3b8-bb11-44e3-a158-3b87492c6f76', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxZGIwZDNiOC1iYjExLTQ0ZTMtYTE1OC0zYjg3NDkyYzZmNzYiLCJyb2xlIjoiY3VzdG9tZXIiLCJpYXQiOjE3NzM5MDYzMDAsImV4cCI6MTc3NjQ5ODMwMH0.7dVhWd6hR2xgWi6lK6PQkNwC86GH4ech8k6YtRrbQts', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:960c:e7d1:28ec:61e2', '2026-03-19 07:45:00', '2026-04-18 07:45:00'),
('f29c41a6-9b00-4f9a-917d-996c73c32618', '578445fd-0c2c-4d6a-821d-6dc26b9a0448', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiI1Nzg0NDVmZC0wYzJjLTRkNmEtODIxZC02ZGMyNmI5YTA0NDgiLCJyb2xlIjoibWVyY2hhbnQiLCJpYXQiOjE3NzQyNDczODcsImV4cCI6MTc3NjgzOTM4N30.s2GLO4YM9TUf2MEjXz6CQfaAOMr8i3ZVmPknX7bcjLk', 'okhttp/4.12.0', '2405:8d40:4c91:ee0a:1a01:dbee:b849:f6f6', '2026-03-23 06:29:47', '2026-04-22 06:29:47'),
('f4a83840-108b-41ad-8223-e010d8f605ac', 'c212d6a3-9785-41c7-8d67-a41588bd79d6', 'eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJjMjEyZDZhMy05Nzg1LTQxYzctOGQ2Ny1hNDE1ODhiZDc5ZDYiLCJyb2xlIjoiYWRtaW4iLCJpYXQiOjE3NzM5ODQ2NDYsImV4cCI6MTc3NjU3NjY0Nn0.887UD2wz8ormWPC7kDWy5iN_zv_jQ36IfGlFSTYS8G8', 'okhttp/4.12.0', '2405:8d40:4483:7b2e:6366:2878:1c8f:8b37', '2026-03-20 05:30:46', '2026-04-19 05:30:46');

--
-- Triggers `user_sessions`
--
DELIMITER $$
CREATE TRIGGER `trg_user_sessions_before_insert` BEFORE INSERT ON `user_sessions` FOR EACH ROW BEGIN
  IF NEW.id IS NULL OR NEW.id = '' THEN
    SET NEW.id = UUID();
  END IF;
END
$$
DELIMITER ;

--
-- Indexes for dumped tables
--

--
-- Indexes for table `addresses`
--
ALTER TABLE `addresses`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `analytics_reports`
--
ALTER TABLE `analytics_reports`
  ADD PRIMARY KEY (`id`),
  ADD KEY `generated_by` (`generated_by`);

--
-- Indexes for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `actor_id` (`actor_id`);

--
-- Indexes for table `carts`
--
ALTER TABLE `carts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `restaurant_id` (`restaurant_id`);

--
-- Indexes for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `cart_id` (`cart_id`),
  ADD KEY `menu_item_id` (`menu_item_id`);

--
-- Indexes for table `customer_metrics`
--
ALTER TABLE `customer_metrics`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `favorite_restaurant_id` (`favorite_restaurant_id`);

--
-- Indexes for table `delivery_zones`
--
ALTER TABLE `delivery_zones`
  ADD PRIMARY KEY (`id`),
  ADD KEY `restaurant_id` (`restaurant_id`);

--
-- Indexes for table `delivery_proofs`
--
ALTER TABLE `delivery_proofs`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`),
  ADD KEY `rider_id` (`rider_id`);

--
-- Indexes for table `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `favorites`
--
ALTER TABLE `favorites`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `restaurant_id` (`restaurant_id`);

--
-- Indexes for table `fraud_flags`
--
ALTER TABLE `fraud_flags`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `item_metrics`
--
ALTER TABLE `item_metrics`
  ADD PRIMARY KEY (`id`),
  ADD KEY `menu_item_id` (`menu_item_id`);

--
-- Indexes for table `item_option_choices`
--
ALTER TABLE `item_option_choices`
  ADD PRIMARY KEY (`id`),
  ADD KEY `option_group_id` (`option_group_id`);

--
-- Indexes for table `item_option_groups`
--
ALTER TABLE `item_option_groups`
  ADD PRIMARY KEY (`id`),
  ADD KEY `menu_item_id` (`menu_item_id`);

--
-- Indexes for table `menu_categories`
--
ALTER TABLE `menu_categories`
  ADD PRIMARY KEY (`id`),
  ADD KEY `restaurant_id` (`restaurant_id`);

--
-- Indexes for table `menu_items`
--
ALTER TABLE `menu_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `restaurant_id` (`restaurant_id`),
  ADD KEY `category_id` (`category_id`);

--
-- Indexes for table `menu_item_images`
--
ALTER TABLE `menu_item_images`
  ADD PRIMARY KEY (`id`),
  ADD KEY `menu_item_id` (`menu_item_id`);

--
-- Indexes for table `messages`
--
ALTER TABLE `messages`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`),
  ADD KEY `sender_id` (`sender_id`);

--
-- Indexes for table `notifications`
--
ALTER TABLE `notifications`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `orders`
--
ALTER TABLE `orders`
  ADD PRIMARY KEY (`id`),
  ADD KEY `delivery_address_id` (`delivery_address_id`),
  ADD KEY `idx_orders_customer` (`customer_id`),
  ADD KEY `idx_orders_restaurant_status` (`restaurant_id`,`status`);

--
-- Indexes for table `order_items`
--
ALTER TABLE `order_items`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`),
  ADD KEY `menu_item_id` (`menu_item_id`);

--
-- Indexes for table `order_metrics`
--
ALTER TABLE `order_metrics`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `order_status_history`
--
ALTER TABLE `order_status_history`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`),
  ADD KEY `changed_by_user_id` (`changed_by_user_id`);

--
-- Indexes for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `token` (`token`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `payments`
--
ALTER TABLE `payments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`);

--
-- Indexes for table `payouts`
--
ALTER TABLE `payouts`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `permissions`
--
ALTER TABLE `permissions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `platform_metrics`
--
ALTER TABLE `platform_metrics`
  ADD PRIMARY KEY (`id`);

--
-- Indexes for table `promotions`
--
ALTER TABLE `promotions`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `code` (`code`);

--
-- Indexes for table `promotion_redemptions`
--
ALTER TABLE `promotion_redemptions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `promotion_id` (`promotion_id`),
  ADD KEY `user_id` (`user_id`),
  ADD KEY `order_id` (`order_id`);

--
-- Indexes for table `restaurants`
--
ALTER TABLE `restaurants`
  ADD PRIMARY KEY (`id`),
  ADD KEY `address_id` (`address_id`),
  ADD KEY `fk_restaurants_approved_by_users` (`approved_by`),
  ADD KEY `idx_restaurants_owner_id` (`owner_id`),
  ADD KEY `idx_restaurants_status` (`status`),
  ADD KEY `idx_restaurants_cuisine_type` (`cuisine_type`);

--
-- Indexes for table `restaurant_branches`
--
ALTER TABLE `restaurant_branches`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_restaurant_branches_restaurant_id` (`restaurant_id`),
  ADD KEY `idx_restaurant_branches_address_id` (`address_id`);

--
-- Indexes for table `restaurant_documents`
--
ALTER TABLE `restaurant_documents`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_restaurant_documents_restaurant_id` (`restaurant_id`),
  ADD KEY `idx_restaurant_documents_reviewed_by` (`reviewed_by`);

--
-- Indexes for table `restaurant_hours`
--
ALTER TABLE `restaurant_hours`
  ADD PRIMARY KEY (`id`),
  ADD KEY `restaurant_id` (`restaurant_id`);

--
-- Indexes for table `restaurant_metrics`
--
ALTER TABLE `restaurant_metrics`
  ADD PRIMARY KEY (`id`),
  ADD KEY `restaurant_id` (`restaurant_id`);

--
-- Indexes for table `restaurant_onboarding`
--
ALTER TABLE `restaurant_onboarding`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_restaurant_onboarding_restaurant_id` (`restaurant_id`),
  ADD KEY `idx_restaurant_onboarding_step` (`step_completed`);

--
-- Indexes for table `restaurant_payout_accounts`
--
ALTER TABLE `restaurant_payout_accounts`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_restaurant_payout_accounts_restaurant_id` (`restaurant_id`),
  ADD KEY `idx_restaurant_payout_accounts_type` (`type`),
  ADD KEY `idx_restaurant_payout_accounts_account_number` (`account_number`);

--
-- Indexes for table `restaurant_staff`
--
ALTER TABLE `restaurant_staff`
  ADD PRIMARY KEY (`id`),
  ADD KEY `restaurant_id` (`restaurant_id`),
  ADD KEY `user_id` (`user_id`);

--
-- Indexes for table `reviews`
--
ALTER TABLE `reviews`
  ADD PRIMARY KEY (`id`),
  ADD KEY `reviewer_id` (`reviewer_id`);

--
-- Indexes for table `rider_assignments`
--
ALTER TABLE `rider_assignments`
  ADD PRIMARY KEY (`id`),
  ADD KEY `order_id` (`order_id`),
  ADD KEY `rider_id` (`rider_id`);

--
-- Indexes for table `rider_locations`
--
ALTER TABLE `rider_locations`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_rider_locations_rider` (`rider_id`);

--
-- Indexes for table `rider_metrics`
--
ALTER TABLE `rider_metrics`
  ADD PRIMARY KEY (`id`),
  ADD KEY `rider_id` (`rider_id`);

--
-- Indexes for table `rider_profiles`
--
ALTER TABLE `rider_profiles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `user_id` (`user_id`);

--
-- Indexes for table `roles`
--
ALTER TABLE `roles`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `name` (`name`);

--
-- Indexes for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD PRIMARY KEY (`role_id`,`permission_id`),
  ADD KEY `permission_id` (`permission_id`);

--
-- Indexes for table `transactions`
--
ALTER TABLE `transactions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `idx_transactions_payment` (`payment_id`);

--
-- Indexes for table `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id`),
  ADD UNIQUE KEY `email` (`email`),
  ADD UNIQUE KEY `phone` (`phone`),
  ADD KEY `role_id` (`role_id`);

--
-- Indexes for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD PRIMARY KEY (`id`),
  ADD KEY `user_id` (`user_id`);

--
-- Constraints for dumped tables
--

--
-- Constraints for table `addresses`
--
ALTER TABLE `addresses`
  ADD CONSTRAINT `addresses_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `analytics_reports`
--
ALTER TABLE `analytics_reports`
  ADD CONSTRAINT `analytics_reports_ibfk_1` FOREIGN KEY (`generated_by`) REFERENCES `users` (`id`);

--
-- Constraints for table `audit_logs`
--
ALTER TABLE `audit_logs`
  ADD CONSTRAINT `audit_logs_ibfk_1` FOREIGN KEY (`actor_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `carts`
--
ALTER TABLE `carts`
  ADD CONSTRAINT `carts_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `carts_ibfk_2` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`);

--
-- Constraints for table `cart_items`
--
ALTER TABLE `cart_items`
  ADD CONSTRAINT `cart_items_ibfk_1` FOREIGN KEY (`cart_id`) REFERENCES `carts` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `cart_items_ibfk_2` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`);

--
-- Constraints for table `customer_metrics`
--
ALTER TABLE `customer_metrics`
  ADD CONSTRAINT `customer_metrics_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `customer_metrics_ibfk_2` FOREIGN KEY (`favorite_restaurant_id`) REFERENCES `restaurants` (`id`);

--
-- Constraints for table `delivery_zones`
--
ALTER TABLE `delivery_zones`
  ADD CONSTRAINT `delivery_zones_ibfk_1` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `delivery_proofs`
--
ALTER TABLE `delivery_proofs`
  ADD CONSTRAINT `delivery_proofs_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `delivery_proofs_ibfk_2` FOREIGN KEY (`rider_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `email_verifications`
--
ALTER TABLE `email_verifications`
  ADD CONSTRAINT `email_verifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `favorites`
--
ALTER TABLE `favorites`
  ADD CONSTRAINT `favorites_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `favorites_ibfk_2` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`);

--
-- Constraints for table `item_metrics`
--
ALTER TABLE `item_metrics`
  ADD CONSTRAINT `item_metrics_ibfk_1` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `item_option_choices`
--
ALTER TABLE `item_option_choices`
  ADD CONSTRAINT `item_option_choices_ibfk_1` FOREIGN KEY (`option_group_id`) REFERENCES `item_option_groups` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `item_option_groups`
--
ALTER TABLE `item_option_groups`
  ADD CONSTRAINT `item_option_groups_ibfk_1` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`);

--
-- Constraints for table `menu_categories`
--
ALTER TABLE `menu_categories`
  ADD CONSTRAINT `menu_categories_ibfk_1` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `menu_items`
--
ALTER TABLE `menu_items`
  ADD CONSTRAINT `menu_items_ibfk_1` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `menu_items_ibfk_2` FOREIGN KEY (`category_id`) REFERENCES `menu_categories` (`id`);

--
-- Constraints for table `menu_item_images`
--
ALTER TABLE `menu_item_images`
  ADD CONSTRAINT `menu_item_images_ibfk_1` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `messages`
--
ALTER TABLE `messages`
  ADD CONSTRAINT `messages_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  ADD CONSTRAINT `messages_ibfk_2` FOREIGN KEY (`sender_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `notifications`
--
ALTER TABLE `notifications`
  ADD CONSTRAINT `notifications_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `orders`
--
ALTER TABLE `orders`
  ADD CONSTRAINT `orders_ibfk_1` FOREIGN KEY (`customer_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `orders_ibfk_2` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`),
  ADD CONSTRAINT `orders_ibfk_3` FOREIGN KEY (`delivery_address_id`) REFERENCES `addresses` (`id`);

--
-- Constraints for table `order_items`
--
ALTER TABLE `order_items`
  ADD CONSTRAINT `order_items_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `order_items_ibfk_2` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`);

--
-- Constraints for table `order_status_history`
--
ALTER TABLE `order_status_history`
  ADD CONSTRAINT `order_status_history_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`),
  ADD CONSTRAINT `order_status_history_ibfk_2` FOREIGN KEY (`changed_by_user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `password_resets`
--
ALTER TABLE `password_resets`
  ADD CONSTRAINT `password_resets_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `payments`
--
ALTER TABLE `payments`
  ADD CONSTRAINT `payments_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `promotion_redemptions`
--
ALTER TABLE `promotion_redemptions`
  ADD CONSTRAINT `promotion_redemptions_ibfk_1` FOREIGN KEY (`promotion_id`) REFERENCES `promotions` (`id`),
  ADD CONSTRAINT `promotion_redemptions_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`),
  ADD CONSTRAINT `promotion_redemptions_ibfk_3` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`);

--
-- Constraints for table `restaurants`
--
ALTER TABLE `restaurants`
  ADD CONSTRAINT `fk_restaurants_approved_by_users` FOREIGN KEY (`approved_by`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `restaurants_ibfk_1` FOREIGN KEY (`owner_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `restaurants_ibfk_2` FOREIGN KEY (`address_id`) REFERENCES `addresses` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `restaurant_branches`
--
ALTER TABLE `restaurant_branches`
  ADD CONSTRAINT `fk_restaurant_branches_address` FOREIGN KEY (`address_id`) REFERENCES `addresses` (`id`) ON DELETE SET NULL,
  ADD CONSTRAINT `fk_restaurant_branches_restaurant` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `restaurant_documents`
--
ALTER TABLE `restaurant_documents`
  ADD CONSTRAINT `fk_restaurant_documents_restaurant` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `fk_restaurant_documents_reviewed_by` FOREIGN KEY (`reviewed_by`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `restaurant_hours`
--
ALTER TABLE `restaurant_hours`
  ADD CONSTRAINT `restaurant_hours_ibfk_1` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `restaurant_metrics`
--
ALTER TABLE `restaurant_metrics`
  ADD CONSTRAINT `restaurant_metrics_ibfk_1` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `restaurant_onboarding`
--
ALTER TABLE `restaurant_onboarding`
  ADD CONSTRAINT `fk_restaurant_onboarding_restaurant` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `restaurant_payout_accounts`
--
ALTER TABLE `restaurant_payout_accounts`
  ADD CONSTRAINT `fk_restaurant_payout_accounts_restaurant` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `restaurant_staff`
--
ALTER TABLE `restaurant_staff`
  ADD CONSTRAINT `restaurant_staff_ibfk_1` FOREIGN KEY (`restaurant_id`) REFERENCES `restaurants` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `restaurant_staff_ibfk_2` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `reviews`
--
ALTER TABLE `reviews`
  ADD CONSTRAINT `reviews_ibfk_1` FOREIGN KEY (`reviewer_id`) REFERENCES `users` (`id`);

--
-- Constraints for table `rider_assignments`
--
ALTER TABLE `rider_assignments`
  ADD CONSTRAINT `rider_assignments_ibfk_1` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `rider_assignments_ibfk_2` FOREIGN KEY (`rider_id`) REFERENCES `users` (`id`) ON DELETE SET NULL;

--
-- Constraints for table `rider_locations`
--
ALTER TABLE `rider_locations`
  ADD CONSTRAINT `rider_locations_ibfk_1` FOREIGN KEY (`rider_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `rider_metrics`
--
ALTER TABLE `rider_metrics`
  ADD CONSTRAINT `rider_metrics_ibfk_1` FOREIGN KEY (`rider_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `rider_profiles`
--
ALTER TABLE `rider_profiles`
  ADD CONSTRAINT `rider_profiles_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `role_permissions`
--
ALTER TABLE `role_permissions`
  ADD CONSTRAINT `role_permissions_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`) ON DELETE CASCADE,
  ADD CONSTRAINT `role_permissions_ibfk_2` FOREIGN KEY (`permission_id`) REFERENCES `permissions` (`id`) ON DELETE CASCADE;

--
-- Constraints for table `transactions`
--
ALTER TABLE `transactions`
  ADD CONSTRAINT `transactions_ibfk_1` FOREIGN KEY (`payment_id`) REFERENCES `payments` (`id`);

--
-- Constraints for table `users`
--
ALTER TABLE `users`
  ADD CONSTRAINT `users_ibfk_1` FOREIGN KEY (`role_id`) REFERENCES `roles` (`id`);

--
-- Constraints for table `user_sessions`
--
ALTER TABLE `user_sessions`
  ADD CONSTRAINT `user_sessions_ibfk_1` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
