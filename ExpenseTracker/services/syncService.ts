import AsyncStorage from '@react-native-async-storage/async-storage';
import { 
  DatabaseExpenseService, 
  DatabaseIncomeService, 
  DatabaseCategoryService 
} from './databaseServices';
import { DatabaseManagementService } from './expenseService';

// Sync configuration interface
export interface SyncConfig {
  serverUrl: string;
  apiKey?: string;
  syncInterval: number; // in minutes
  enabled: boolean;
  lastSync?: Date;
  autoSync: boolean;
  conflictResolution: 'local' | 'remote' | 'newest';
}

// Sync status interface
export interface SyncStatus {
  isRunning: boolean;
  lastSync?: Date;
  lastError?: string;
  totalRecords: number;
  syncedRecords: number;
  failedRecords: number;
}

// Data payload for sync
interface SyncPayload {
  expenses: any[];
  income: any[];
  categories: any[];
  timestamp: string;
  deviceId: string;
  version: string;
}

// Storage keys for sync
const SYNC_STORAGE_KEYS = {
  CONFIG: 'sync_config',
  STATUS: 'sync_status',
  DEVICE_ID: 'device_id',
  PENDING_CHANGES: 'pending_changes',
  LAST_SYNC_HASH: 'last_sync_hash',
};

export class SyncService {
  private static syncInterval: any = null;
  private static isInitialized = false;

  // Initialize sync service
  static async initialize(): Promise<void> {
    if (this.isInitialized) return;

    try {
      // Generate device ID if not exists
      await this.ensureDeviceId();
      
      // Start auto-sync if enabled
      const config = await this.getConfig();
      if (config.enabled && config.autoSync) {
        await this.startAutoSync();
      }

      this.isInitialized = true;
      console.log('SyncService initialized');
    } catch (error) {
      console.error('Error initializing SyncService:', error);
    }
  }

  // Get sync configuration
  static async getConfig(): Promise<SyncConfig> {
    try {
      const configData = await AsyncStorage.getItem(SYNC_STORAGE_KEYS.CONFIG);
      if (configData) {
        const config = JSON.parse(configData);
        return {
          ...config,
          lastSync: config.lastSync ? new Date(config.lastSync) : undefined,
        };
      }
      
      // Default configuration
      return {
        serverUrl: '',
        syncInterval: 30, // 30 minutes
        enabled: false,
        autoSync: false,
        conflictResolution: 'newest',
      };
    } catch (error) {
      console.error('Error getting sync config:', error);
      throw error;
    }
  }

  // Update sync configuration
  static async updateConfig(config: Partial<SyncConfig>): Promise<void> {
    try {
      const currentConfig = await this.getConfig();
      const newConfig = { ...currentConfig, ...config };
      
      await AsyncStorage.setItem(
        SYNC_STORAGE_KEYS.CONFIG,
        JSON.stringify(newConfig)
      );

      // Restart auto-sync if settings changed
      if (config.enabled !== undefined || config.autoSync !== undefined || config.syncInterval !== undefined) {
        await this.stopAutoSync();
        if (newConfig.enabled && newConfig.autoSync) {
          await this.startAutoSync();
        }
      }

      console.log('Sync config updated:', newConfig);
    } catch (error) {
      console.error('Error updating sync config:', error);
      throw error;
    }
  }

  // Get sync status
  static async getStatus(): Promise<SyncStatus> {
    try {
      const statusData = await AsyncStorage.getItem(SYNC_STORAGE_KEYS.STATUS);
      if (statusData) {
        const status = JSON.parse(statusData);
        return {
          ...status,
          lastSync: status.lastSync ? new Date(status.lastSync) : undefined,
        };
      }
      
      return {
        isRunning: false,
        totalRecords: 0,
        syncedRecords: 0,
        failedRecords: 0,
      };
    } catch (error) {
      console.error('Error getting sync status:', error);
      return {
        isRunning: false,
        totalRecords: 0,
        syncedRecords: 0,
        failedRecords: 0,
      };
    }
  }

  // Update sync status
  private static async updateStatus(status: Partial<SyncStatus>): Promise<void> {
    try {
      const currentStatus = await this.getStatus();
      const newStatus = { ...currentStatus, ...status };
      
      await AsyncStorage.setItem(
        SYNC_STORAGE_KEYS.STATUS,
        JSON.stringify(newStatus)
      );
    } catch (error) {
      console.error('Error updating sync status:', error);
    }
  }

  // Ensure device ID exists
  private static async ensureDeviceId(): Promise<string> {
    try {
      let deviceId = await AsyncStorage.getItem(SYNC_STORAGE_KEYS.DEVICE_ID);
      if (!deviceId) {
        deviceId = this.generateDeviceId();
        await AsyncStorage.setItem(SYNC_STORAGE_KEYS.DEVICE_ID, deviceId);
      }
      return deviceId;
    } catch (error) {
      console.error('Error ensuring device ID:', error);
      throw error;
    }
  }

  // Generate unique device ID
  private static generateDeviceId(): string {
    return `device_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  // Start automatic sync
  static async startAutoSync(): Promise<void> {
    const config = await this.getConfig();
    if (!config.enabled || !config.autoSync) return;

    // Stop existing interval
    await this.stopAutoSync();

    // Start new interval
    this.syncInterval = setInterval(async () => {
      try {
        await this.performSync();
      } catch (error) {
        console.error('Auto-sync error:', error);
      }
    }, config.syncInterval * 60 * 1000); // Convert minutes to milliseconds

    console.log(`Auto-sync started with interval: ${config.syncInterval} minutes`);
  }

  // Stop automatic sync
  static async stopAutoSync(): Promise<void> {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
      console.log('Auto-sync stopped');
    }
  }

  // Perform manual sync
  static async performSync(force: boolean = false): Promise<boolean> {
    try {
      const config = await this.getConfig();
      
      if (!config.enabled) {
        throw new Error('Sync is disabled');
      }

      if (!config.serverUrl) {
        throw new Error('Server URL not configured');
      }

      await this.updateStatus({ isRunning: true, lastError: undefined });

      // Get local data
      const localData = await this.getLocalData();
      
      // Check if sync is needed (unless forced)
      if (!force && !await this.isSyncNeeded(localData)) {
        console.log('No sync needed, data unchanged');
        await this.updateStatus({ isRunning: false });
        return true;
      }

      // Upload local changes
      const uploadSuccess = await this.uploadToServer(localData, config);
      
      if (uploadSuccess) {
        // Download server changes
        const downloadSuccess = await this.downloadFromServer(config);
        
        if (downloadSuccess) {
          // Update sync timestamp and hash
          await this.updateSyncMetadata(localData);
          await this.updateStatus({
            isRunning: false,
            lastSync: new Date(),
            totalRecords: localData.expenses.length + localData.income.length,
            syncedRecords: localData.expenses.length + localData.income.length,
            failedRecords: 0,
          });
          
          console.log('Sync completed successfully');
          return true;
        }
      }

      throw new Error('Sync failed');

    } catch (error) {
      console.error('Sync error:', error);
      await this.updateStatus({
        isRunning: false,
        lastError: error instanceof Error ? error.message : 'Unknown error',
      });
      return false;
    }
  }

  // Get local data for sync
  private static async getLocalData(): Promise<SyncPayload> {
    try {
      const [expenses, income, categories] = await Promise.all([
        DatabaseExpenseService.getAll(),
        DatabaseIncomeService.getAll(),
        DatabaseCategoryService.getAll(),
      ]);

      const deviceId = await this.ensureDeviceId();

      return {
        expenses: expenses.map((exp: any) => ({
          ...exp,
          date: exp.date.toISOString(),
        })),
        income: income.map((inc: any) => ({
          ...inc,
          date: inc.date.toISOString(),
        })),
        categories,
        timestamp: new Date().toISOString(),
        deviceId,
        version: '1.0.0',
      };
    } catch (error) {
      console.error('Error getting local data:', error);
      throw error;
    }
  }

  // Check if sync is needed
  private static async isSyncNeeded(localData: SyncPayload): Promise<boolean> {
    try {
      const lastHash = await AsyncStorage.getItem(SYNC_STORAGE_KEYS.LAST_SYNC_HASH);
      const currentHash = this.generateDataHash(localData);
      
      return lastHash !== currentHash;
    } catch (error) {
      console.error('Error checking sync need:', error);
      return true; // Default to sync needed
    }
  }

  // Generate hash for data comparison
  private static generateDataHash(data: SyncPayload): string {
    const dataString = JSON.stringify({
      expenses: data.expenses.length,
      income: data.income.length,
      categories: data.categories.length,
      lastModified: Math.max(
        ...data.expenses.map(e => new Date(e.date).getTime()),
        ...data.income.map(i => new Date(i.date).getTime()),
        0
      ),
    });
    
    // Simple hash function
    let hash = 0;
    for (let i = 0; i < dataString.length; i++) {
      const char = dataString.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32-bit integer
    }
    
    return hash.toString();
  }

  // Upload data to server
  private static async uploadToServer(data: SyncPayload, config: SyncConfig): Promise<boolean> {
    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };

      if (config.apiKey) {
        headers['Authorization'] = `Bearer ${config.apiKey}`;
      }

      const response = await fetch(`${config.serverUrl}/upload`, {
        method: 'POST',
        headers,
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        throw new Error(`Upload failed: ${response.status} ${response.statusText}`);
      }

      const result = await response.json();
      console.log('Upload successful:', result);
      return true;

    } catch (error) {
      console.error('Upload error:', error);
      throw error;
    }
  }

  // Download data from server
  private static async downloadFromServer(config: SyncConfig): Promise<boolean> {
    try {
      const deviceId = await this.ensureDeviceId();
      const headers: Record<string, string> = {};

      if (config.apiKey) {
        headers['Authorization'] = `Bearer ${config.apiKey}`;
      }

      // Check if this is a new device (no local data)
      const localData = await this.getLocalData();
      const hasLocalData = localData.expenses.length > 0 || 
                          localData.income.length > 0 || 
                          localData.categories.length > 0;
      const isNewDevice = !hasLocalData;

      const response = await fetch(
        `${config.serverUrl}/download?deviceId=${deviceId}&isNewDevice=${isNewDevice}`,
        { headers }
      );

      if (!response.ok) {
        throw new Error(`Download failed: ${response.status} ${response.statusText}`);
      }

      const serverData: SyncPayload = await response.json();
      
      // Apply server data based on conflict resolution strategy
      await this.applyServerData(serverData, config.conflictResolution);
      
      console.log('Download successful');
      return true;

    } catch (error) {
      console.error('Download error:', error);
      throw error;
    }
  }

  // Apply server data with conflict resolution
  private static async applyServerData(
    serverData: SyncPayload,
    resolution: 'local' | 'remote' | 'newest'
  ): Promise<void> {
    try {
      if (resolution === 'local') {
        // Keep local data, ignore server changes
        return;
      }

      if (resolution === 'remote') {
        // Replace all local data with server data
        await this.replaceLocalData(serverData);
        return;
      }

      if (resolution === 'newest') {
        // Merge based on timestamps
        await this.mergeNewestData(serverData);
        return;
      }

    } catch (error) {
      console.error('Error applying server data:', error);
      throw error;
    }
  }

  // Replace local data with server data
  private static async replaceLocalData(serverData: SyncPayload): Promise<void> {
    try {
      // Clear existing data
      await DatabaseManagementService.clearAllData();

      // Insert server data
      for (const expense of serverData.expenses) {
        await DatabaseExpenseService.create({
          ...expense,
          date: new Date(expense.date),
        });
      }

      for (const income of serverData.income) {
        await DatabaseIncomeService.create({
          ...income,
          date: new Date(income.date),
        });
      }

      console.log('Local data replaced with server data');
    } catch (error) {
      console.error('Error replacing local data:', error);
      throw error;
    }
  }

  // Merge newest data (improved implementation)
  private static async mergeNewestData(serverData: SyncPayload): Promise<void> {
    try {
      console.log('Merging server data with local data...');
      
      // Get current local data
      const localExpenses = await DatabaseExpenseService.getAll();
      const localIncome = await DatabaseIncomeService.getAll();
      const localCategories = await DatabaseCategoryService.getAll();
      
      // Create maps for quick lookup
      const localExpenseIds = new Set(localExpenses.map(e => e.id));
      const localIncomeIds = new Set(localIncome.map(i => i.id));
      const localCategoryIds = new Set(localCategories.map(c => c.id));
      
      // Add new expenses from server
      let addedExpenses = 0;
      for (const expense of serverData.expenses) {
        if (!localExpenseIds.has(expense.id)) {
          await DatabaseExpenseService.create({
            ...expense,
            date: new Date(expense.date),
          });
          addedExpenses++;
        }
      }
      
      // Add new income from server
      let addedIncome = 0;
      for (const income of serverData.income) {
        if (!localIncomeIds.has(income.id)) {
          await DatabaseIncomeService.create({
            ...income,
            date: new Date(income.date),
          });
          addedIncome++;
        }
      }
      
      // Note: Categories are managed globally and don't need individual creation
      console.log(`Server categories available: ${serverData.categories.length}`);
      
      console.log(`Data merged: +${addedExpenses} expenses, +${addedIncome} income`);
    } catch (error) {
      console.error('Error merging newest data:', error);
      throw error;
    }
  }

  // Update sync metadata
  private static async updateSyncMetadata(data: SyncPayload): Promise<void> {
    try {
      const hash = this.generateDataHash(data);
      await AsyncStorage.setItem(SYNC_STORAGE_KEYS.LAST_SYNC_HASH, hash);
      
      const config = await this.getConfig();
      config.lastSync = new Date();
      await this.updateConfig(config);
      
    } catch (error) {
      console.error('Error updating sync metadata:', error);
    }
  }

  // Test server connection
  static async testConnection(serverUrl: string, apiKey?: string): Promise<boolean> {
    try {
      const headers: Record<string, string> = {};
      if (apiKey) {
        headers['Authorization'] = `Bearer ${apiKey}`;
      }

      const response = await fetch(`${serverUrl}/test`, {
        method: 'GET',
        headers,
      });

      return response.ok;
    } catch (error) {
      console.error('Connection test failed:', error);
      return false;
    }
  }

  // Get sync logs (recent activity)
  static async getSyncLogs(): Promise<any[]> {
    try {
      // This could be expanded to maintain a log of sync activities
      const status = await this.getStatus();
      return [
        {
          timestamp: status.lastSync || new Date(),
          type: 'sync',
          status: status.lastError ? 'error' : 'success',
          message: status.lastError || 'Sync completed successfully',
          records: status.syncedRecords,
        },
      ];
    } catch (error) {
      console.error('Error getting sync logs:', error);
      return [];
    }
  }

  // Force full sync (clear metadata)
  static async forceFullSync(): Promise<boolean> {
    try {
      // Clear sync metadata to force full sync
      await AsyncStorage.removeItem(SYNC_STORAGE_KEYS.LAST_SYNC_HASH);
      
      return await this.performSync(true);
    } catch (error) {
      console.error('Error performing force sync:', error);
      return false;
    }
  }

  // Reset sync service
  static async reset(): Promise<void> {
    try {
      await this.stopAutoSync();
      
      // Clear all sync-related storage
      await Promise.all([
        AsyncStorage.removeItem(SYNC_STORAGE_KEYS.CONFIG),
        AsyncStorage.removeItem(SYNC_STORAGE_KEYS.STATUS),
        AsyncStorage.removeItem(SYNC_STORAGE_KEYS.PENDING_CHANGES),
        AsyncStorage.removeItem(SYNC_STORAGE_KEYS.LAST_SYNC_HASH),
      ]);
      
      console.log('Sync service reset');
    } catch (error) {
      console.error('Error resetting sync service:', error);
      throw error;
    }
  }
}

export const getApiUrl = async (): Promise<string> => {
    const config = await SyncService.getConfig();
    if (!config.serverUrl) {
        throw new Error('Server URL not configured');
    }
    return config.serverUrl;
};

export const getApiKey = async (): Promise<string | undefined> => {
    const config = await SyncService.getConfig();
    return config.apiKey;
};
