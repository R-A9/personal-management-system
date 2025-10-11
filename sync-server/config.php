<?php
/**
 * Configuration file for Expense Tracker Sync Server
 */

// Database configuration
define('DB_HOST', 'localhost');              // Your MySQL server (usually localhost)
define('DB_NAME', 'expensetracker');   // Your database name
define('DB_USER', 'root');       // Your MySQL username
define('DB_PASS', '');

// API Security
define('API_KEY', '123456');  // ← Change this!
define('REQUIRE_API_KEY', true);

// Server settings
define('TIMEZONE', 'Asia/Manila'); // Philippine timezone
define('LOG_LEVEL', 'info');

// Set timezone
date_default_timezone_set(TIMEZONE);

// Error reporting (disable in production)
error_reporting(E_ALL);
ini_set('display_errors', 1);

?>
