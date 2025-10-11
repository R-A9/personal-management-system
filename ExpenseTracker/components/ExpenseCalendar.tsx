import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Dimensions,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useThemeColor } from '@/hooks/useThemeColor';
import { DatabaseExpenseService, DatabaseIncomeService } from '@/services/databaseServices';
import { MonthlyExpense, Income } from '@/types/expense';

const { width } = Dimensions.get('window');
const CALENDAR_WIDTH = width - 32;
const DAY_WIDTH = CALENDAR_WIDTH / 7;

type ViewMode = 'daily' | 'monthly' | 'yearly';

interface DayData {
  date: number;
  expenses: number;
  income: number;
  isCurrentMonth: boolean;
  isToday: boolean;
  hasData: boolean;
}

interface MonthData {
  month: string;
  year: number;
  expenses: number;
  income: number;
  monthNumber: number;
}

interface YearData {
  year: number;
  expenses: number;
  income: number;
}

export default function ExpenseCalendar() {
  const [viewMode, setViewMode] = useState<ViewMode>('monthly');
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [calendarData, setCalendarData] = useState<DayData[]>([]);
  const [monthlyData, setMonthlyData] = useState<MonthData[]>([]);
  const [yearlyData, setYearlyData] = useState<YearData[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedDayData, setSelectedDayData] = useState<{ expenses: MonthlyExpense[]; income: Income[] } | null>(null);

  // Theme colors
  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const textColorLight = useThemeColor({}, 'icon');
  const cardBg = backgroundColor === '#000000' ? '#1C1C1E' : '#FFFFFF';
  const sectionBg = backgroundColor === '#000000' ? '#2C2C2E' : '#F2F2F7';
  const tintColor = useThemeColor({}, 'tint');

  useEffect(() => {
    loadCalendarData();
  }, [viewMode, selectedDate]);

  const loadCalendarData = async () => {
    setLoading(true);
    try {
      if (viewMode === 'daily') {
        await loadDailyData();
      } else if (viewMode === 'monthly') {
        await loadMonthlyData();
      } else {
        await loadYearlyData();
      }
    } catch (error) {
      console.error('Error loading calendar data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadDailyData = async () => {
    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    
    // Get first day of the month and last day
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const firstDayOfWeek = firstDay.getDay();
    
    // Get previous month's last days to fill the calendar
    const prevMonth = new Date(year, month - 1, 0);
    const nextMonth = new Date(year, month + 1, 1);
    
    const calendarStart = new Date(firstDay);
    calendarStart.setDate(firstDay.getDate() - firstDayOfWeek);
    
    const calendarEnd = new Date(lastDay);
    const remainingDays = 6 - lastDay.getDay();
    calendarEnd.setDate(lastDay.getDate() + remainingDays);

    // Load expenses and income for the entire calendar period
    const [expenses, incomes] = await Promise.all([
      DatabaseExpenseService.getByDateRange(calendarStart, calendarEnd),
      DatabaseIncomeService.getByDateRange(calendarStart, calendarEnd)
    ]);

    // Group by date
    const expensesByDate: { [key: string]: number } = {};
    const incomesByDate: { [key: string]: number } = {};

    expenses.forEach(expense => {
      const dateKey = expense.date.toDateString();
      expensesByDate[dateKey] = (expensesByDate[dateKey] || 0) + expense.money;
    });

    incomes.forEach(income => {
      const dateKey = income.date.toDateString();
      incomesByDate[dateKey] = (incomesByDate[dateKey] || 0) + income.amount;
    });

    // Generate calendar data
    const days: DayData[] = [];
    const currentDate = new Date(calendarStart);
    const today = new Date();

    while (currentDate <= calendarEnd) {
      const dateKey = currentDate.toDateString();
      const expenses = expensesByDate[dateKey] || 0;
      const income = incomesByDate[dateKey] || 0;
      
      days.push({
        date: currentDate.getDate(),
        expenses,
        income,
        isCurrentMonth: currentDate.getMonth() === month,
        isToday: currentDate.toDateString() === today.toDateString(),
        hasData: expenses > 0 || income > 0
      });

      currentDate.setDate(currentDate.getDate() + 1);
    }

    setCalendarData(days);
  };

  const loadMonthlyData = async () => {
    const year = selectedDate.getFullYear();
    const months: MonthData[] = [];

    for (let month = 0; month < 12; month++) {
      const [monthExpenses, monthIncomes] = await Promise.all([
        DatabaseExpenseService.getByMonth(year, month),
        DatabaseIncomeService.getByMonth(year, month)
      ]);

      const expenses = monthExpenses.reduce((sum, expense) => sum + expense.money, 0);
      const income = monthIncomes.reduce((sum, income) => sum + income.amount, 0);

      months.push({
        month: new Date(year, month, 1).toLocaleDateString('en-US', { month: 'short' }),
        year,
        expenses,
        income,
        monthNumber: month
      });
    }

    setMonthlyData(months);
  };

  const loadYearlyData = async () => {
    const currentYear = new Date().getFullYear();
    const years: YearData[] = [];

    // Show last 5 years plus current year
    for (let i = 5; i >= 0; i--) {
      const year = currentYear - i;
      const [yearExpenses, yearIncomes] = await Promise.all([
        DatabaseExpenseService.getByYear(year),
        DatabaseIncomeService.getFiltered(year)
      ]);

      const expenses = yearExpenses.reduce((sum: number, expense: MonthlyExpense) => sum + expense.money, 0);
      const income = yearIncomes.reduce((sum: number, income: Income) => sum + income.amount, 0);

      years.push({
        year,
        expenses,
        income
      });
    }

    setYearlyData(years);
  };

  const handleDayPress = async (dayIndex: number) => {
    if (viewMode !== 'daily') return;

    const dayData = calendarData[dayIndex];
    if (!dayData.isCurrentMonth || !dayData.hasData) return;

    const year = selectedDate.getFullYear();
    const month = selectedDate.getMonth();
    const targetDate = new Date(year, month, dayData.date);
    
    const startOfDay = new Date(targetDate);
    startOfDay.setHours(0, 0, 0, 0);
    
    const endOfDay = new Date(targetDate);
    endOfDay.setHours(23, 59, 59, 999);

    const [dayExpenses, dayIncomes] = await Promise.all([
      DatabaseExpenseService.getByDateRange(startOfDay, endOfDay),
      DatabaseIncomeService.getByDateRange(startOfDay, endOfDay)
    ]);

    setSelectedDayData({
      expenses: dayExpenses,
      income: dayIncomes
    });
  };

  const navigateMonth = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    if (direction === 'prev') {
      newDate.setMonth(newDate.getMonth() - 1);
    } else {
      newDate.setMonth(newDate.getMonth() + 1);
    }
    setSelectedDate(newDate);
    setSelectedDayData(null);
  };

  const navigateYear = (direction: 'prev' | 'next') => {
    const newDate = new Date(selectedDate);
    if (direction === 'prev') {
      newDate.setFullYear(newDate.getFullYear() - 1);
    } else {
      newDate.setFullYear(newDate.getFullYear() + 1);
    }
    setSelectedDate(newDate);
  };

  const formatCurrency = (amount: number) => {
    return `₱${amount.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  };

  const renderViewModeSelector = () => (
    <View style={styles.viewModeSelector}>
      {(['daily', 'monthly', 'yearly'] as ViewMode[]).map((mode) => (
        <TouchableOpacity
          key={mode}
          style={[
            styles.viewModeButton,
            { backgroundColor: viewMode === mode ? tintColor : sectionBg }
          ]}
          onPress={() => setViewMode(mode)}
        >
          <Text style={[
            styles.viewModeText,
            { color: viewMode === mode ? 'white' : textColor }
          ]}>
            {mode.charAt(0).toUpperCase() + mode.slice(1)}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );

  const renderDailyView = () => (
    <View style={styles.calendarContainer}>
      <View style={styles.calendarHeader}>
        <TouchableOpacity onPress={() => navigateMonth('prev')}>
          <Ionicons name="chevron-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.calendarTitle, { color: textColor }]}>
          {selectedDate.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
        </Text>
        <TouchableOpacity onPress={() => navigateMonth('next')}>
          <Ionicons name="chevron-forward" size={24} color={textColor} />
        </TouchableOpacity>
      </View>

      <View style={styles.weekDaysHeader}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <Text key={day} style={[styles.weekDayText, { color: textColorLight }]}>
            {day}
          </Text>
        ))}
      </View>

      <View style={[styles.legend, { backgroundColor: sectionBg }]}>
        <View style={styles.legendItem}>
          <View style={[styles.legendIndicator, { backgroundColor: '#FF3B30' }]} />
          <Text style={[styles.legendText, { color: textColorLight }]}>Expenses</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendIndicator, { backgroundColor: '#34C759' }]} />
          <Text style={[styles.legendText, { color: textColorLight }]}>Income</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendIndicator, { backgroundColor: tintColor + '20' }]} />
          <Text style={[styles.legendText, { color: textColorLight }]}>Today</Text>
        </View>
      </View>

      <View style={styles.calendarGrid}>
        {calendarData.map((day, index) => (
          <TouchableOpacity
            key={index}
            style={[
              styles.dayCell,
              {
                backgroundColor: day.isToday ? tintColor + '20' : 'transparent',
                opacity: day.isCurrentMonth ? 1 : 0.3
              }
            ]}
            onPress={() => handleDayPress(index)}
          >
            <Text style={[
              styles.dayNumber,
              {
                color: day.isToday ? tintColor : textColor,
                fontWeight: day.isToday ? 'bold' : 'normal'
              }
            ]}>
              {day.date}
            </Text>
            {day.hasData && (
              <View style={styles.dayDataIndicator}>
                {day.expenses > 0 && (
                  <View style={[styles.expenseIndicator, { backgroundColor: '#FF3B30' }]} />
                )}
                {day.income > 0 && (
                  <View style={[styles.incomeIndicator, { backgroundColor: '#34C759' }]} />
                )}
              </View>
            )}
            {day.isCurrentMonth && day.hasData && (
              <Text style={[styles.dayAmount, { color: textColorLight }]}>
                ₱{(day.expenses + day.income).toLocaleString()}
              </Text>
            )}
          </TouchableOpacity>
        ))}
      </View>
    </View>
  );

  const renderMonthlyView = () => (
    <View style={styles.calendarContainer}>
      <View style={styles.calendarHeader}>
        <TouchableOpacity onPress={() => navigateYear('prev')}>
          <Ionicons name="chevron-back" size={24} color={textColor} />
        </TouchableOpacity>
        <Text style={[styles.calendarTitle, { color: textColor }]}>
          {selectedDate.getFullYear()}
        </Text>
        <TouchableOpacity onPress={() => navigateYear('next')}>
          <Ionicons name="chevron-forward" size={24} color={textColor} />
        </TouchableOpacity>
      </View>

      <View style={styles.monthGrid}>
        {monthlyData.map((month, index) => (
          <View key={index} style={[styles.monthCell, { backgroundColor: cardBg }]}>
            <Text style={[styles.monthName, { color: textColor }]}>
              {month.month}
            </Text>
            <Text style={[styles.monthExpenses, { color: '#FF3B30' }]}>
              {formatCurrency(month.expenses)}
            </Text>
            <Text style={[styles.monthIncome, { color: '#34C759' }]}>
              {formatCurrency(month.income)}
            </Text>
            <Text style={[styles.monthNet, { 
              color: (month.income - month.expenses) >= 0 ? '#34C759' : '#FF3B30' 
            }]}>
              Net: {formatCurrency(month.income - month.expenses)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderYearlyView = () => (
    <View style={styles.calendarContainer}>
      <Text style={[styles.sectionTitle, { color: textColor }]}>
        Yearly Overview
      </Text>

      <View style={styles.yearGrid}>
        {yearlyData.map((year, index) => (
          <View key={index} style={[styles.yearCell, { backgroundColor: cardBg }]}>
            <Text style={[styles.yearNumber, { color: textColor }]}>
              {year.year}
            </Text>
            <Text style={[styles.yearExpenses, { color: '#FF3B30' }]}>
              Expenses: {formatCurrency(year.expenses)}
            </Text>
            <Text style={[styles.yearIncome, { color: '#34C759' }]}>
              Income: {formatCurrency(year.income)}
            </Text>
            <Text style={[styles.yearNet, { 
              color: (year.income - year.expenses) >= 0 ? '#34C759' : '#FF3B30' 
            }]}>
              Net: {formatCurrency(year.income - year.expenses)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  const renderDayDetails = () => {
    if (!selectedDayData) return null;

    return (
      <View style={[styles.dayDetailsContainer, { backgroundColor: cardBg }]}>
        <View style={styles.dayDetailsHeader}>
          <Text style={[styles.dayDetailsTitle, { color: textColor }]}>
            Day Details
          </Text>
          <TouchableOpacity onPress={() => setSelectedDayData(null)}>
            <Ionicons name="close" size={24} color={textColor} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.dayDetailsList}>
          {selectedDayData.expenses.length > 0 && (
            <View style={styles.dayDetailsSection}>
              <Text style={[styles.dayDetailsSectionTitle, { color: '#FF3B30' }]}>
                Expenses ({selectedDayData.expenses.length})
              </Text>
              {selectedDayData.expenses.map((expense, index) => (
                <View key={index} style={styles.dayDetailsItem}>
                  <Text style={[styles.dayDetailsItemDescription, { color: textColor }]}>
                    {expense.description}
                  </Text>
                  <Text style={[styles.dayDetailsItemAmount, { color: '#FF3B30' }]}>
                    -{formatCurrency(expense.money)}
                  </Text>
                </View>
              ))}
            </View>
          )}

          {selectedDayData.income.length > 0 && (
            <View style={styles.dayDetailsSection}>
              <Text style={[styles.dayDetailsSectionTitle, { color: '#34C759' }]}>
                Income ({selectedDayData.income.length})
              </Text>
              {selectedDayData.income.map((income, index) => (
                <View key={index} style={styles.dayDetailsItem}>
                  <Text style={[styles.dayDetailsItemDescription, { color: textColor }]}>
                    {income.information}
                  </Text>
                  <Text style={[styles.dayDetailsItemAmount, { color: '#34C759' }]}>
                    +{formatCurrency(income.amount)}
                  </Text>
                </View>
              ))}
            </View>
          )}
        </ScrollView>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, { backgroundColor }]}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={tintColor} />
          <Text style={[styles.loadingText, { color: textColor }]}>
            Loading calendar data...
          </Text>
        </View>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: textColor }]}>Expense Calendar</Text>
        <Text style={[styles.subtitle, { color: textColorLight }]}>
          Track your finances by date
        </Text>
      </View>

      {renderViewModeSelector()}

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {viewMode === 'daily' && renderDailyView()}
        {viewMode === 'monthly' && renderMonthlyView()}
        {viewMode === 'yearly' && renderYearlyView()}
      </ScrollView>

      {renderDayDetails()}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingBottom: 10,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 16,
    marginTop: 4,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
  },
  viewModeSelector: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 16,
    borderRadius: 12,
    overflow: 'hidden',
  },
  viewModeButton: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  viewModeText: {
    fontSize: 16,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
  calendarContainer: {
    margin: 16,
  },
  calendarHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  calendarTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  weekDaysHeader: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  weekDayText: {
    width: DAY_WIDTH,
    textAlign: 'center',
    fontSize: 14,
    fontWeight: '600',
  },
  legend: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  legendIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  legendText: {
    fontSize: 12,
  },
  calendarGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  dayCell: {
    width: DAY_WIDTH,
    height: 60,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 8,
    margin: 1,
  },
  dayNumber: {
    fontSize: 16,
    fontWeight: '500',
  },
  dayDataIndicator: {
    flexDirection: 'row',
    marginTop: 2,
  },
  expenseIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 1,
  },
  incomeIndicator: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginHorizontal: 1,
  },
  dayAmount: {
    fontSize: 10,
    marginTop: 2,
  },
  monthGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  monthCell: {
    width: (width - 48) / 2,
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
  },
  monthName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  monthExpenses: {
    fontSize: 14,
    marginBottom: 4,
  },
  monthIncome: {
    fontSize: 14,
    marginBottom: 4,
  },
  monthNet: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  yearGrid: {
    flexDirection: 'column',
  },
  yearCell: {
    padding: 20,
    marginBottom: 12,
    borderRadius: 12,
  },
  yearNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  yearExpenses: {
    fontSize: 16,
    marginBottom: 4,
  },
  yearIncome: {
    fontSize: 16,
    marginBottom: 4,
  },
  yearNet: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  dayDetailsContainer: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '50%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 16,
  },
  dayDetailsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  dayDetailsTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  dayDetailsList: {
    flex: 1,
  },
  dayDetailsSection: {
    marginBottom: 20,
  },
  dayDetailsSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  dayDetailsItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: 'rgba(0,0,0,0.1)',
  },
  dayDetailsItemDescription: {
    flex: 1,
    fontSize: 14,
  },
  dayDetailsItemAmount: {
    fontSize: 14,
    fontWeight: 'bold',
  },
});
