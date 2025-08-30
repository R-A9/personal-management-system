import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  MonthlyExpense,
  Income,
  Bill,
  BillItem,
  PaymentGoal,
  OwedMoney,
  RecurringPayment,
  ExpenseCategory,
  ExpenseSummary,
  VAT_RATE,
  calculateVATFromTotal,
  calculatePhilippineTaxation,
  calculateTotalTaxBurden,
  PHILIPPINE_DIGITAL_GOODS_CATEGORIES,
  ALL_EXPENSE_CATEGORIES,
} from '@/types/expense';

// Import sync service for automatic sync triggers
import { SyncService } from './syncService';

// Import new database services
import { 
  DatabaseExpenseService, 
  DatabaseIncomeService, 
  DatabaseCategoryService 
} from './databaseServices';
import { localDB } from './localDatabase';

// Storage keys
const STORAGE_KEYS = {
  MONTHLY_EXPENSES: 'monthly_expenses',
  INCOME: 'income',
  BILLS: 'bills',
  BILL_ITEMS: 'bill_items',
  PAYMENT_GOALS: 'payment_goals',
  OWED_MONEY: 'owed_money',
  RECURRING_PAYMENTS: 'recurring_payments',
  EXPENSE_CATEGORIES: 'expense_categories',
};

// Helper function to generate UUID
const generateId = (): string => {
  return Math.random().toString(36).substring(2) + Date.now().toString(36);
};

//////////////////////////////////////////////////////////////////////////////
// MODERN DATABASE-BACKED SERVICES
// These services use the local database for improved performance and features
//////////////////////////////////////////////////////////////////////////////

/**
 * Modern Monthly Expenses Service with Database Backend
 * Provides caching, offline support, and enhanced analytics
 */
export class MonthlyExpensesService {
  private static syncTimeout: any = null;
  
  private static triggerSync(): void {
    // Debounce sync triggers to avoid too many sync requests
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }
    
    this.syncTimeout = setTimeout(async () => {
      try {
        const config = await SyncService.getConfig();
        if (config.enabled && config.autoSync) {
          // Trigger sync in background without waiting
          SyncService.performSync().catch(console.error);
        }
      } catch (error) {
        console.error('Error triggering sync:', error);
      }
    }, 5000); // 5 second delay
  }

  static async getAll(): Promise<MonthlyExpense[]> {
    return DatabaseExpenseService.getAll();
  }

  static async create(expense: Omit<MonthlyExpense, 'id'>): Promise<MonthlyExpense> {
    const result = await DatabaseExpenseService.create(expense);
    this.triggerSync(); // Trigger sync after create
    return result;
  }

  static async update(id: string, expense: Omit<MonthlyExpense, 'id'>): Promise<MonthlyExpense | null> {
    const result = await DatabaseExpenseService.update(id, expense);
    this.triggerSync(); // Trigger sync after update
    return result;
  }

  static async delete(id: string): Promise<boolean> {
    const result = await DatabaseExpenseService.delete(id);
    this.triggerSync(); // Trigger sync after delete
    return result;
  }

  static async getByYear(year: number): Promise<MonthlyExpense[]> {
    return DatabaseExpenseService.getByYear(year);
  }

  static async getByMonth(year: number, month: number): Promise<MonthlyExpense[]> {
    return DatabaseExpenseService.getByMonth(year, month);
  }

  static async getByCategory(categoryValue: string): Promise<MonthlyExpense[]> {
    return DatabaseExpenseService.getByCategory(categoryValue);
  }

  static async getByPaymentMethod(paymentMethod: string): Promise<MonthlyExpense[]> {
    return DatabaseExpenseService.getByPaymentMethod(paymentMethod);
  }

  static async getById(id: string): Promise<MonthlyExpense | null> {
    return DatabaseExpenseService.getById(id);
  }
}

/**
 * Modern Income Service with Database Backend
 */
export class IncomeService {
  private static syncTimeout: any = null;
  
  private static triggerSync(): void {
    // Debounce sync triggers to avoid too many sync requests
    if (this.syncTimeout) {
      clearTimeout(this.syncTimeout);
    }
    
    this.syncTimeout = setTimeout(async () => {
      try {
        const config = await SyncService.getConfig();
        if (config.enabled && config.autoSync) {
          SyncService.performSync().catch(console.error);
        }
      } catch (error) {
        console.error('Error triggering sync:', error);
      }
    }, 5000);
  }

  static async getAll(): Promise<Income[]> {
    return DatabaseIncomeService.getAll();
  }

  static async create(income: Omit<Income, 'id'>): Promise<Income> {
    const result = await DatabaseIncomeService.create(income);
    this.triggerSync(); // Trigger sync after create
    return result;
  }

  static async update(id: string, updates: Partial<Income>): Promise<Income | null> {
    const result = await DatabaseIncomeService.update(id, updates);
    this.triggerSync(); // Trigger sync after update
    return result;
  }

  static async delete(id: string): Promise<boolean> {
    const result = await DatabaseIncomeService.delete(id);
    this.triggerSync(); // Trigger sync after delete
    return result;
  }

  static async getByMonth(year: number, month: number): Promise<Income[]> {
    return DatabaseIncomeService.getByMonth(year, month);
  }
}

/**
 * Modern Expense Categories Service with Database Backend
 */
export class ExpenseCategoriesService {
  static async getAll(): Promise<ExpenseCategory[]> {
    return DatabaseCategoryService.getAll();
  }

  static async initialize(): Promise<void> {
    await localDB.initialize();
  }

  static async forceReset(): Promise<void> {
    return DatabaseCategoryService.forceReset();
  }
}

/**
 * Modern Analytics Service with Enhanced Database Queries
 */
export class AnalyticsService {
  static async getExpenseSummary(year?: number, month?: number): Promise<ExpenseSummary> {
    return DatabaseExpenseService.getAnalytics(year, month);
  }

  // Additional analytics methods
  static async getTopCategories(limit = 5): Promise<Array<{ category: string; amount: number; count: number }>> {
    const expenses = await DatabaseExpenseService.getAll();
    const categoryStats: { [key: string]: { amount: number; count: number } } = {};

    expenses.forEach(expense => {
      const category = expense.type.name;
      if (!categoryStats[category]) {
        categoryStats[category] = { amount: 0, count: 0 };
      }
      categoryStats[category].amount += expense.money;
      categoryStats[category].count += 1;
    });

    return Object.entries(categoryStats)
      .map(([category, stats]) => ({ category, ...stats }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, limit);
  }

  static async getMonthlyGrowth(): Promise<Array<{ month: string; growth: number }>> {
    const monthlyTrend = (await DatabaseExpenseService.getAnalytics()).monthlyTrend;
    const growth: Array<{ month: string; growth: number }> = [];

    for (let i = 1; i < monthlyTrend.length; i++) {
      const current = monthlyTrend[i].expenses;
      const previous = monthlyTrend[i - 1].expenses;
      const growthRate = previous > 0 ? ((current - previous) / previous) * 100 : 0;
      
      growth.push({
        month: monthlyTrend[i].month,
        growth: growthRate
      });
    }

    return growth;
  }

  static async getPhilippineTaxationSummary(): Promise<{
    totalDigitalExpenses: number;
    totalVAT: number;
    totalWithholdingTax: number;
    totalTaxBurden: number;
    taxByCategory: { [key: string]: { vat: number; withholding: number; total: number } };
  }> {
    const expenses = await DatabaseExpenseService.getAll();
    let totalDigitalExpenses = 0;
    let totalVAT = 0;
    let totalWithholdingTax = 0;
    const taxByCategory: { [key: string]: { vat: number; withholding: number; total: number } } = {};

    expenses.forEach(expense => {
      if (PHILIPPINE_DIGITAL_GOODS_CATEGORIES.includes(expense.type.value) && expense.currency === 'PHP') {
        totalDigitalExpenses += expense.money;
        const taxation = calculatePhilippineTaxation(expense.money, expense.type.value, expense.currency);
        
        totalVAT += taxation.vat;
        totalWithholdingTax += taxation.withholdingTax;

        const category = expense.type.name;
        if (!taxByCategory[category]) {
          taxByCategory[category] = { vat: 0, withholding: 0, total: 0 };
        }
        taxByCategory[category].vat += taxation.vat;
        taxByCategory[category].withholding += taxation.withholdingTax;
        taxByCategory[category].total += taxation.vat + taxation.withholdingTax;
      }
    });

    return {
      totalDigitalExpenses,
      totalVAT,
      totalWithholdingTax,
      totalTaxBurden: totalVAT + totalWithholdingTax,
      taxByCategory
    };
  }
}

/**
 * Database Management Service
 * Provides utilities for managing the local database
 */
export class DatabaseManagementService {
  static async getStats() {
    return localDB.getStats();
  }

  static async createBackup(): Promise<string> {
    return localDB.createBackup();
  }

  static async restoreFromBackup(backupData: string): Promise<void> {
    return localDB.restoreFromBackup(backupData);
  }

  static async clearAllData(): Promise<void> {
    return localDB.clearAllData();
  }

  static async reinitializeDatabase(): Promise<void> {
    await localDB.clearAllData();
    await localDB.initialize();
  }

  static async migrateFromLegacy(): Promise<void> {
    console.log('🔄 Migrating from legacy storage to database...');
    
    try {
      // Migrate expenses
      const legacyExpenses = await AsyncStorage.getItem(STORAGE_KEYS.MONTHLY_EXPENSES);
      if (legacyExpenses) {
        const expenses = JSON.parse(legacyExpenses);
        for (const expense of expenses) {
          if (!expense.deleted) {
            await DatabaseExpenseService.create({
              ...expense,
              date: new Date(expense.date)
            });
          }
        }
        console.log(`✅ Migrated ${expenses.length} expenses`);
      }

      // Migrate income
      const legacyIncome = await AsyncStorage.getItem(STORAGE_KEYS.INCOME);
      if (legacyIncome) {
        const incomes = JSON.parse(legacyIncome);
        for (const income of incomes) {
          if (!income.deleted) {
            await DatabaseIncomeService.create({
              ...income,
              date: new Date(income.date)
            });
          }
        }
        console.log(`✅ Migrated ${incomes.length} income records`);
      }

      console.log('✅ Migration completed successfully');
    } catch (error) {
      console.error('❌ Migration failed:', error);
      throw error;
    }
  }
}

//////////////////////////////////////////////////////////////////////////////
// LEGACY SERVICES (for Bills, Goals, etc. - to be migrated later)
//////////////////////////////////////////////////////////////////////////////

// Bills Service
export class BillsService {
  static async getAll(): Promise<Bill[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.BILLS);
      if (data) {
        const bills = JSON.parse(data);
        return bills.map((bill: any) => ({
          ...bill,
          startDate: new Date(bill.startDate),
          endDate: new Date(bill.endDate),
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting bills:', error);
      return [];
    }
  }

  static async create(bill: Omit<Bill, 'id'>): Promise<Bill> {
    try {
      const bills = await this.getAll();
      const newBill: Bill = {
        ...bill,
        id: generateId(),
      };
      bills.push(newBill);
      await AsyncStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
      return newBill;
    } catch (error) {
      console.error('Error creating bill:', error);
      throw error;
    }
  }

  static async update(id: string, updates: Partial<Bill>): Promise<Bill | null> {
    try {
      const bills = await this.getAll();
      const index = bills.findIndex(bill => bill.id === id);
      if (index === -1) return null;

      bills[index] = { ...bills[index], ...updates };
      await AsyncStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
      return bills[index];
    } catch (error) {
      console.error('Error updating bill:', error);
      throw error;
    }
  }

  static async delete(id: string): Promise<boolean> {
    try {
      const bills = await this.getAll();
      const index = bills.findIndex(bill => bill.id === id);
      if (index === -1) return false;

      bills[index].deleted = true;
      await AsyncStorage.setItem(STORAGE_KEYS.BILLS, JSON.stringify(bills));
      return true;
    } catch (error) {
      console.error('Error deleting bill:', error);
      throw error;
    }
  }
}

// Bill Items Service
export class BillItemsService {
  static async getAll(): Promise<BillItem[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.BILL_ITEMS);
      if (data) {
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error getting bill items:', error);
      return [];
    }
  }

  static async create(billItem: Omit<BillItem, 'id'>): Promise<BillItem> {
    try {
      const billItems = await this.getAll();
      const newBillItem: BillItem = {
        ...billItem,
        id: generateId(),
      };
      billItems.push(newBillItem);
      await AsyncStorage.setItem(STORAGE_KEYS.BILL_ITEMS, JSON.stringify(billItems));
      return newBillItem;
    } catch (error) {
      console.error('Error creating bill item:', error);
      throw error;
    }
  }

  static async update(id: string, updates: Partial<BillItem>): Promise<BillItem | null> {
    try {
      const billItems = await this.getAll();
      const index = billItems.findIndex(item => item.id === id);
      if (index === -1) return null;

      billItems[index] = { ...billItems[index], ...updates };
      await AsyncStorage.setItem(STORAGE_KEYS.BILL_ITEMS, JSON.stringify(billItems));
      return billItems[index];
    } catch (error) {
      console.error('Error updating bill item:', error);
      throw error;
    }
  }

  static async delete(id: string): Promise<boolean> {
    try {
      const billItems = await this.getAll();
      const index = billItems.findIndex(item => item.id === id);
      if (index === -1) return false;

      billItems[index].deleted = true;
      await AsyncStorage.setItem(STORAGE_KEYS.BILL_ITEMS, JSON.stringify(billItems));
      return true;
    } catch (error) {
      console.error('Error deleting bill item:', error);
      throw error;
    }
  }

  static async getByBillId(billId: string): Promise<BillItem[]> {
    try {
      const billItems = await this.getAll();
      return billItems.filter(item => item.billId === billId && !item.deleted);
    } catch (error) {
      console.error('Error getting bill items by bill ID:', error);
      return [];
    }
  }
}

// Payment Goals Service
export class PaymentGoalsService {
  static async getAll(): Promise<PaymentGoal[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENT_GOALS);
      if (data) {
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error getting payment goals:', error);
      return [];
    }
  }

  static async create(goal: Omit<PaymentGoal, 'id'>): Promise<PaymentGoal> {
    try {
      const goals = await this.getAll();
      const newGoal: PaymentGoal = {
        ...goal,
        id: generateId(),
      };
      goals.push(newGoal);
      await AsyncStorage.setItem(STORAGE_KEYS.PAYMENT_GOALS, JSON.stringify(goals));
      return newGoal;
    } catch (error) {
      console.error('Error creating payment goal:', error);
      throw error;
    }
  }

  static async update(id: string, updates: Partial<PaymentGoal>): Promise<PaymentGoal | null> {
    try {
      const goals = await this.getAll();
      const index = goals.findIndex(goal => goal.id === id);
      if (index === -1) return null;

      goals[index] = { ...goals[index], ...updates };
      await AsyncStorage.setItem(STORAGE_KEYS.PAYMENT_GOALS, JSON.stringify(goals));
      return goals[index];
    } catch (error) {
      console.error('Error updating payment goal:', error);
      throw error;
    }
  }

  static async delete(id: string): Promise<boolean> {
    try {
      const goals = await this.getAll();
      const index = goals.findIndex(goal => goal.id === id);
      if (index === -1) return false;

      goals[index].deleted = true;
      await AsyncStorage.setItem(STORAGE_KEYS.PAYMENT_GOALS, JSON.stringify(goals));
      return true;
    } catch (error) {
      console.error('Error deleting payment goal:', error);
      throw error;
    }
  }
}

// Owed Money Service
export class OwedMoneyService {
  static async getAll(): Promise<OwedMoney[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.OWED_MONEY);
      if (data) {
        return JSON.parse(data);
      }
      return [];
    } catch (error) {
      console.error('Error getting owed money:', error);
      return [];
    }
  }

  static async create(owedMoney: Omit<OwedMoney, 'id'>): Promise<OwedMoney> {
    try {
      const owedMoneyList = await this.getAll();
      const newOwedMoney: OwedMoney = {
        ...owedMoney,
        id: generateId(),
      };
      owedMoneyList.push(newOwedMoney);
      await AsyncStorage.setItem(STORAGE_KEYS.OWED_MONEY, JSON.stringify(owedMoneyList));
      return newOwedMoney;
    } catch (error) {
      console.error('Error creating owed money:', error);
      throw error;
    }
  }

  static async update(id: string, updates: Partial<OwedMoney>): Promise<OwedMoney | null> {
    try {
      const owedMoneyList = await this.getAll();
      const index = owedMoneyList.findIndex(item => item.id === id);
      if (index === -1) return null;

      owedMoneyList[index] = { ...owedMoneyList[index], ...updates };
      await AsyncStorage.setItem(STORAGE_KEYS.OWED_MONEY, JSON.stringify(owedMoneyList));
      return owedMoneyList[index];
    } catch (error) {
      console.error('Error updating owed money:', error);
      throw error;
    }
  }

  static async delete(id: string): Promise<boolean> {
    try {
      const owedMoneyList = await this.getAll();
      const index = owedMoneyList.findIndex(item => item.id === id);
      if (index === -1) return false;

      owedMoneyList[index].deleted = true;
      await AsyncStorage.setItem(STORAGE_KEYS.OWED_MONEY, JSON.stringify(owedMoneyList));
      return true;
    } catch (error) {
      console.error('Error deleting owed money:', error);
      throw error;
    }
  }
}

// Recurring Payments Service
export class RecurringPaymentsService {
  static async getAll(): Promise<RecurringPayment[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.RECURRING_PAYMENTS);
      if (data) {
        const payments = JSON.parse(data);
        return payments.map((payment: any) => ({
          ...payment,
          startDate: new Date(payment.startDate),
          nextDueDate: new Date(payment.nextDueDate),
        }));
      }
      return [];
    } catch (error) {
      console.error('Error getting recurring payments:', error);
      return [];
    }
  }

  static async create(payment: Omit<RecurringPayment, 'id'>): Promise<RecurringPayment> {
    try {
      const payments = await this.getAll();
      const newPayment: RecurringPayment = {
        ...payment,
        id: generateId(),
      };
      payments.push(newPayment);
      await AsyncStorage.setItem(STORAGE_KEYS.RECURRING_PAYMENTS, JSON.stringify(payments));
      return newPayment;
    } catch (error) {
      console.error('Error creating recurring payment:', error);
      throw error;
    }
  }

  static async update(id: string, updates: Partial<RecurringPayment>): Promise<RecurringPayment | null> {
    try {
      const payments = await this.getAll();
      const index = payments.findIndex(payment => payment.id === id);
      if (index === -1) return null;

      payments[index] = { ...payments[index], ...updates };
      await AsyncStorage.setItem(STORAGE_KEYS.RECURRING_PAYMENTS, JSON.stringify(payments));
      return payments[index];
    } catch (error) {
      console.error('Error updating recurring payment:', error);
      throw error;
    }
  }

  static async delete(id: string): Promise<boolean> {
    try {
      const payments = await this.getAll();
      const index = payments.findIndex(payment => payment.id === id);
      if (index === -1) return false;

      payments[index].deleted = true;
      await AsyncStorage.setItem(STORAGE_KEYS.RECURRING_PAYMENTS, JSON.stringify(payments));
      return true;
    } catch (error) {
      console.error('Error deleting recurring payment:', error);
      throw error;
    }
  }
}
