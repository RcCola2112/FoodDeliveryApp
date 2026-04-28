Database notes:

Make sure the following table exists for email verifications:

CREATE TABLE `email_verifications` (
  `id` varchar(36) NOT NULL,
  `user_id` varchar(36) NOT NULL,
  `code` varchar(16) NOT NULL,
  `expires_at` datetime NOT NULL,
  `created_at` datetime NOT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;

If you prefer, you can run the SQL in your MySQL client. The `register.php` will attempt to insert into this table; if it doesn't exist the insert will fail silently but the user will still be created and a local email log will contain the generated code.
