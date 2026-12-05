-- Yasmine Beauté — Algerian Cosmetics E-Commerce MySQL Schema
-- Requires MySQL 8.0+ or MariaDB 10.5+ (utf8mb4 for French, Arabic & English)

CREATE DATABASE IF NOT EXISTS `yasmine_beaute`
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE `yasmine_beaute`;

CREATE TABLE IF NOT EXISTS `wilayas` (
  `code` CHAR(2) NOT NULL,
  `name_fr` VARCHAR(100) NOT NULL,
  `name_ar` VARCHAR(100) NOT NULL,
  `name_en` VARCHAR(100) NOT NULL,
  `home_fee_dzd` INT UNSIGNED NOT NULL DEFAULT 700,
  `stopdesk_fee_dzd` INT UNSIGNED NOT NULL DEFAULT 450,
  `estimated_days` VARCHAR(20) NOT NULL DEFAULT '2-4 jours',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `full_name` VARCHAR(120) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `phone` VARCHAR(24) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `role` ENUM('customer', 'admin') NOT NULL DEFAULT 'customer',
  `wilaya_code` CHAR(2) NULL,
  `commune` VARCHAR(120) NULL,
  `address` VARCHAR(255) NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_users_email` (`email`),
  KEY `idx_users_phone` (`phone`),
  CONSTRAINT `fk_users_wilaya` FOREIGN KEY (`wilaya_code`) REFERENCES `wilayas` (`code`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `categories` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `slug` VARCHAR(80) NOT NULL,
  `name_fr` VARCHAR(100) NOT NULL,
  `name_ar` VARCHAR(100) NOT NULL,
  `name_en` VARCHAR(100) NOT NULL,
  `description_fr` VARCHAR(255) NULL,
  `image_url` VARCHAR(255) NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_categories_slug` (`slug`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `products` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category_id` INT UNSIGNED NOT NULL,
  `slug` VARCHAR(140) NOT NULL,
  `sku` VARCHAR(50) NOT NULL,
  `brand` VARCHAR(100) NOT NULL DEFAULT 'Yasmine Beauté',
  `name_fr` VARCHAR(160) NOT NULL,
  `name_ar` VARCHAR(160) NOT NULL,
  `name_en` VARCHAR(160) NOT NULL,
  `subtitle_fr` VARCHAR(220) NULL,
  `subtitle_ar` VARCHAR(220) NULL,
  `subtitle_en` VARCHAR(220) NULL,
  `description_fr` TEXT NOT NULL,
  `description_ar` TEXT NOT NULL,
  `description_en` TEXT NOT NULL,
  `ingredients` TEXT NULL,
  `skin_type` VARCHAR(100) NULL,
  `volume_label` VARCHAR(50) NULL,
  `price_dzd` INT UNSIGNED NOT NULL,
  `compare_at_dzd` INT UNSIGNED NULL,
  `stock` INT UNSIGNED NOT NULL DEFAULT 0,
  `image_url` VARCHAR(255) NOT NULL,
  `gallery_json` JSON NULL,
  `shades_json` JSON NULL,
  `is_featured` TINYINT(1) NOT NULL DEFAULT 0,
  `is_bestseller` TINYINT(1) NOT NULL DEFAULT 0,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `rating_avg` DECIMAL(3,2) NOT NULL DEFAULT 4.80,
  `review_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_products_slug` (`slug`),
  UNIQUE KEY `uq_products_sku` (`sku`),
  KEY `idx_products_category` (`category_id`),
  KEY `idx_products_active_featured` (`is_active`, `is_featured`),
  CONSTRAINT `fk_products_category` FOREIGN KEY (`category_id`) REFERENCES `categories` (`id`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `promo_codes` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `code` VARCHAR(40) NOT NULL,
  `discount_type` ENUM('percent', 'fixed', 'free_shipping') NOT NULL,
  `discount_value` INT UNSIGNED NOT NULL DEFAULT 0,
  `min_order_dzd` INT UNSIGNED NOT NULL DEFAULT 0,
  `max_uses` INT UNSIGNED NULL,
  `used_count` INT UNSIGNED NOT NULL DEFAULT 0,
  `expires_at` DATETIME NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_promo_code` (`code`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `orders` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_number` VARCHAR(32) NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `customer_name` VARCHAR(120) NOT NULL,
  `customer_phone` VARCHAR(24) NOT NULL,
  `customer_email` VARCHAR(160) NULL,
  `wilaya_code` CHAR(2) NOT NULL,
  `commune` VARCHAR(120) NOT NULL,
  `address` VARCHAR(255) NOT NULL,
  `delivery_type` ENUM('home', 'stopdesk') NOT NULL DEFAULT 'home',
  `payment_method` ENUM('cod', 'baridimob', 'cib') NOT NULL DEFAULT 'cod',
  `payment_reference` VARCHAR(100) NULL,
  `subtotal_dzd` INT UNSIGNED NOT NULL,
  `shipping_fee_dzd` INT UNSIGNED NOT NULL,
  `discount_dzd` INT UNSIGNED NOT NULL DEFAULT 0,
  `total_dzd` INT UNSIGNED NOT NULL,
  `promo_code` VARCHAR(40) NULL,
  `status` ENUM('pending', 'confirmed', 'preparing', 'shipped', 'delivered', 'cancelled') NOT NULL DEFAULT 'pending',
  `notes` TEXT NULL,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `updated_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uq_orders_number` (`order_number`),
  KEY `idx_orders_phone` (`customer_phone`),
  KEY `idx_orders_status` (`status`),
  KEY `idx_orders_wilaya` (`wilaya_code`),
  CONSTRAINT `fk_orders_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL,
  CONSTRAINT `fk_orders_wilaya` FOREIGN KEY (`wilaya_code`) REFERENCES `wilayas` (`code`) ON DELETE RESTRICT
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `order_items` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `order_id` INT UNSIGNED NOT NULL,
  `product_id` INT UNSIGNED NULL,
  `product_name` VARCHAR(160) NOT NULL,
  `shade` VARCHAR(80) NULL,
  `unit_price_dzd` INT UNSIGNED NOT NULL,
  `quantity` INT UNSIGNED NOT NULL,
  `line_total_dzd` INT UNSIGNED NOT NULL,
  PRIMARY KEY (`id`),
  KEY `idx_order_items_order` (`order_id`),
  CONSTRAINT `fk_order_items_order` FOREIGN KEY (`order_id`) REFERENCES `orders` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_order_items_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS `reviews` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `product_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NULL,
  `author_name` VARCHAR(100) NOT NULL,
  `rating` TINYINT UNSIGNED NOT NULL,
  `comment` TEXT NOT NULL,
  `is_verified` TINYINT(1) NOT NULL DEFAULT 1,
  `created_at` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_reviews_product` (`product_id`),
  CONSTRAINT `fk_reviews_product` FOREIGN KEY (`product_id`) REFERENCES `products` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_reviews_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
