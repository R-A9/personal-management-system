const sqlite3 = require('sqlite3').verbose();
const path = require('path');
const fs = require('fs');

class Database {
  constructor(dbPath) {
    // Ensure data directory exists
    const dataDir = path.dirname(dbPath);
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }

    this.db = new sqlite3.Database(dbPath, (err) => {
      if (err) {
        console.error('Error opening database:', err.message);
      } else {
        console.log('Connected to SQLite database');
        this.initializeTables();
      }
    });
  }

  initializeTables() {
    // Create expenses table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS expenses (
        id TEXT PRIMARY KEY,
        money REAL NOT NULL,
        currency TEXT NOT NULL,
        type_name TEXT NOT NULL,
        type_value TEXT NOT NULL,
        description TEXT,
        date DATETIME NOT NULL,
        payment_method TEXT,
        deleted BOOLEAN DEFAULT FALSE,
        device_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create income table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS income (
        id TEXT PRIMARY KEY,
        amount REAL NOT NULL,
        currency TEXT NOT NULL,
        source TEXT NOT NULL,
        description TEXT,
        date DATETIME NOT NULL,
        deleted BOOLEAN DEFAULT FALSE,
        device_id TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create categories table
    this.db.run(`
      CREATE TABLE IF NOT EXISTS categories (
        name TEXT NOT NULL,
        value TEXT PRIMARY KEY,
        icon TEXT,
        color TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create sync_log table for tracking sync activities
    this.db.run(`
      CREATE TABLE IF NOT EXISTS sync_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        device_id TEXT NOT NULL,
        action TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        data_type TEXT,
        record_count INTEGER
      )
    `);

    console.log('Database tables initialized');
  }

  // Expense operations
  async getAllExpenses(excludeDeviceId = null) {
    return new Promise((resolve, reject) => {
      let query = 'SELECT * FROM expenses WHERE deleted = FALSE';
      const params = [];
      
      if (excludeDeviceId) {
        query += ' AND device_id != ?';
        params.push(excludeDeviceId);
      }
      
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map(this.formatExpense));
      });
    });
  }

  async upsertExpense(expense, deviceId) {
    return new Promise((resolve, reject) => {
      const {
        id, money, currency, type, description, date, paymentMethod, deleted
      } = expense;

      this.db.run(`
        INSERT OR REPLACE INTO expenses (
          id, money, currency, type_name, type_value, description, 
          date, payment_method, deleted, device_id, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `, [
        id, money, currency, type.name, type.value, description,
        date, paymentMethod, deleted ? 1 : 0, deviceId
      ], function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  // Income operations
  async getAllIncome(excludeDeviceId = null) {
    return new Promise((resolve, reject) => {
      let query = 'SELECT * FROM income WHERE deleted = FALSE';
      const params = [];
      
      if (excludeDeviceId) {
        query += ' AND device_id != ?';
        params.push(excludeDeviceId);
      }
      
      this.db.all(query, params, (err, rows) => {
        if (err) reject(err);
        else resolve(rows.map(this.formatIncome));
      });
    });
  }

  async upsertIncome(income, deviceId) {
    return new Promise((resolve, reject) => {
      const {
        id, amount, currency, source, description, date, deleted
      } = income;

      this.db.run(`
        INSERT OR REPLACE INTO income (
          id, amount, currency, source, description, 
          date, deleted, device_id, updated_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)
      `, [
        id, amount, currency, source, description,
        date, deleted ? 1 : 0, deviceId
      ], function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  // Category operations
  async getAllCategories() {
    return new Promise((resolve, reject) => {
      this.db.all('SELECT * FROM categories', (err, rows) => {
        if (err) reject(err);
        else resolve(rows);
      });
    });
  }

  async upsertCategory(category) {
    return new Promise((resolve, reject) => {
      const { name, value, icon, color } = category;

      this.db.run(`
        INSERT OR REPLACE INTO categories (name, value, icon, color)
        VALUES (?, ?, ?, ?)
      `, [name, value, icon, color], function(err) {
        if (err) reject(err);
        else resolve(this.changes);
      });
    });
  }

  // Sync logging
  async logSync(deviceId, action, dataType, recordCount) {
    return new Promise((resolve, reject) => {
      this.db.run(`
        INSERT INTO sync_log (device_id, action, data_type, record_count)
        VALUES (?, ?, ?, ?)
      `, [deviceId, action, dataType, recordCount], function(err) {
        if (err) reject(err);
        else resolve(this.lastID);
      });
    });
  }

  // Data formatters
  formatExpense(row) {
    return {
      id: row.id,
      money: row.money,
      currency: row.currency,
      type: {
        name: row.type_name,
        value: row.type_value
      },
      description: row.description,
      date: row.date,
      paymentMethod: row.payment_method,
      deleted: Boolean(row.deleted)
    };
  }

  formatIncome(row) {
    return {
      id: row.id,
      amount: row.amount,
      currency: row.currency,
      source: row.source,
      description: row.description,
      date: row.date,
      deleted: Boolean(row.deleted)
    };
  }

  // Get statistics
  async getStats() {
    return new Promise((resolve, reject) => {
      this.db.all(`
        SELECT 
          (SELECT COUNT(*) FROM expenses WHERE deleted = FALSE) as expense_count,
          (SELECT COUNT(*) FROM income WHERE deleted = FALSE) as income_count,
          (SELECT COUNT(*) FROM categories) as category_count,
          (SELECT COUNT(DISTINCT device_id) FROM sync_log) as device_count
      `, (err, rows) => {
        if (err) reject(err);
        else resolve(rows[0]);
      });
    });
  }

  close() {
    this.db.close((err) => {
      if (err) {
        console.error('Error closing database:', err.message);
      } else {
        console.log('Database connection closed');
      }
    });
  }
}

module.exports = Database;
