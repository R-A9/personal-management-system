# Expense Tracker PHP Sync Server

A complete PHP HTTP server implementation for syncing data with the Expense Tracker mobile app.

## 🚀 Features

- **RESTful API** with 4 main endpoints
- **MySQL Database** with optimized schema
- **Bearer Token Authentication** 
- **CORS Support** for web clients
- **Comprehensive Logging** of sync activities
- **Device Conflict Resolution**
- **Philippine Timezone Support**

## 📋 Requirements

- PHP 7.4 or higher
- MySQL 5.7 or higher
- Apache/Nginx web server
- PDO MySQL extension

## ⚙️ Installation

### 1. Upload Files
Upload all files to your web server (e.g., `/var/www/html/api/sync/`)

### 2. Configure Database
Edit `config.php` with your database credentials:

```php
define('DB_HOST', 'localhost');
define('DB_NAME', 'expense_tracker_sync');
define('DB_USER', 'your_db_user');
define('DB_PASS', 'your_db_password');
define('API_KEY', 'your-secret-api-key-here');
```

### 3. Create Database
Create a MySQL database:

```sql
CREATE DATABASE expense_tracker_sync CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
```

### 4. Set Permissions
Ensure PHP has write permissions to the directory.

### 5. Test Installation
Visit: `http://your-domain.com/api/sync/test`

## 📡 API Endpoints

### 1. Test Connection
```http
GET /api/sync/test
Authorization: Bearer your-api-key
```

**Response:**
```json
{
  "status": "ok",
  "message": "Server is ready for sync",
  "timestamp": "2025-08-30T12:00:00+08:00",
  "server": "PHP Expense Tracker Sync Server v1.0"
}
```

### 2. Upload Data
```http
POST /api/sync/upload
Authorization: Bearer your-api-key
Content-Type: application/json
```

**Request Body:**
```json
{
  "expenses": [...],
  "income": [...],
  "categories": [...],
  "deviceId": "device123",
  "timestamp": "2025-08-30T12:00:00.000Z"
}
```

### 3. Download Data
```http
GET /api/sync/download?deviceId=device123
Authorization: Bearer your-api-key
```

### 4. Server Statistics
```http
GET /api/sync/stats
Authorization: Bearer your-api-key
```

## 🔧 Apache Configuration

Create `.htaccess` file in your sync directory:

```apache
RewriteEngine On
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ index.php [QSA,L]

# Enable CORS
Header always set Access-Control-Allow-Origin "*"
Header always set Access-Control-Allow-Methods "GET, POST, PUT, DELETE, OPTIONS"
Header always set Access-Control-Allow-Headers "Content-Type, Authorization"

# Handle preflight requests
RewriteCond %{REQUEST_METHOD} OPTIONS
RewriteRule ^(.*)$ index.php [QSA,L]
```

## 🔐 Security Notes

1. **Change the API Key** in `config.php`
2. **Use HTTPS** in production
3. **Restrict database user permissions**
4. **Set proper file permissions** (644 for files, 755 for directories)
5. **Disable error reporting** in production

## 📱 App Configuration

In your expense tracker app, configure:

- **Server URL**: `https://your-domain.com/api/sync`
- **API Key**: `your-secret-api-key-here`
- **Sync Interval**: 5 minutes (or desired frequency)

## 🗄️ Database Schema

The server automatically creates these tables:

- **expenses**: Store expense records
- **income**: Store income records  
- **categories**: Store expense categories
- **sync_log**: Track sync activities

## 🚨 Troubleshooting

### Common Issues:

1. **500 Error**: Check database credentials in `config.php`
2. **CORS Error**: Ensure `.htaccess` is configured properly
3. **Permission Denied**: Check file permissions
4. **Database Connection**: Verify MySQL service is running

### Debug Mode:
Set in `config.php`:
```php
error_reporting(E_ALL);
ini_set('display_errors', 1);
```

## 📊 Monitoring

Check sync statistics at: `GET /api/sync/stats`

This provides:
- Total records count
- Active devices
- Recent sync activities
- 24-hour sync count

## 🔄 Backup

Regular database backups recommended:
```bash
mysqldump -u username -p expense_tracker_sync > backup.sql
```

---

**Ready to sync!** 🎉 Your PHP server is now ready to handle expense tracker synchronization.
