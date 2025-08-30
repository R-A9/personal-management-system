import { localDB, DB_TABLES, DatabaseExpense, DatabaseIncome, DatabaseCategory } from './localDatabase';
import { 
  MonthlyExpense, 
  Income, 
  ExpenseCategory, 
  ExpenseSummary,
  calculateVATFromTotal,
  calculatePhilippineTaxation,
  PHILIPPINE_DIGITAL_GOODS_CATEGORIES 
} from '../types/expense';

/**
 * Database-backed Expense Service
 * Uses local database for all operations with caching and performance optimization
 */
export class DatabaseExpenseService {
  private static expenseCache: Map<string, DatabaseExpense> = new Map();
  private static lastCacheUpdate = 0;
  private static readonly CACHE_TTL = 30000; // 30 seconds

  /**
   * Initialize the service and database
   */
  static async initialize(): Promise<void> {
    await localDB.initialize();
    await this.refreshCache();
  }

  /**
   * Refresh the expense cache
   */
  private static async refreshCache(): Promise<void> {
    try {
      const expenses = await localDB.getTable<DatabaseExpense>(DB_TABLES.EXPENSES);
      this.expenseCache.clear();
      expenses.forEach(expense => {
        if (!expense.deleted) {
          this.expenseCache.set(expense.id, expense);
        }
      });
      this.lastCacheUpdate = Date.now();
    } catch (error) {
      console.error('Error refreshing expense cache:', error);
    }
  }

  /**
   * Check if cache needs refresh
   */
  private static shouldRefreshCache(): boolean {
    return Date.now() - this.lastCacheUpdate > this.CACHE_TTL;
  }

  /**
   * Get all expenses (cached)
   */
  static async getAll(): Promise<MonthlyExpense[]> {
    if (this.shouldRefreshCache()) {
      await this.refreshCache();
    }

    return Array.from(this.expenseCache.values()).map(this.mapDatabaseToExpense);
  }

  /**
   * Get expenses by date range
   */
  static async getByDateRange(startDate: Date, endDate: Date): Promise<MonthlyExpense[]> {
    const expenses = await localDB.find<DatabaseExpense>(
      DB_TABLES.EXPENSES,
      (expense) => {
        const expenseDate = new Date(expense.date);
        return expenseDate >= startDate && expenseDate <= endDate;
      }
    );

    return expenses.map(this.mapDatabaseToExpense);
  }

  /**
   * Get expenses by year
   */
  static async getByYear(year: number): Promise<MonthlyExpense[]> {
    const expenses = await localDB.find<DatabaseExpense>(
      DB_TABLES.EXPENSES,
      (expense) => new Date(expense.date).getFullYear() === year
    );

    return expenses.map(this.mapDatabaseToExpense);
  }

  /**
   * Get expenses by month
   */
  static async getByMonth(year: number, month: number): Promise<MonthlyExpense[]> {
    const expenses = await localDB.find<DatabaseExpense>(
      DB_TABLES.EXPENSES,
      (expense) => {
        const expenseDate = new Date(expense.date);
        return expenseDate.getFullYear() === year && expenseDate.getMonth() === month;
      }
    );

    return expenses.map(this.mapDatabaseToExpense);
  }

  /**
   * Get expenses by category
   */
  static async getByCategory(categoryValue: string): Promise<MonthlyExpense[]> {
    const expenses = await localDB.find<DatabaseExpense>(
      DB_TABLES.EXPENSES,
      (expense) => expense.type.value === categoryValue
    );

    return expenses.map(this.mapDatabaseToExpense);
  }

  /**
   * Get expenses by payment method
   */
  static async getByPaymentMethod(paymentMethod: string): Promise<MonthlyExpense[]> {
    const expenses = await localDB.find<DatabaseExpense>(
      DB_TABLES.EXPENSES,
      (expense) => expense.paymentMethod === paymentMethod
    );

    return expenses.map(this.mapDatabaseToExpense);
  }

  /**
   * Create a new expense
   */
  static async create(expenseData: Omit<MonthlyExpense, 'id'>): Promise<MonthlyExpense> {
    const databaseExpense = await localDB.insert<DatabaseExpense>(DB_TABLES.EXPENSES, {
      ...expenseData,
      date: expenseData.date,
    });

    // Update cache
    this.expenseCache.set(databaseExpense.id, databaseExpense);

    return this.mapDatabaseToExpense(databaseExpense);
  }

  /**
   * Update an expense
   */
  static async update(id: string, updates: Partial<Omit<MonthlyExpense, 'id'>>): Promise<MonthlyExpense | null> {
    const updatedExpense = await localDB.update<DatabaseExpense>(DB_TABLES.EXPENSES, id, updates);
    
    if (updatedExpense) {
      // Update cache
      this.expenseCache.set(id, updatedExpense);
      return this.mapDatabaseToExpense(updatedExpense);
    }
    
    return null;
  }

  /**
   * Delete an expense (soft delete)
   */
  static async delete(id: string): Promise<boolean> {
    const success = await localDB.delete(DB_TABLES.EXPENSES, id);
    
    if (success) {
      // Remove from cache
      this.expenseCache.delete(id);
    }
    
    return success;
  }

  /**
   * Get expense by ID
   */
  static async getById(id: string): Promise<MonthlyExpense | null> {
    // Check cache first
    if (this.expenseCache.has(id)) {
      return this.mapDatabaseToExpense(this.expenseCache.get(id)!);
    }

    // Fallback to database
    const expense = await localDB.findById<DatabaseExpense>(DB_TABLES.EXPENSES, id);
    return expense ? this.mapDatabaseToExpense(expense) : null;
  }

  /**
   * Get analytics summary
   */
  static async getAnalytics(year?: number, month?: number): Promise<ExpenseSummary> {
    try {
      const [expenses, incomes] = await Promise.all([
        this.getFilteredExpenses(year, month),
        DatabaseIncomeService.getFiltered(year, month)
      ]);

      const totalExpenses = expenses.reduce((sum, expense) => sum + expense.money, 0);
      const totalIncome = incomes.reduce((sum, income) => sum + income.amount, 0);

      // Calculate Philippine taxation
      let totalVATPaid = 0;
      let totalWithholdingTax = 0;
      let totalTaxBurden = 0;
      let digitalGoodsExpenses = 0;

      expenses.forEach(expense => {
        totalVATPaid += calculateVATFromTotal(expense.money);

        if (PHILIPPINE_DIGITAL_GOODS_CATEGORIES.includes(expense.type.value) && expense.currency === 'PHP') {
          digitalGoodsExpenses += expense.money;
          const taxation = calculatePhilippineTaxation(expense.money, expense.type.value, expense.currency);
          totalWithholdingTax += taxation.withholdingTax;
          totalTaxBurden += taxation.vat + taxation.withholdingTax;
        } else {
          totalTaxBurden += calculateVATFromTotal(expense.money);
        }
      });

      // Expenses by category
      const expensesByCategory: { [key: string]: number } = {};
      expenses.forEach(expense => {
        const category = expense.type.value;
        expensesByCategory[category] = (expensesByCategory[category] || 0) + expense.money;
      });

      // Income by source (net balances)
      const incomeBySource: { [key: string]: number } = {};
      
      // Add income amounts
      incomes.forEach(income => {
        incomeBySource[income.source] = (incomeBySource[income.source] || 0) + income.amount;
      });

      // Subtract expenses by payment method
      expenses.forEach(expense => {
        if (expense.paymentMethod) {
          if (incomeBySource[expense.paymentMethod] === undefined) {
            incomeBySource[expense.paymentMethod] = 0;
          }
          incomeBySource[expense.paymentMethod] -= expense.money;
        }
      });

      // Generate trends
      const monthlyTrend = await this.generateMonthlyTrend();
      const weeklyTrend = await this.generateWeeklyTrend();

      return {
        totalExpenses,
        totalIncome,
        incomeBySource,
        balance: totalIncome - totalExpenses,
        totalVATPaid,
        totalWithholdingTax,
        totalTaxBurden,
        digitalGoodsExpenses,
        expensesByCategory,
        monthlyTrend,
        weeklyTrend
      };
    } catch (error) {
      console.error('Error getting expense analytics:', error);
      return {
        totalExpenses: 0,
        totalIncome: 0,
        incomeBySource: {},
        balance: 0,
        totalVATPaid: 0,
        totalWithholdingTax: 0,
        totalTaxBurden: 0,
        digitalGoodsExpenses: 0,
        expensesByCategory: {},
        monthlyTrend: [],
        weeklyTrend: []
      };
    }
  }

  /**
   * Get filtered expenses
   */
  private static async getFilteredExpenses(year?: number, month?: number): Promise<MonthlyExpense[]> {
    if (year !== undefined && month !== undefined) {
      return this.getByMonth(year, month);
    } else if (year !== undefined) {
      return this.getByYear(year);
    } else {
      return this.getAll();
    }
  }

  /**
   * Generate monthly trend data
   */
  private static async generateMonthlyTrend(): Promise<Array<{ month: string; expenses: number; income: number }>> {
    const monthlyTrend: Array<{ month: string; expenses: number; income: number }> = [];
    const now = new Date();

    for (let i = 5; i >= 0; i--) {
      const date = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const [monthExpenses, monthIncomes] = await Promise.all([
        this.getByMonth(date.getFullYear(), date.getMonth()),
        DatabaseIncomeService.getByMonth(date.getFullYear(), date.getMonth())
      ]);

      const expenses = monthExpenses.reduce((sum, expense) => sum + expense.money, 0);
      const income = monthIncomes.reduce((sum, income) => sum + income.amount, 0);

      monthlyTrend.push({
        month: date.toLocaleDateString('en-US', { month: 'short', year: '2-digit' }),
        expenses,
        income
      });
    }

    return monthlyTrend;
  }

  /**
   * Generate weekly trend data
   */
  private static async generateWeeklyTrend(): Promise<Array<{ dayOfWeek: string; dayName: string; expenses: number; income: number }>> {
    const daysOfWeek = [
      { dayOfWeek: '0', dayName: 'Sun' },
      { dayOfWeek: '1', dayName: 'Mon' },
      { dayOfWeek: '2', dayName: 'Tue' },
      { dayOfWeek: '3', dayName: 'Wed' },
      { dayOfWeek: '4', dayName: 'Thu' },
      { dayOfWeek: '5', dayName: 'Fri' },
      { dayOfWeek: '6', dayName: 'Sat' },
    ];

    const weeklyData: { [key: string]: { expenses: number; income: number } } = {};
    daysOfWeek.forEach(day => {
      weeklyData[day.dayOfWeek] = { expenses: 0, income: 0 };
    });

    // Get last 4 weeks of data
    const fourWeeksAgo = new Date();
    fourWeeksAgo.setDate(fourWeeksAgo.getDate() - 28);

    const [recentExpenses, recentIncomes] = await Promise.all([
      this.getByDateRange(fourWeeksAgo, new Date()),
      DatabaseIncomeService.getByDateRange(fourWeeksAgo, new Date())
    ]);

    recentExpenses.forEach(expense => {
      const dayOfWeek = expense.date.getDay().toString();
      weeklyData[dayOfWeek].expenses += expense.money;
    });

    recentIncomes.forEach(income => {
      const dayOfWeek = income.date.getDay().toString();
      weeklyData[dayOfWeek].income += income.amount;
    });

    return daysOfWeek.map(day => ({
      dayOfWeek: day.dayOfWeek,
      dayName: day.dayName,
      expenses: weeklyData[day.dayOfWeek].expenses,
      income: weeklyData[day.dayOfWeek].income
    }));
  }

  /**
   * Map database expense to regular expense
   */
  private static mapDatabaseToExpense(dbExpense: DatabaseExpense): MonthlyExpense {
    const { createdAt, updatedAt, syncStatus, ...expense } = dbExpense;
    return {
      ...expense,
      date: new Date(expense.date)
    };
  }
}

/**
 * Database-backed Income Service
 */
export class DatabaseIncomeService {
  private static incomeCache: Map<string, DatabaseIncome> = new Map();
  private static lastCacheUpdate = 0;
  private static readonly CACHE_TTL = 30000; // 30 seconds

  /**
   * Initialize the service
   */
  static async initialize(): Promise<void> {
    await localDB.initialize();
    await this.refreshCache();
  }

  /**
   * Refresh the income cache
   */
  private static async refreshCache(): Promise<void> {
    try {
      const incomes = await localDB.getTable<DatabaseIncome>(DB_TABLES.INCOME);
      this.incomeCache.clear();
      incomes.forEach(income => {
        if (!income.deleted) {
          this.incomeCache.set(income.id, income);
        }
      });
      this.lastCacheUpdate = Date.now();
    } catch (error) {
      console.error('Error refreshing income cache:', error);
    }
  }

  /**
   * Check if cache needs refresh
   */
  private static shouldRefreshCache(): boolean {
    return Date.now() - this.lastCacheUpdate > this.CACHE_TTL;
  }

  /**
   * Get all income records
   */
  static async getAll(): Promise<Income[]> {
    if (this.shouldRefreshCache()) {
      await this.refreshCache();
    }

    return Array.from(this.incomeCache.values()).map(this.mapDatabaseToIncome);
  }

  /**
   * Get income by date range
   */
  static async getByDateRange(startDate: Date, endDate: Date): Promise<Income[]> {
    const incomes = await localDB.find<DatabaseIncome>(
      DB_TABLES.INCOME,
      (income) => {
        const incomeDate = new Date(income.date);
        return incomeDate >= startDate && incomeDate <= endDate;
      }
    );

    return incomes.map(this.mapDatabaseToIncome);
  }

  /**
   * Get income by month
   */
  static async getByMonth(year: number, month: number): Promise<Income[]> {
    const incomes = await localDB.find<DatabaseIncome>(
      DB_TABLES.INCOME,
      (income) => {
        const incomeDate = new Date(income.date);
        return incomeDate.getFullYear() === year && incomeDate.getMonth() === month;
      }
    );

    return incomes.map(this.mapDatabaseToIncome);
  }

  /**
   * Get filtered income
   */
  static async getFiltered(year?: number, month?: number): Promise<Income[]> {
    if (year !== undefined && month !== undefined) {
      return this.getByMonth(year, month);
    } else if (year !== undefined) {
      const incomes = await localDB.find<DatabaseIncome>(
        DB_TABLES.INCOME,
        (income) => new Date(income.date).getFullYear() === year
      );
      return incomes.map(this.mapDatabaseToIncome);
    } else {
      return this.getAll();
    }
  }

  /**
   * Create new income
   */
  static async create(incomeData: Omit<Income, 'id'>): Promise<Income> {
    const databaseIncome = await localDB.insert<DatabaseIncome>(DB_TABLES.INCOME, incomeData);
    
    // Update cache
    this.incomeCache.set(databaseIncome.id, databaseIncome);
    
    return this.mapDatabaseToIncome(databaseIncome);
  }

  /**
   * Update income
   */
  static async update(id: string, updates: Partial<Omit<Income, 'id'>>): Promise<Income | null> {
    const updatedIncome = await localDB.update<DatabaseIncome>(DB_TABLES.INCOME, id, updates);
    
    if (updatedIncome) {
      this.incomeCache.set(id, updatedIncome);
      return this.mapDatabaseToIncome(updatedIncome);
    }
    
    return null;
  }

  /**
   * Delete income
   */
  static async delete(id: string): Promise<boolean> {
    const success = await localDB.delete(DB_TABLES.INCOME, id);
    
    if (success) {
      this.incomeCache.delete(id);
    }
    
    return success;
  }

  /**
   * Map database income to regular income
   */
  private static mapDatabaseToIncome(dbIncome: DatabaseIncome): Income {
    const { createdAt, updatedAt, syncStatus, ...income } = dbIncome;
    return {
      ...income,
      date: new Date(income.date)
    };
  }
}

/**
 * Database-backed Category Service
 */
export class DatabaseCategoryService {
  /**
   * Get all categories
   */
  static async getAll(): Promise<ExpenseCategory[]> {
    const categories = await localDB.getTable<DatabaseCategory>(DB_TABLES.CATEGORIES);
    return categories.map(this.mapDatabaseToCategory);
  }

  /**
   * Force reset categories
   */
  static async forceReset(): Promise<void> {
    // Clear and reinitialize categories
    await localDB.saveTable(DB_TABLES.CATEGORIES, []);
    
    // Re-create initial categories
    const now = new Date();
    const initialCategories = (await import('../types/expense')).ALL_EXPENSE_CATEGORIES.map(category => ({
      ...category,
      createdAt: now,
      updatedAt: now,
      deleted: false,
      syncStatus: 'synced' as const
    }));

    await localDB.saveTable(DB_TABLES.CATEGORIES, initialCategories);
  }

  /**
   * Map database category to regular category
   */
  private static mapDatabaseToCategory(dbCategory: DatabaseCategory): ExpenseCategory {
    const { createdAt, updatedAt, syncStatus, ...category } = dbCategory;
    return category;
  }
}

// Initialize services on import
DatabaseExpenseService.initialize().catch(console.error);
DatabaseIncomeService.initialize().catch(console.error);
