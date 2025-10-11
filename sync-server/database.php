<?php
/**
 * Database class for Expense Tracker Sync Server
 */

class Database {
    private $pdo;
    
    public function __construct() {
        $this->connect();
        $this->initializeTables();
    }
    
    /**
     * Connect to MySQL database
     */
    private function connect() {
        try {
            $dsn = "mysql:host=" . DB_HOST . ";dbname=" . DB_NAME . ";charset=utf8mb4";
            $this->pdo = new PDO($dsn, DB_USER, DB_PASS, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false
            ]);
        } catch (PDOException $e) {
            throw new Exception("Database connection failed: " . $e->getMessage(), 500);
        }
    }
    
    /**
     * Initialize database tables
     */
    private function initializeTables() {
        // Create expenses table
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS expenses (
                id VARCHAR(255) PRIMARY KEY,
                money DECIMAL(15,2) NOT NULL,
                currency VARCHAR(10) NOT NULL,
                type_name VARCHAR(255) NOT NULL,
                type_value VARCHAR(255) NOT NULL,
                description TEXT,
                date DATETIME NOT NULL,
                payment_method VARCHAR(255),
                deleted BOOLEAN DEFAULT FALSE,
                device_id VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_device_id (device_id),
                INDEX idx_deleted (deleted),
                INDEX idx_date (date)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Create income table
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS income (
                id VARCHAR(255) PRIMARY KEY,
                amount DECIMAL(15,2) NOT NULL,
                currency VARCHAR(10) NOT NULL,
                source VARCHAR(255) NOT NULL,
                description TEXT,
                date DATETIME NOT NULL,
                deleted BOOLEAN DEFAULT FALSE,
                device_id VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_device_id (device_id),
                INDEX idx_deleted (deleted),
                INDEX idx_date (date)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Create categories table
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS categories (
                name VARCHAR(255) NOT NULL,
                value VARCHAR(255) PRIMARY KEY,
                icon VARCHAR(20),
                color VARCHAR(20),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Create sync log table
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS sync_log (
                id INT AUTO_INCREMENT PRIMARY KEY,
                device_id VARCHAR(255) NOT NULL,
                action VARCHAR(50) NOT NULL,
                timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                data_type VARCHAR(50),
                record_count INT DEFAULT 0,
                INDEX idx_device_id (device_id),
                INDEX idx_timestamp (timestamp)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Create allocations table (allocation rules/definitions)
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS allocations (
                id VARCHAR(255) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                description TEXT,
                source_type ENUM('income', 'payment_method', 'balance') NOT NULL,
                source_value VARCHAR(255) NOT NULL,
                target_name VARCHAR(255) NOT NULL,
                target_description TEXT,
                percentage DECIMAL(5,2) NOT NULL CHECK (percentage > 0 AND percentage <= 100),
                currency VARCHAR(10) NOT NULL DEFAULT 'USD',
                is_active BOOLEAN DEFAULT TRUE,
                auto_allocate BOOLEAN DEFAULT FALSE,
                priority INT DEFAULT 0,
                device_id VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_device_id (device_id),
                INDEX idx_source_value (source_value),
                INDEX idx_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Create allocation transactions table (record of allocations applied)
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS allocation_transactions (
                id VARCHAR(255) PRIMARY KEY,
                allocation_id VARCHAR(255) NOT NULL,
                source_amount DECIMAL(15,2) NOT NULL,
                allocated_amount DECIMAL(15,2) NOT NULL,
                percentage_applied DECIMAL(5,2) NOT NULL,
                currency VARCHAR(10) NOT NULL,
                source_type VARCHAR(50) NOT NULL,
                source_value VARCHAR(255) NOT NULL,
                target_name VARCHAR(255) NOT NULL,
                description TEXT,
                transaction_date DATETIME NOT NULL,
                device_id VARCHAR(255),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_allocation_id (allocation_id),
                INDEX idx_device_id (device_id),
                INDEX idx_transaction_date (transaction_date),
                FOREIGN KEY (allocation_id) REFERENCES allocations(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
        
        // Create allocation balances table (track allocated funds)
        $this->pdo->exec("
            CREATE TABLE IF NOT EXISTS allocation_balances (
                id VARCHAR(255) PRIMARY KEY,
                allocation_id VARCHAR(255) NOT NULL,
                target_name VARCHAR(255) NOT NULL,
                current_balance DECIMAL(15,2) NOT NULL DEFAULT 0.00,
                total_allocated DECIMAL(15,2) NOT NULL DEFAULT 0.00,
                total_spent DECIMAL(15,2) NOT NULL DEFAULT 0.00,
                currency VARCHAR(10) NOT NULL,
                device_id VARCHAR(255),
                last_updated TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_allocation_id (allocation_id),
                INDEX idx_device_id (device_id),
                FOREIGN KEY (allocation_id) REFERENCES allocations(id) ON DELETE CASCADE
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
        ");
    }
    
    /**
     * Get all expenses, optionally excluding specific device
     */
    public function getAllExpenses($excludeDeviceId = null) {
        $sql = "SELECT * FROM expenses WHERE deleted = FALSE";
        $params = [];
        
        if ($excludeDeviceId) {
            $sql .= " AND device_id != ?";
            $params[] = $excludeDeviceId;
        }
        
        $sql .= " ORDER BY date DESC";
        
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        
        $expenses = [];
        while ($row = $stmt->fetch()) {
            $expenses[] = $this->formatExpense($row);
        }
        
        return $expenses;
    }
    
    /**
     * Insert or update expense
     */
    public function upsertExpense($expense, $deviceId) {
        $sql = "
            INSERT INTO expenses (
                id, money, currency, type_name, type_value, description,
                date, payment_method, deleted, device_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                money = VALUES(money),
                currency = VALUES(currency),
                type_name = VALUES(type_name),
                type_value = VALUES(type_value),
                description = VALUES(description),
                date = VALUES(date),
                payment_method = VALUES(payment_method),
                deleted = VALUES(deleted),
                device_id = VALUES(device_id),
                updated_at = CURRENT_TIMESTAMP
        ";
        
        $stmt = $this->pdo->prepare($sql);
        return $stmt->execute([
            $expense['id'],
            $expense['money'],
            $expense['currency'],
            $expense['type']['name'],
            $expense['type']['value'],
            $expense['description'] ?? null,
            $expense['date'],
            $expense['paymentMethod'] ?? null,
            $expense['deleted'] ? 1 : 0,
            $deviceId
        ]);
    }
    
    /**
     * Get all income, optionally excluding specific device
     */
    public function getAllIncome($excludeDeviceId = null) {
        $sql = "SELECT * FROM income WHERE deleted = FALSE";
        $params = [];
        
        if ($excludeDeviceId) {
            $sql .= " AND device_id != ?";
            $params[] = $excludeDeviceId;
        }
        
        $sql .= " ORDER BY date DESC";
        
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute($params);
        
        $income = [];
        while ($row = $stmt->fetch()) {
            $income[] = $this->formatIncome($row);
        }
        
        return $income;
    }
    
    /**
     * Insert or update income
     */
    public function upsertIncome($income, $deviceId) {
        // Handle both 'description' and 'information' fields from the app
        $description = $income['description'] ?? $income['information'] ?? null;
        
        $sql = "
            INSERT INTO income (
                id, amount, currency, source, description, date, deleted, device_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                amount = VALUES(amount),
                currency = VALUES(currency),
                source = VALUES(source),
                description = VALUES(description),
                date = VALUES(date),
                deleted = VALUES(deleted),
                device_id = VALUES(device_id),
                updated_at = CURRENT_TIMESTAMP
        ";
        
        $stmt = $this->pdo->prepare($sql);
        return $stmt->execute([
            $income['id'],
            $income['amount'],
            $income['currency'],
            $income['source'],
            $description,  // Use the mapped description field
            $income['date'],
            $income['deleted'] ? 1 : 0,
            $deviceId
        ]);
    }
    
    /**
     * Get all categories
     */
    public function getAllCategories() {
        $stmt = $this->pdo->query("SELECT * FROM categories ORDER BY name");
        return $stmt->fetchAll();
    }
    
    /**
     * Insert or update category
     */
    public function upsertCategory($category) {
        $sql = "
            INSERT INTO categories (name, value, icon, color)
            VALUES (?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                icon = VALUES(icon),
                color = VALUES(color)
        ";
        
        $stmt = $this->pdo->prepare($sql);
        return $stmt->execute([
            $category['name'],
            $category['value'],
            $category['icon'] ?? null,
            $category['color'] ?? null
        ]);
    }
    
    /**
     * Log sync activity
     */
    public function logSync($deviceId, $action, $dataType, $recordCount) {
        $sql = "
            INSERT INTO sync_log (device_id, action, data_type, record_count)
            VALUES (?, ?, ?, ?)
        ";
        
        $stmt = $this->pdo->prepare($sql);
        return $stmt->execute([$deviceId, $action, $dataType, $recordCount]);
    }
    
    /**
     * Get database statistics
     */
    public function getStats() {
        $sql = "
            SELECT 
                (SELECT COUNT(*) FROM expenses WHERE deleted = FALSE) as expense_count,
                (SELECT COUNT(*) FROM income WHERE deleted = FALSE) as income_count,
                (SELECT COUNT(*) FROM categories) as category_count,
                (SELECT COUNT(DISTINCT device_id) FROM sync_log) as device_count,
                (SELECT COUNT(*) FROM sync_log WHERE timestamp >= DATE_SUB(NOW(), INTERVAL 24 HOUR)) as syncs_last_24h
        ";
        
        $stmt = $this->pdo->query($sql);
        return $stmt->fetch();
    }
    
    /**
     * Get recent sync activities
     */
    public function getRecentSyncs($limit = 10) {
        $sql = "
            SELECT device_id, action, data_type, record_count, timestamp
            FROM sync_log
            ORDER BY timestamp DESC
            LIMIT ?
        ";
        
        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([$limit]);
        return $stmt->fetchAll();
    }
    
    /**
     * Format expense data for API response
     */
    private function formatExpense($row) {
        return [
            'id' => $row['id'],
            'money' => (float) $row['money'],
            'currency' => $row['currency'],
            'type' => [
                'name' => $row['type_name'],
                'value' => $row['type_value']
            ],
            'description' => $row['description'],
            'date' => $row['date'],
            'paymentMethod' => $row['payment_method'],
            'deleted' => (bool) $row['deleted']
        ];
    }
    
    /**
     * Format income data for API response
     */
    private function formatIncome($row) {
        return [
            'id' => $row['id'],
            'amount' => (float) $row['amount'],
            'currency' => $row['currency'],
            'source' => $row['source'],
            'information' => $row['description'],  // Map description to information for app compatibility
            'date' => $row['date'],
            'deleted' => (bool) $row['deleted']
        ];
    }

    // ----------------- ALLOCATIONS -----------------

    public function getAllocations($deviceId) {
        $stmt = $this->pdo->prepare("SELECT * FROM allocations WHERE device_id = ? AND is_active = TRUE ORDER BY priority, name");
        $stmt->execute([$deviceId]);
        return $stmt->fetchAll();
    }

    public function upsertAllocation($data, $deviceId) {
        $isNew = !isset($data['id']) || empty($data['id']);
        $id = $isNew ? uniqid() : $data['id'];

        $sql = "
            INSERT INTO allocations (id, name, description, source_type, source_value, target_name, target_description, percentage, currency, is_active, auto_allocate, priority, device_id)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ON DUPLICATE KEY UPDATE
                name = VALUES(name),
                description = VALUES(description),
                source_type = VALUES(source_type),
                source_value = VALUES(source_value),
                target_name = VALUES(target_name),
                target_description = VALUES(target_description),
                percentage = VALUES(percentage),
                currency = VALUES(currency),
                is_active = VALUES(is_active),
                auto_allocate = VALUES(auto_allocate),
                priority = VALUES(priority),
                device_id = VALUES(device_id),
                updated_at = CURRENT_TIMESTAMP
        ";

        $stmt = $this->pdo->prepare($sql);
        $stmt->execute([
            $id,
            $data['name'],
            $data['description'] ?? null,
            $data['source_type'],
            $data['source_value'],
            $data['target_name'],
            $data['target_description'] ?? null,
            $data['percentage'],
            $data['currency'] ?? 'USD',
            $data['is_active'] ?? true,
            $data['auto_allocate'] ?? false,
            $data['priority'] ?? 0,
            $deviceId
        ]);
        return $id;
    }

    public function deleteAllocation($id, $deviceId) {
        $stmt = $this->pdo->prepare("UPDATE allocations SET is_active = FALSE WHERE id = ? AND device_id = ?");
        return $stmt->execute([$id, $deviceId]);
    }
}

?>
