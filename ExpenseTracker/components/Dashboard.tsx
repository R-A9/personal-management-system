import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Dimensions,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { AnalyticsService, IncomeService } from '@/services/expenseService';
import { ExpenseSummary } from '@/types/expense';
import { useThemeColor } from '@/hooks/useThemeColor';

const { width: screenWidth } = Dimensions.get('window');

// Currency formatting helper
const formatAmount = (amount: number, currency: string = 'USD') => {
  const currencySymbols: { [key: string]: string } = {
    'USD': '$',
    'EUR': '€',
    'GBP': '£',
    'PLN': 'zł',
    'CAD': 'CA$',
    'AUD': 'A$',
    'PHP': '₱'
  };
  
  const symbol = currencySymbols[currency] || currency + ' ';
  return `${symbol}${amount.toFixed(2)}`;
};

// Get primary currency from income data
const getPrimaryCurrency = async (): Promise<string> => {
  try {
    const incomes = await IncomeService.getAll();
    const activeCurrencies = incomes
      .filter(income => !income.deleted)
      .map(income => income.currency);
    
    if (activeCurrencies.length === 0) return 'USD';
    
    // Find most common currency
    const currencyCount: { [key: string]: number } = {};
    activeCurrencies.forEach(currency => {
      currencyCount[currency] = (currencyCount[currency] || 0) + 1;
    });
    
    return Object.keys(currencyCount).reduce((a, b) => 
      currencyCount[a] > currencyCount[b] ? a : b
    );
  } catch (error) {
    return 'USD';
  }
};

// Get source-specific styling
const getSourceStyling = (source: string): { color: string; icon: string } => {
  const sourceStyles: { [key: string]: { color: string; icon: string } } = {
    'GCash': { color: '#007DFE', icon: 'phone-portrait' }, // GCash blue
    'PayPal': { color: '#0070BA', icon: 'card' }, // PayPal blue
    'Cash Allowance': { color: '#FF9500', icon: 'wallet' }, // Orange for allowance
  };
  
  return sourceStyles[source] || { color: '#34C759', icon: 'cash' }; // Default green
};

// Simple Bar Chart Component
const BarChart = ({ data, height = 200, textColor, currency = 'USD' }: { data: { label: string; value: number; color: string }[]; height?: number; textColor: string; currency?: string }) => {
  const maxValue = Math.max(...data.map(item => item.value));

  return (
    <View style={[styles.chartContainer, { height }]}>
      <View style={styles.barsContainer}>
        {data.map((item, index) => (
          <View key={index} style={styles.barWrapper}>
            <View
              style={[
                styles.bar,
                {
                  height: maxValue > 0 ? (item.value / maxValue) * (height - 40) : 0,
                  backgroundColor: item.color,
                },
              ]}
            />
            <Text style={[styles.barLabel, { color: textColor }]} numberOfLines={1}>
              {item.label}
            </Text>
            <Text style={[styles.barValue, { color: textColor }]}>
              {formatAmount(item.value, currency).replace('.00', '')}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
};

// Simple Pie Chart Component (using bars for simplicity)
const CategoryChart = ({ data, textColor, textColorLight }: { data: { [key: string]: number }; textColor: string; textColorLight: string }) => {
  const colors = ['#FF6B6B', '#4ECDC4', '#45B7D1', '#96CEB4', '#FFEAA7', '#DDA0DD'];
  
  const total = Object.values(data).reduce((sum, value) => sum + value, 0);
  const sortedData = Object.entries(data)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 6); // Show top 6 categories

  if (total === 0) {
    return (
      <View style={styles.emptyChart}>
        <Text style={[styles.emptyChartText, { color: textColor }]}>
          No expense data to display
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.categoryChart}>
      {sortedData.map(([category, amount], index) => {
        const percentage = (amount / total) * 100;
        return (
          <View key={category} style={styles.categoryItem}>
            <View style={styles.categoryInfo}>
              <View
                style={[
                  styles.categoryColor,
                  { backgroundColor: colors[index % colors.length] },
                ]}
              />
              <Text style={[styles.categoryName, { color: textColor }]}>
                {category.charAt(0).toUpperCase() + category.slice(1).replace('_', ' ')}
              </Text>
            </View>
            <View style={styles.categoryValue}>
              <Text style={[styles.categoryAmount, { color: textColor }]}>
                ${amount.toFixed(2)}
              </Text>
              <Text style={[styles.categoryPercentage, { color: textColorLight }]}>
                {percentage.toFixed(1)}%
              </Text>
            </View>
          </View>
        );
      })}
    </View>
  );
};

// Summary Card Component
const SummaryCard = ({ 
  title, 
  amount, 
  icon, 
  color, 
  isPositive,
  textColor,
  textColorLight,
  cardBg,
  currency = 'USD'
}: { 
  title: string; 
  amount: number; 
  icon: string; 
  color: string;
  isPositive?: boolean;
  textColor: string;
  textColorLight: string;
  cardBg: string;
  currency?: string;
}) => {
  return (
    <View style={[styles.summaryCard, { backgroundColor: cardBg }]}>
      <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
        <Ionicons name={icon as any} size={24} color={color} />
      </View>
      <View style={styles.cardContent}>
        <Text style={[styles.cardTitle, { color: textColorLight }]}>{title}</Text>
        <Text style={[
          styles.cardAmount, 
          { 
            color: isPositive !== undefined 
              ? (isPositive ? '#34C759' : amount < 0 ? '#FF3B30' : textColor)
              : textColor 
          }
        ]}>
          {formatAmount(Math.abs(amount), currency)}
        </Text>
      </View>
    </View>
  );
};

export default function Dashboard() {
  const [summary, setSummary] = useState<ExpenseSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [primaryCurrency, setPrimaryCurrency] = useState('USD');
  const [showWeeklyView, setShowWeeklyView] = useState(false);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');
  const cardBg = useThemeColor({ light: '#F8F9FA', dark: '#1C1C1E' }, 'background');
  const sectionBg = useThemeColor({ light: '#F8F9FA', dark: '#1C1C1E' }, 'background');

  // Pre-calculate color variations to avoid string concatenation issues
  // Create color variations using proper opacity values
  const getColorWithOpacity = (color: string, opacity: string) => {
    // Remove any existing opacity and add new one
    const baseColor = color.length === 7 ? color : color.substring(0, 7);
    return baseColor + opacity;
  };

  // Pre-calculate color variations with proper opacity
  const textColorLight = getColorWithOpacity(textColor, '80');

  useFocusEffect(
    React.useCallback(() => {
      loadSummary();
    }, [])
  );

  // Also refresh when component mounts or updates
  useEffect(() => {
    loadSummary();
  }, []);

  const loadSummary = async () => {
    try {
      setLoading(true);
      const [summaryData, currency] = await Promise.all([
        AnalyticsService.getExpenseSummary(),
        getPrimaryCurrency()
      ]);
      setSummary(summaryData);
      setPrimaryCurrency(currency);
    } catch (error) {
      console.error('Error loading summary:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor }]}>
        <Text style={[styles.loadingText, { color: textColor }]}>Loading dashboard...</Text>
      </View>
    );
  }

  if (!summary) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor }]}>
        <Text style={[styles.errorText, { color: textColor }]}>Failed to load dashboard</Text>
      </View>
    );
  }

  const trendData = showWeeklyView 
    ? summary.weeklyTrend.map((item, index) => ({
        label: item.dayName.substring(0, 3), // Show first 3 letters (Mon, Tue, etc.)
        value: item.expenses,
        color: index % 2 === 0 ? tintColor : tintColor,
      }))
    : summary.monthlyTrend.map((item, index) => ({
        label: item.month.split(' ')[0], // Show only month abbreviation
        value: item.expenses,
        color: index % 2 === 0 ? tintColor : tintColor,
      }));

  return (
    <ScrollView style={[styles.container, { backgroundColor }]}>
      <View style={styles.header}>
        <View style={styles.headerContent}>
          <Text style={[styles.title, { color: textColor }]}>Dashboard</Text>
          <Text style={[styles.subtitle, { color: textColorLight }]}>
            Financial Overview
          </Text>
        </View>
        <TouchableOpacity 
          onPress={loadSummary}
          style={styles.refreshButton}
        >
          <Ionicons name="refresh" size={20} color={textColor} />
        </TouchableOpacity>
      </View>

      {/* Account Balances */}
      {Object.keys(summary.incomeBySource).length > 0 && (
        <View style={styles.incomeSourcesContainer}>
          <Text style={[styles.sectionTitle, { color: textColor, marginBottom: 16 }]}>
            Account Balances
          </Text>
          {Object.entries(summary.incomeBySource)
            .filter(([_, amount]) => amount !== 0) // Show accounts with non-zero balances
            .map(([source, amount]) => {
              const { color, icon } = getSourceStyling(source);
              const isPositive = amount >= 0;
              const displayColor = isPositive ? color : '#FF3B30'; // Red for negative balances
              return (
                <View key={source} style={styles.incomeSourceCard}>
                  <SummaryCard
                    title={source}
                    amount={Math.abs(amount)} // Show absolute value
                    icon={icon}
                    color={displayColor}
                    isPositive={isPositive}
                    textColor={textColor}
                    textColorLight={textColorLight}
                    cardBg={cardBg}
                    currency={primaryCurrency}
                  />
                </View>
              );
            })}
        </View>
      )}

      {/* Total Expenses Card - Full Width */}
      <View style={styles.expenseContainer}>
        <SummaryCard
          title="Total Expenses"
          amount={summary.totalExpenses}
          icon="trending-down"
          color="#FF3B30"
          isPositive={false}
          textColor={textColor}
          textColorLight={textColorLight}
          cardBg={cardBg}
          currency={primaryCurrency}
        />
      </View>

      {/* VAT Card - Full Width */}
      <View style={styles.vatContainer}>
        <SummaryCard
          title="Total VAT Paid"
          amount={summary.totalVATPaid}
          icon="receipt"
          color="#FF9500"
          isPositive={false}
          textColor={textColor}
          textColorLight={textColorLight}
          cardBg={cardBg}
          currency={primaryCurrency}
        />
      </View>

      {/* Philippine Digital Goods Taxation */}
      {summary.digitalGoodsExpenses > 0 && (
        <>
          <Text style={[styles.sectionTitle, { color: textColor, marginTop: 24, marginBottom: 16 }]}>
            🇵🇭 Philippine Digital Goods Taxation
          </Text>
          
          <View style={styles.summaryRow}>
            <View style={styles.summaryCard}>
              <SummaryCard
                title="Digital Goods Expenses"
                amount={summary.digitalGoodsExpenses}
                icon="phone-portrait"
                color="#007AFF"
                isPositive={false}
                textColor={textColor}
                textColorLight={textColorLight}
                cardBg={cardBg}
                currency="PHP"
              />
            </View>
            {summary.totalWithholdingTax > 0 && (
              <View style={styles.summaryCard}>
                <SummaryCard
                  title="Withholding Tax (5%)"
                  amount={summary.totalWithholdingTax}
                  icon="document-text"
                  color="#FF6B6B"
                  isPositive={false}
                  textColor={textColor}
                  textColorLight={textColorLight}
                  cardBg={cardBg}
                  currency="PHP"
                />
              </View>
            )}
          </View>

          <View style={styles.vatContainer}>
            <SummaryCard
              title="Total Tax Burden (VAT + Withholding)"
              amount={summary.totalTaxBurden}
              icon="calculator"
              color="#DC3545"
              isPositive={false}
              textColor={textColor}
              textColorLight={textColorLight}
              cardBg={cardBg}
              currency={primaryCurrency}
            />
          </View>
        </>
      )}

      {/* Balance Card - Full Width */}
      <View style={styles.balanceContainer}>
        <View style={[styles.balanceCard, { backgroundColor: summary.balance >= 0 ? '#34C759' : '#FF3B30' }]}>
          <Ionicons 
            name={summary.balance >= 0 ? "checkmark-circle" : "alert-circle"} 
            size={32} 
            color="white" 
          />
          <View style={styles.balanceContent}>
            <Text style={styles.balanceTitle}>Balance</Text>
            <Text style={styles.balanceAmount}>
              {formatAmount(Math.abs(summary.balance), primaryCurrency)}
            </Text>
            <Text style={styles.balanceStatus}>
              {summary.balance >= 0 ? 'Surplus' : 'Deficit'}
            </Text>
          </View>
        </View>
      </View>

      {/* Monthly/Weekly Trend Chart */}
      <View style={[styles.section, { backgroundColor: sectionBg }]}>
        <View style={styles.sectionHeader}>
          <Text style={[styles.sectionTitle, { color: textColor }]}>
            {showWeeklyView ? 'Weekly Expenses (Last 4 weeks)' : 'Monthly Expenses (Last 6 months)'}
          </Text>
          <TouchableOpacity
            style={[styles.toggleButton, { backgroundColor: tintColor }]}
            onPress={() => setShowWeeklyView(!showWeeklyView)}
          >
            <Text style={[styles.toggleButtonText, { 
              color: tintColor === '#fff' || tintColor === '#ffffff' ? '#000' : 'white' 
            }]}>
              {showWeeklyView ? 'Monthly' : 'Weekly'}
            </Text>
          </TouchableOpacity>
        </View>
        {trendData.length > 0 ? (
          <BarChart data={trendData} height={180} textColor={textColor} currency={primaryCurrency} />
        ) : (
          <View style={styles.emptyChart}>
            <Text style={[styles.emptyChartText, { color: textColor }]}>
              No {showWeeklyView ? 'weekly' : 'monthly'} data available
            </Text>
          </View>
        )}
      </View>

      {/* Expenses by Category */}
      <View style={[styles.section, { backgroundColor: sectionBg }]}>
        <Text style={[styles.sectionTitle, { color: textColor }]}>
          Expenses by Category
        </Text>
        <CategoryChart data={summary.expensesByCategory} textColor={textColor} textColorLight={textColorLight} />
      </View>

      {/* Quick Stats */}
      <View style={[styles.section, { backgroundColor: sectionBg }]}>
        <Text style={[styles.sectionTitle, { color: textColor }]}>
          Quick Stats
        </Text>
        <View style={styles.statsGrid}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: tintColor }]}>
              {Object.keys(summary.expensesByCategory).length}
            </Text>
            <Text style={[styles.statLabel, { color: textColorLight }]}>
              Categories Used
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: tintColor }]}>
              {summary.totalExpenses > 0 ? formatAmount(summary.totalExpenses / Object.keys(summary.expensesByCategory).length || 1, primaryCurrency).replace('.00', '') : formatAmount(0, primaryCurrency).replace('.00', '')}
            </Text>
            <Text style={[styles.statLabel, { color: textColorLight }]}>
              Avg per Category
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 16,
  },
  centered: {
    justifyContent: 'center',
    alignItems: 'center',
  },
  header: {
    paddingVertical: 24,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  headerContent: {
    flex: 1,
  },
  refreshButton: {
    padding: 8,
    marginTop: 4,
  },
  title: {
    fontSize: 32,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
  },
  summaryGrid: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 24,
  },
  incomeSourcesContainer: {
    marginBottom: 32,
    paddingBottom: 16,
  },
  incomeSourceCard: {
    marginBottom: 16,
  },
  summaryCard: {
    flex: 1,
    flexDirection: 'row',
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
    minHeight: 80,
  },
  iconContainer: {
    width: 52,
    height: 52,
    borderRadius: 26,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 16,
  },
  cardContent: {
    flex: 1,
    justifyContent: 'center',
  },
  cardTitle: {
    fontSize: 12,
    fontWeight: '500',
    marginBottom: 6,
    lineHeight: 16,
  },
  cardAmount: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 22,
  },
  balanceCard: {
    flex: 1,
    flexDirection: 'row',
    padding: 24,
    borderRadius: 16,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 4,
    minHeight: 80,
  },
  balanceContainer: {
    marginBottom: 24,
  },
  expenseContainer: {
    marginTop: 16,
    marginBottom: 24,
    zIndex: 1,
  },
  vatContainer: {
    marginBottom: 24,
    zIndex: 1,
  },
  balanceContent: {
    marginLeft: 20,
    flex: 1,
  },
  balanceTitle: {
    color: 'white',
    fontSize: 14,
    fontWeight: '500',
    opacity: 0.9,
    lineHeight: 18,
    marginBottom: 2,
  },
  balanceAmount: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    marginVertical: 4,
    lineHeight: 28,
  },
  balanceStatus: {
    color: 'white',
    fontSize: 12,
    opacity: 0.8,
    lineHeight: 16,
    marginTop: 2,
  },
  section: {
    marginBottom: 24,
    padding: 20,
    borderRadius: 16,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 1,
    },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    lineHeight: 24,
    flex: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  toggleButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    minWidth: 80,
  },
  toggleButtonText: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
  },
  chartContainer: {
    width: '100%',
  },
  barsContainer: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-around',
    height: '100%',
    paddingTop: 20,
  },
  barWrapper: {
    alignItems: 'center',
    flex: 1,
    marginHorizontal: 2,
  },
  bar: {
    width: '80%',
    borderRadius: 4,
    marginBottom: 8,
  },
  barLabel: {
    fontSize: 10,
    textAlign: 'center',
    marginBottom: 2,
  },
  barValue: {
    fontSize: 10,
    fontWeight: '500',
    textAlign: 'center',
  },
  categoryChart: {
    gap: 16,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  categoryInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  categoryColor: {
    width: 14,
    height: 14,
    borderRadius: 7,
    marginRight: 16,
  },
  categoryName: {
    fontSize: 14,
    fontWeight: '500',
    lineHeight: 20,
  },
  categoryValue: {
    alignItems: 'flex-end',
  },
  categoryAmount: {
    fontSize: 14,
    fontWeight: '600',
    lineHeight: 18,
  },
  categoryPercentage: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    gap: 32,
    justifyContent: 'center',
  },
  statItem: {
    alignItems: 'center',
    minWidth: 80,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 6,
    lineHeight: 28,
  },
  statLabel: {
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  emptyChart: {
    height: 100,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyChartText: {
    fontSize: 14,
    fontStyle: 'italic',
  },
  loadingText: {
    fontSize: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#FF3B30',
  },
});
