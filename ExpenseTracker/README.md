# Personal Expense Tracker

A comprehensive personal finance management app built with React Native and Expo, inspired by volmarg's Personal Management System. This mobile app helps you track expenses, manage income, and gain insights into your financial habits.

## Features

### 🏠 Dashboard
- **Financial Overview**: Real-time summary of income, expenses, and balance
- **Visual Analytics**: Charts showing monthly trends and category breakdowns
- **Quick Stats**: Key financial metrics at a glance
- **Balance Indicator**: Clear visualization of surplus or deficit

### 💳 Expense Management
- **Monthly Expenses**: Track daily expenses with categories
- **Smart Categories**: Pre-defined categories (Food, Domestic, Travel, Personal, Monthly Payments)
- **Custom Categories**: Add your own expense categories
- **Detailed Records**: Date, amount, description, and category for each expense
- **Easy Editing**: Quick edit and delete functionality

### 💰 Income Tracking
- **Income Management**: Record all income sources
- **Multi-Currency Support**: Track income in different currencies (USD, EUR, PLN, GBP, CAD, AUD)
- **Detailed Information**: Date, amount, description, and currency
- **Total Calculations**: Automatic income summation

### 📊 Analytics & Insights
- **Expense by Category**: Visual breakdown of spending patterns
- **Monthly Trends**: 6-month expense and income trend analysis
- **Balance Tracking**: Monitor your financial health over time
- **Category Analysis**: Understand which categories consume most of your budget

## Architecture

### Data Models (Based on volmarg's PMS)

The app implements the following data structures inspired by volmarg's Personal Management System:

#### Core Entities
- **MonthlyExpense**: Daily expense tracking with categorization
- **Income**: Income source management with currency support
- **ExpenseCategory**: Configurable expense categories
- **Bill & BillItem**: Project/event-based expense tracking (future feature)
- **PaymentGoal**: Savings goals management (future feature)
- **OwedMoney**: Money lending/borrowing tracking (future feature)
- **RecurringPayment**: Automated recurring expenses (future feature)

#### Services
- **MonthlyExpensesService**: CRUD operations for expenses
- **IncomeService**: Income management operations
- **ExpenseCategoriesService**: Category management
- **AnalyticsService**: Financial analytics and reporting

### Storage
- **AsyncStorage**: Local data persistence for offline functionality
- **JSON Structure**: Structured data storage for reliability
- **Data Integrity**: Soft deletion and data validation

## Technology Stack

- **React Native**: Cross-platform mobile development
- **Expo**: Development platform and tooling
- **TypeScript**: Type-safe development
- **AsyncStorage**: Local data storage
- **React Navigation**: Navigation and routing
- **Expo Icons**: Comprehensive icon library

## Installation & Setup

### Prerequisites
- Node.js (v18 or higher)
- npm or yarn
- Expo CLI
- Expo Go app (for testing on mobile)

### Installation Steps

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd ExpenseTracker
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Start the development server**
   ```bash
   npm start
   ```

4. **Run on device/simulator**
   - Scan QR code with Expo Go (mobile)
   - Press 'i' for iOS simulator
   - Press 'a' for Android emulator
   - Press 'w' for web browser

## Usage Guide

### Adding Your First Expense
1. Navigate to the "Expenses" tab
2. Tap the "+" button in the top-right corner
3. Enter the amount and description
4. Select a category
5. Tap "Save"

### Recording Income
1. Go to the "Income" tab
2. Tap the "+" button
3. Enter amount, description, and currency
4. Tap "Save"

### Viewing Analytics
1. Open the "Dashboard" tab
2. View your financial summary cards
3. Analyze spending trends in the charts
4. Check category breakdowns

### Managing Categories
- Default categories are pre-configured
- Categories can be customized through the expense creation flow
- Deleted categories are soft-deleted to maintain data integrity

## Features from volmarg's Personal Management System

This app integrates the following concepts from volmarg's PMS:

### ✅ Implemented
- **Monthly Payments**: Core expense tracking functionality
- **Payment Categories**: Expense categorization system
- **Income Tracking**: Financial income management
- **Analytics**: Basic reporting and trend analysis
- **Soft Deletion**: Data integrity with soft deletes
- **Multi-Currency**: Currency support for income

### 🚧 Planned Features
- **Bills & Bill Items**: Project-based expense tracking
- **Payment Goals**: Savings goal management with progress tracking
- **Owed Money**: Money lending and borrowing tracking
- **Recurring Payments**: Automated recurring expense setup
- **Advanced Reports**: Detailed financial reports
- **Data Export**: Export financial data
- **Budget Planning**: Monthly budget setting and tracking
- **Notifications**: Payment reminders and budget alerts

## Project Structure

```
ExpenseTracker/
├── app/
│   ├── (tabs)/
│   │   ├── index.tsx          # Dashboard screen
│   │   ├── explore.tsx        # Expenses screen
│   │   ├── income.tsx         # Income screen
│   │   └── _layout.tsx        # Tab navigation
│   └── _layout.tsx            # Root layout
├── components/
│   ├── Dashboard.tsx          # Dashboard with analytics
│   ├── ExpenseList.tsx        # Expense management component
│   └── IncomeList.tsx         # Income management component
├── services/
│   └── expenseService.ts      # Data services and storage
├── types/
│   └── expense.ts             # TypeScript type definitions
└── hooks/
    └── useThemeColor.ts       # Theme management
```

## Data Flow

1. **User Input**: Forms collect expense/income data
2. **Validation**: Client-side validation ensures data integrity
3. **Storage**: AsyncStorage persists data locally
4. **Processing**: Services handle CRUD operations
5. **Analytics**: Real-time calculation of insights
6. **Visualization**: Charts and summaries display results

## Contributing

1. Fork the repository
2. Create a feature branch
3. Implement your changes
4. Add tests if applicable
5. Submit a pull request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Acknowledgments

- **volmarg's Personal Management System**: Inspiration for data models and architecture
- **Expo Team**: Development platform and tools
- **React Native Community**: Framework and ecosystem

## Support

For support, feature requests, or bug reports, please open an issue on the GitHub repository.

---

**Happy Tracking! 💰📊**