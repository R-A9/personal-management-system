import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  MonthlyExpense, 
  Income, 
  ExpenseCategory, 
  Bill, 
  BillItem, 
  PaymentGoal, 
  OwedMoney, 
  RecurringPayment,
  ALL_EXPENSE_CATEGORIES,
  DEFAULT_INCOME_SOURCES,
  DEFAULT_PAYMENT_METHODS 
} from '../types/expense';

// Database version for migration handling
const DATABASE_VERSION = '1.0.0';

// Storage keys for different data tables
export const DB_TABLES = {
  EXPENSES: 'db_expenses',
  INCOME: 'db_income',
  CATEGORIES: 'db_categories',
  BILLS: 'db_bills',
  BILL_ITEMS: 'db_bill_items',
  PAYMENT_GOALS: 'db_payment_goals',
  OWED_MONEY: 'db_owed_money',
  RECURRING_PAYMENTS: 'db_recurring_payments',
  METADATA: 'db_metadata',
  SYNC_STATUS: 'db_sync_status',
  BACKUP: 'db_backup'
} as const;

// Database metadata interface
interface DatabaseMetadata {
  version: string;
  createdAt: Date;
  lastUpdated: Date;
  totalRecords: number;
  lastBackup?: Date;
}

// Sync status tracking
interface SyncStatus {
  lastSync: Date;
  pendingChanges: number;
  isOnline: boolean;
}

// Generic database record with audit fields
interface BaseRecord {
  id: string;
  createdAt: Date;
  updatedAt: Date;
  deleted: boolean;
  syncStatus: 'synced' | 'pending' | 'conflict';
}

// Extended interfaces with database fields
export interface DatabaseExpense extends Omit<MonthlyExpense, 'id'>, BaseRecord {}
export interface DatabaseIncome extends Omit<Income, 'id'>, BaseRecord {}
export interface DatabaseCategory extends Omit<ExpenseCategory, 'id'>, BaseRecord {}

/**
 * Local Database Service
 * Provides database-like operations with local storage
 */
export class LocalDatabase {
  private static instance: LocalDatabase;
  private isInitialized = false;

  // Singleton pattern
  static getInstance(): LocalDatabase {
    if (!LocalDatabase.instance) {
      LocalDatabase.instance = new LocalDatabase();
    }
    return LocalDatabase.instance;
  }

  /**
   * Initialize the local database
   */
  async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      console.log('🗄️ Initializing Local Database...');
      
      // Check if database exists
      const metadata = await this.getMetadata();
      
      if (!metadata) {
        // First time setup
        await this.createDatabase();
      } else {
        // Check for version compatibility
        await this.migrateIfNeeded(metadata);
      }

      this.isInitialized = true;
      console.log('✅ Local Database initialized successfully');
    } catch (error) {
      console.error('❌ Failed to initialize database:', error);
      throw error;
    }
  }

  /**
   * Create fresh database with initial data
   */
  private async createDatabase(): Promise<void> {
    console.log('🆕 Creating new database...');

    const now = new Date();
    const metadata: DatabaseMetadata = {
      version: DATABASE_VERSION,
      createdAt: now,
      lastUpdated: now,
      totalRecords: 0
    };

    // Initialize all tables
    await Promise.all([
      this.initializeTable(DB_TABLES.EXPENSES, []),
      this.initializeTable(DB_TABLES.INCOME, []),
      this.initializeTable(DB_TABLES.CATEGORIES, this.createInitialCategories()),
      this.initializeTable(DB_TABLES.BILLS, []),
      this.initializeTable(DB_TABLES.BILL_ITEMS, []),
      this.initializeTable(DB_TABLES.PAYMENT_GOALS, []),
      this.initializeTable(DB_TABLES.OWED_MONEY, []),
      this.initializeTable(DB_TABLES.RECURRING_PAYMENTS, []),
      this.setMetadata(metadata),
      this.setSyncStatus({
        lastSync: now,
        pendingChanges: 0,
        isOnline: false
      })
    ]);

    console.log('✅ Database created with initial data');
  }

  /**
   * Create initial categories with database fields
   */
  private createInitialCategories(): DatabaseCategory[] {
    const now = new Date();
    return ALL_EXPENSE_CATEGORIES.map(category => ({
      ...category,
      createdAt: now,
      updatedAt: now,
      syncStatus: 'synced' as const
    }));
  }

  /**
   * Initialize a table with data
   */
  private async initializeTable(tableName: string, data: any[]): Promise<void> {
    await AsyncStorage.setItem(tableName, JSON.stringify(data));
  }

  /**
   * Get database metadata
   */
  async getMetadata(): Promise<DatabaseMetadata | null> {
    try {
      const data = await AsyncStorage.getItem(DB_TABLES.METADATA);
      if (data) {
        const metadata = JSON.parse(data);
        return {
          ...metadata,
          createdAt: new Date(metadata.createdAt),
          lastUpdated: new Date(metadata.lastUpdated),
          lastBackup: metadata.lastBackup ? new Date(metadata.lastBackup) : undefined
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting metadata:', error);
      return null;
    }
  }

  /**
   * Set database metadata
   */
  private async setMetadata(metadata: DatabaseMetadata): Promise<void> {
    await AsyncStorage.setItem(DB_TABLES.METADATA, JSON.stringify(metadata));
  }

  /**
   * Get sync status
   */
  async getSyncStatus(): Promise<SyncStatus | null> {
    try {
      const data = await AsyncStorage.getItem(DB_TABLES.SYNC_STATUS);
      if (data) {
        const status = JSON.parse(data);
        return {
          ...status,
          lastSync: new Date(status.lastSync)
        };
      }
      return null;
    } catch (error) {
      console.error('Error getting sync status:', error);
      return null;
    }
  }

  /**
   * Set sync status
   */
  private async setSyncStatus(status: SyncStatus): Promise<void> {
    await AsyncStorage.setItem(DB_TABLES.SYNC_STATUS, JSON.stringify(status));
  }

  /**
   * Generic method to get all records from a table
   */
  async getTable<T>(tableName: string): Promise<T[]> {
    try {
      const data = await AsyncStorage.getItem(tableName);
      if (data) {
        const records = JSON.parse(data);
        // Convert date strings back to Date objects
        return records.map((record: any) => ({
          ...record,
          date: record.date ? new Date(record.date) : undefined,
          createdAt: new Date(record.createdAt),
          updatedAt: new Date(record.updatedAt),
          deadline: record.deadline ? new Date(record.deadline) : undefined,
          startDate: record.startDate ? new Date(record.startDate) : undefined,
          endDate: record.endDate ? new Date(record.endDate) : undefined,
          collectionStartDate: record.collectionStartDate ? new Date(record.collectionStartDate) : undefined
        }));
      }
      return [];
    } catch (error) {
      console.error(`Error getting table ${tableName}:`, error);
      return [];
    }
  }

  /**
   * Generic method to save a table
   */
  async saveTable<T>(tableName: string, records: T[]): Promise<void> {
    try {
      await AsyncStorage.setItem(tableName, JSON.stringify(records));
      await this.updateMetadata();
    } catch (error) {
      console.error(`Error saving table ${tableName}:`, error);
      throw error;
    }
  }

  /**
   * Insert a new record
   */
  async insert<T extends BaseRecord>(tableName: string, record: Omit<T, keyof BaseRecord> & { id?: string }): Promise<T> {
    const records = await this.getTable<T>(tableName);
    
    const now = new Date();
    const newRecord: T = {
      ...record,
      id: record.id || this.generateId(),
      createdAt: now,
      updatedAt: now,
      deleted: false,
      syncStatus: 'pending'
    } as T;

    records.push(newRecord);
    await this.saveTable(tableName, records);
    
    return newRecord;
  }

  /**
   * Update an existing record
   */
  async update<T extends BaseRecord>(tableName: string, id: string, updates: Partial<Omit<T, keyof BaseRecord>>): Promise<T | null> {
    const records = await this.getTable<T>(tableName);
    const index = records.findIndex(record => record.id === id);
    
    if (index === -1) return null;

    const updatedRecord: T = {
      ...records[index],
      ...updates,
      updatedAt: new Date(),
      syncStatus: 'pending'
    } as T;

    records[index] = updatedRecord;
    await this.saveTable(tableName, records);
    
    return updatedRecord;
  }

  /**
   * Soft delete a record
   */
  async delete<T extends BaseRecord>(tableName: string, id: string): Promise<boolean> {
    const records = await this.getTable<T>(tableName);
    const index = records.findIndex(record => record.id === id);
    
    if (index === -1) return false;

    records[index] = {
      ...records[index],
      deleted: true,
      updatedAt: new Date(),
      syncStatus: 'pending'
    };

    await this.saveTable(tableName, records);
    return true;
  }

  /**
   * Find records by criteria
   */
  async find<T extends BaseRecord>(
    tableName: string, 
    criteria: (record: T) => boolean,
    includeDeleted = false
  ): Promise<T[]> {
    const records = await this.getTable<T>(tableName);
    return records.filter(record => {
      if (!includeDeleted && record.deleted) return false;
      return criteria(record);
    });
  }

  /**
   * Get a single record by ID
   */
  async findById<T extends BaseRecord>(tableName: string, id: string): Promise<T | null> {
    const records = await this.getTable<T>(tableName);
    return records.find(record => record.id === id && !record.deleted) || null;
  }

  /**
   * Get count of records
   */
  async count<T extends BaseRecord>(tableName: string, includeDeleted = false): Promise<number> {
    const records = await this.getTable<T>(tableName);
    return records.filter(record => includeDeleted || !record.deleted).length;
  }

  /**
   * Create a backup of all data
   */
  async createBackup(): Promise<string> {
    try {
      const backup = {
        metadata: await this.getMetadata(),
        syncStatus: await this.getSyncStatus(),
        expenses: await this.getTable(DB_TABLES.EXPENSES),
        income: await this.getTable(DB_TABLES.INCOME),
        categories: await this.getTable(DB_TABLES.CATEGORIES),
        bills: await this.getTable(DB_TABLES.BILLS),
        billItems: await this.getTable(DB_TABLES.BILL_ITEMS),
        paymentGoals: await this.getTable(DB_TABLES.PAYMENT_GOALS),
        owedMoney: await this.getTable(DB_TABLES.OWED_MONEY),
        recurringPayments: await this.getTable(DB_TABLES.RECURRING_PAYMENTS),
        backupDate: new Date()
      };

      const backupString = JSON.stringify(backup);
      await AsyncStorage.setItem(DB_TABLES.BACKUP, backupString);
      
      // Update metadata with backup date
      const metadata = await this.getMetadata();
      if (metadata) {
        metadata.lastBackup = new Date();
        await this.setMetadata(metadata);
      }

      console.log('✅ Database backup created successfully');
      return backupString;
    } catch (error) {
      console.error('❌ Failed to create backup:', error);
      throw error;
    }
  }

  /**
   * Restore from backup
   */
  async restoreFromBackup(backupData: string): Promise<void> {
    try {
      const backup = JSON.parse(backupData);
      
      // Restore all tables
      await Promise.all([
        this.saveTable(DB_TABLES.EXPENSES, backup.expenses || []),
        this.saveTable(DB_TABLES.INCOME, backup.income || []),
        this.saveTable(DB_TABLES.CATEGORIES, backup.categories || []),
        this.saveTable(DB_TABLES.BILLS, backup.bills || []),
        this.saveTable(DB_TABLES.BILL_ITEMS, backup.billItems || []),
        this.saveTable(DB_TABLES.PAYMENT_GOALS, backup.paymentGoals || []),
        this.saveTable(DB_TABLES.OWED_MONEY, backup.owedMoney || []),
        this.saveTable(DB_TABLES.RECURRING_PAYMENTS, backup.recurringPayments || [])
      ]);

      console.log('✅ Database restored from backup successfully');
    } catch (error) {
      console.error('❌ Failed to restore from backup:', error);
      throw error;
    }
  }

  /**
   * Clear all data (for reset)
   */
  async clearAllData(): Promise<void> {
    try {
      const keys = Object.values(DB_TABLES);
      await AsyncStorage.multiRemove(keys);
      this.isInitialized = false;
      console.log('✅ All database data cleared');
    } catch (error) {
      console.error('❌ Failed to clear data:', error);
      throw error;
    }
  }

  /**
   * Migration handling
   */
  private async migrateIfNeeded(metadata: DatabaseMetadata): Promise<void> {
    if (metadata.version !== DATABASE_VERSION) {
      console.log(`🔄 Migrating database from ${metadata.version} to ${DATABASE_VERSION}`);
      // Add migration logic here when needed
      metadata.version = DATABASE_VERSION;
      metadata.lastUpdated = new Date();
      await this.setMetadata(metadata);
    }
  }

  /**
   * Update metadata counters
   */
  private async updateMetadata(): Promise<void> {
    const metadata = await this.getMetadata();
    if (metadata) {
      metadata.lastUpdated = new Date();
      
      // Count total records across all tables
      const counts = await Promise.all([
        this.count(DB_TABLES.EXPENSES),
        this.count(DB_TABLES.INCOME),
        this.count(DB_TABLES.CATEGORIES),
        this.count(DB_TABLES.BILLS),
        this.count(DB_TABLES.PAYMENT_GOALS),
        this.count(DB_TABLES.OWED_MONEY),
        this.count(DB_TABLES.RECURRING_PAYMENTS)
      ]);
      
      metadata.totalRecords = counts.reduce((sum, count) => sum + count, 0);
      await this.setMetadata(metadata);
    }
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Get database statistics
   */
  async getStats(): Promise<{
    totalRecords: number;
    tableStats: { [key: string]: number };
    metadata: DatabaseMetadata | null;
    syncStatus: SyncStatus | null;
  }> {
    const tableStats = {
      expenses: await this.count(DB_TABLES.EXPENSES),
      income: await this.count(DB_TABLES.INCOME),
      categories: await this.count(DB_TABLES.CATEGORIES),
      bills: await this.count(DB_TABLES.BILLS),
      paymentGoals: await this.count(DB_TABLES.PAYMENT_GOALS),
      owedMoney: await this.count(DB_TABLES.OWED_MONEY),
      recurringPayments: await this.count(DB_TABLES.RECURRING_PAYMENTS)
    };

    const totalRecords = Object.values(tableStats).reduce((sum, count) => sum + count, 0);

    return {
      totalRecords,
      tableStats,
      metadata: await this.getMetadata(),
      syncStatus: await this.getSyncStatus()
    };
  }
}

// Export singleton instance
export const localDB = LocalDatabase.getInstance();
