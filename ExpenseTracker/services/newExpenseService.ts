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

// Import new database services
import { 
  DatabaseExpenseService, 
  DatabaseIncomeService, 
  DatabaseCategoryService 
} from './databaseServices';
import { localDB } from './localDatabase';

// Storage keys for legacy compatibility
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

// Helper function to generate IDs
const generateId = (): string => {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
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
  static async getAll(): Promise<MonthlyExpense[]> {
    return DatabaseExpenseService.getAll();
  }

  static async create(expense: Omit<MonthlyExpense, 'id'>): Promise<MonthlyExpense> {
    return DatabaseExpenseService.create(expense);
  }

  static async update(id: string, expense: Omit<MonthlyExpense, 'id'>): Promise<MonthlyExpense | null> {
    return DatabaseExpenseService.update(id, expense);
  }

  static async delete(id: string): Promise<boolean> {
    return DatabaseExpenseService.delete(id);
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
  static async getAll(): Promise<Income[]> {
    return DatabaseIncomeService.getAll();
  }

  static async create(income: Omit<Income, 'id'>): Promise<Income> {
    return DatabaseIncomeService.create(income);
  }

  static async update(id: string, updates: Partial<Omit<Income, 'id'>>): Promise<Income | null> {
    return DatabaseIncomeService.update(id, updates);
  }

  static async delete(id: string): Promise<boolean> {
    return DatabaseIncomeService.delete(id);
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

  static async update(id: string, bill: Omit<Bill, 'id'>): Promise<Bill | null> {
    try {
      const bills = await this.getAll();
      const index = bills.findIndex(b => b.id === id);
      if (index === -1) return null;

      bills[index] = { ...bill, id };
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

export class PaymentGoalsService {
  static async getAll(): Promise<PaymentGoal[]> {
    try {
      const data = await AsyncStorage.getItem(STORAGE_KEYS.PAYMENT_GOALS);
      if (data) {
        const goals = JSON.parse(data);
        return goals.map((goal: any) => ({
          ...goal,
          deadline: new Date(goal.deadline),
          collectionStartDate: new Date(goal.collectionStartDate),
        }));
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

  static async update(id: string, goal: Omit<PaymentGoal, 'id'>): Promise<PaymentGoal | null> {
    try {
      const goals = await this.getAll();
      const index = goals.findIndex(g => g.id === id);
      if (index === -1) return null;

      goals[index] = { ...goal, id };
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
