// Types based on volmarg's Personal Management System
//
// Philippine Digital Goods Taxation Implementation:
// This app implements Philippine taxation rules for digital goods and services.
// 
// Tax Rules:
// 1. VAT (Value Added Tax): 12% on all goods and services
// 2. Withholding Tax: 5% on certain digital services (applied to net amount)
// 3. Digital goods subject to Philippine taxation (when currency is PHP):
//    - Software, Digital Services, Online Subscriptions, Digital Content
//    - Cloud Services, Online Courses, Digital Marketing, Web Hosting
//    - App Purchases, Digital Downloads
//
// Tax Calculation:
// - User enters total amount (VAT included)
// - VAT = 12% of total amount
// - Net amount = Total - VAT (88% of total)
// - Withholding tax = 5% of net amount (for applicable services)
// - Total tax burden = VAT + Withholding tax

export interface ExpenseCategory {
  id: string;
  name: string;
  value: string;
  deleted: boolean;
}

export interface MonthlyExpense {
  id: string;
  date: Date;
  money: number;
  description: string;
  type: ExpenseCategory;
  paymentMethod: string; // Added payment method field
  currency: string; // Added currency field
  deleted: boolean;
  includeVAT?: boolean; // Whether VAT should be applied to this expense
  philippineTaxation?: PhilippineTaxation; // Philippine taxation details for digital goods
}

export interface Income {
  id: string;
  date: Date;
  amount: number;
  information: string;
  currency: string;
  source: string; // Added source field
  deleted: boolean;
}

export interface Bill {
  id: string;
  name: string;
  information?: string;
  startDate: Date;
  endDate: Date;
  plannedAmount: number;
  deleted: boolean;
  items: BillItem[];
}

export interface BillItem {
  id: string;
  name: string;
  amount: number;
  date: Date;
  billId: string;
  deleted: boolean;
}

export interface PaymentGoal {
  id: string;
  name: string;
  moneyGoal: number;
  moneyCollected: number;
  deadline: Date;
  collectionStartDate: Date;
  displayOnDashboard: boolean;
  deleted: boolean;
}

export interface OwedMoney {
  id: string;
  target: string;
  amount: number;
  information: string;
  date: Date;
  owedByMe: boolean;
  currency: string;
  deleted: boolean;
}

export interface RecurringPayment {
  id: string;
  dayOfMonth: number;
  money: number;
  description: string;
  type: ExpenseCategory;
  deleted: boolean;
}

export interface ExpenseSummary {
  totalExpenses: number;
  totalIncome: number;
  incomeBySource: { [key: string]: number }; // Added income breakdown by source
  balance: number;
  totalVATPaid: number;
  totalWithholdingTax: number; // Added withholding tax tracking
  totalTaxBurden: number; // Total of all taxes (VAT + withholding)
  digitalGoodsExpenses: number; // Total spent on digital goods
  expensesByCategory: { [key: string]: number };
  monthlyTrend: Array<{
    month: string;
    expenses: number;
    income: number;
  }>;
  weeklyTrend: Array<{
    dayOfWeek: string;
    dayName: string;
    expenses: number;
    income: number;
  }>;
}

// Default expense categories based on volmarg's system
export const DEFAULT_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  {
    id: '1',
    name: 'Food',
    value: 'food',
    deleted: false,
  },
  {
    id: '2',
    name: 'Online Shopping',
    value: 'online_shopping',
    deleted: false,
  },
  {
    id: '3',
    name: 'Domestic',
    value: 'domestic',
    deleted: false,
  },
  {
    id: '4',
    name: 'Travels',
    value: 'travels',
    deleted: false,
  },
  {
    id: '5',
    name: 'Personal',
    value: 'personal',
    deleted: false,
  },
  {
    id: '6',
    name: 'Monthly Payments',
    value: 'monthly_payments',
    deleted: false,
  },
];

// Digital goods categories for Philippine taxation (optional additions)
export const DIGITAL_GOODS_CATEGORIES: ExpenseCategory[] = [
  {
    id: '7',
    name: 'Software',
    value: 'software',
    deleted: false,
  },
  {
    id: '8',
    name: 'Digital Services',
    value: 'digital_services',
    deleted: false,
  },
  {
    id: '9',
    name: 'Online Subscriptions',
    value: 'online_subscriptions',
    deleted: false,
  },
  {
    id: '10',
    name: 'Digital Content',
    value: 'digital_content',
    deleted: false,
  },
  {
    id: '11',
    name: 'Cloud Services',
    value: 'cloud_services',
    deleted: false,
  },
  {
    id: '12',
    name: 'Online Courses',
    value: 'online_courses',
    deleted: false,
  },
  {
    id: '13',
    name: 'Digital Marketing',
    value: 'digital_marketing',
    deleted: false,
  },
  {
    id: '14',
    name: 'Web Hosting',
    value: 'web_hosting',
    deleted: false,
  },
  {
    id: '15',
    name: 'App Purchases',
    value: 'app_purchases',
    deleted: false,
  },
  {
    id: '16',
    name: 'Digital Downloads',
    value: 'digital_downloads',
    deleted: false,
  },
];

// Combined categories (all available categories)
export const ALL_EXPENSE_CATEGORIES: ExpenseCategory[] = [
  ...DEFAULT_EXPENSE_CATEGORIES,
  ...DIGITAL_GOODS_CATEGORIES,
];

export const DEFAULT_CURRENCIES = ['USD', 'EUR', 'PLN', 'GBP', 'CAD', 'AUD', 'PHP'];

// Income sources
export const DEFAULT_INCOME_SOURCES = ['GCash', 'Cash Allowance', 'PayPal'];

// Payment methods (includes all income sources for consistency)
export const DEFAULT_PAYMENT_METHODS = ['GCash', 'Cash Allowance', 'PayPal'];

// Expense currencies
export const DEFAULT_EXPENSE_CURRENCIES = ['USD', 'PHP'];

// VAT Configuration
export const VAT_RATE = 0.12; // 12% VAT
export const VAT_PERCENTAGE = 12; // 12% as a percentage for display

// Philippine Digital Goods Taxation
export interface PhilippineTaxation {
  vat: number; // 12% VAT on digital goods
  withholdingTax: number; // 5% withholding tax for certain digital services
  isDigitalGood: boolean;
  isSubjectToWithholding: boolean;
}

// Digital goods categories subject to Philippine VAT
export const PHILIPPINE_DIGITAL_GOODS_CATEGORIES = [
  'software',
  'digital_services',
  'online_subscriptions',
  'digital_content',
  'cloud_services',
  'online_courses',
  'digital_marketing',
  'web_hosting',
  'app_purchases',
  'digital_downloads'
];

// Services subject to withholding tax (5%)
export const WITHHOLDING_TAX_SERVICES = [
  'digital_services',
  'online_subscriptions',
  'cloud_services',
  'digital_marketing',
  'web_hosting'
];

export const WITHHOLDING_TAX_RATE = 0.05; // 5% withholding tax

// Helper functions for VAT calculations
// Note: User enters final price (VAT included), we extract VAT from it
export const calculateVATFromTotal = (totalAmount: number): number => {
  return totalAmount * VAT_RATE; // 12% of the total amount is VAT
};

export const calculateNetFromTotal = (totalAmount: number): number => {
  return totalAmount * (1 - VAT_RATE); // 88% of the total amount is net
};

// Philippine taxation calculations for digital goods
export const calculatePhilippineTaxation = (
  totalAmount: number,
  category: string,
  currency: string = 'PHP'
): PhilippineTaxation => {
  const isDigitalGood = PHILIPPINE_DIGITAL_GOODS_CATEGORIES.includes(category);
  const isSubjectToWithholding = WITHHOLDING_TAX_SERVICES.includes(category);
  
  // Only apply Philippine taxation for PHP currency and digital goods
  if (currency !== 'PHP' || !isDigitalGood) {
    return {
      vat: 0,
      withholdingTax: 0,
      isDigitalGood: false,
      isSubjectToWithholding: false
    };
  }

  // VAT calculation (12% of total amount)
  const vat = calculateVATFromTotal(totalAmount);
  
  // Withholding tax calculation (5% of net amount for applicable services)
  const netAmount = calculateNetFromTotal(totalAmount);
  const withholdingTax = isSubjectToWithholding ? netAmount * WITHHOLDING_TAX_RATE : 0;

  return {
    vat,
    withholdingTax,
    isDigitalGood,
    isSubjectToWithholding
  };
};

// Calculate total tax burden for digital goods
export const calculateTotalTaxBurden = (
  totalAmount: number,
  category: string,
  currency: string = 'PHP'
): number => {
  const taxation = calculatePhilippineTaxation(totalAmount, category, currency);
  return taxation.vat + taxation.withholdingTax;
};

// Calculate net amount after all taxes
export const calculateNetAfterAllTaxes = (
  totalAmount: number,
  category: string,
  currency: string = 'PHP'
): number => {
  const taxation = calculatePhilippineTaxation(totalAmount, category, currency);
  return totalAmount - taxation.vat - taxation.withholdingTax;
};

// Legacy functions for backward compatibility
export const calculateVAT = calculateVATFromTotal;
export const calculateAmountWithVAT = (amount: number): number => amount; // No change needed, amount is already with VAT
export const calculateAmountWithoutVAT = calculateNetFromTotal;
