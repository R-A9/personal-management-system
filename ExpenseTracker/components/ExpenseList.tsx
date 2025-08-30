import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
  TextInput,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { MonthlyExpensesService, ExpenseCategoriesService } from '@/services/expenseService';
import { 
  MonthlyExpense, 
  ExpenseCategory, 
  VAT_RATE, 
  VAT_PERCENTAGE, 
  calculateVATFromTotal, 
  calculateNetFromTotal, 
  calculatePhilippineTaxation,
  calculateTotalTaxBurden,
  PHILIPPINE_DIGITAL_GOODS_CATEGORIES,
  DEFAULT_PAYMENT_METHODS, 
  DEFAULT_EXPENSE_CURRENCIES 
} from '@/types/expense';
import { useThemeColor } from '@/hooks/useThemeColor';

// Helper functions for category styling
const getCategoryIcon = (categoryValue: string): any => {
  const iconMap: { [key: string]: any } = {
    'food': 'restaurant',
    'online_shopping': 'bag',
    'domestic': 'home',
    'travels': 'airplane',
    'personal': 'person',
    'monthly_payments': 'card',
    'software': 'code-slash',
    'digital_services': 'globe',
    'online_subscriptions': 'refresh',
    'digital_content': 'play',
    'cloud_services': 'cloud',
    'online_courses': 'school',
    'digital_marketing': 'trending-up',
    'web_hosting': 'server',
    'app_purchases': 'phone-portrait',
    'digital_downloads': 'download',
  };
  return iconMap[categoryValue] || 'ellipse';
};

const getCategoryColor = (categoryValue: string): string => {
  const colorMap: { [key: string]: string } = {
    'food': '#FF6B6B',
    'online_shopping': '#4ECDC4',
    'domestic': '#45B7D1',
    'travels': '#96CEB4',
    'personal': '#FFEAA7',
    'monthly_payments': '#DDA0DD',
    'software': '#007AFF',
    'digital_services': '#007AFF',
    'online_subscriptions': '#007AFF',
    'digital_content': '#007AFF',
    'cloud_services': '#007AFF',
    'online_courses': '#007AFF',
    'digital_marketing': '#007AFF',
    'web_hosting': '#007AFF',
    'app_purchases': '#007AFF',
    'digital_downloads': '#007AFF',
  };
  return colorMap[categoryValue] || '#999999';
};

interface AddExpenseModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (expense: Omit<MonthlyExpense, 'id'>) => void;
  categories: ExpenseCategory[];
  editingExpense?: MonthlyExpense;
}

const AddExpenseModal: React.FC<AddExpenseModalProps> = ({
  visible,
  onClose,
  onSave,
  categories,
  editingExpense,
}) => {
  const [amount, setAmount] = useState('');
  const [description, setDescription] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<ExpenseCategory | null>(null);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>('');
  const [selectedCurrency, setSelectedCurrency] = useState<string>('USD');
  const [date, setDate] = useState(new Date());

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  
  // Create color variations using proper opacity values
  const getColorWithOpacity = (color: string, opacity: string) => {
    // Remove any existing opacity and add new one
    const baseColor = color.length === 7 ? color : color.substring(0, 7);
    return baseColor + opacity;
  };

  // Pre-calculate color variations with proper opacity
  const placeholderColor = getColorWithOpacity(textColor, '80');  useEffect(() => {
    if (editingExpense) {
      setAmount(editingExpense.money.toString());
      setDescription(editingExpense.description);
      setSelectedCategory(editingExpense.type);
      setSelectedPaymentMethod(editingExpense.paymentMethod || '');
      setSelectedCurrency(editingExpense.currency || 'USD');
      setDate(editingExpense.date);
    } else {
      resetForm();
    }
  }, [editingExpense, visible]);

  const resetForm = () => {
    setAmount('');
    setDescription('');
    setSelectedCategory(null);
    setSelectedPaymentMethod('');
    setSelectedCurrency('USD');
    setDate(new Date());
  };

  const handleSave = () => {
    if (!amount || !selectedCategory || !selectedPaymentMethod || !selectedCurrency) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const totalAmount = parseFloat(amount); // User enters total amount (VAT included)

    // Calculate Philippine taxation for digital goods
    const philippineTaxation = calculatePhilippineTaxation(
      totalAmount, 
      selectedCategory.value, 
      selectedCurrency
    );

    const expense = {
      money: totalAmount, // Save the total amount as entered
      description,
      type: selectedCategory,
      paymentMethod: selectedPaymentMethod,
      currency: selectedCurrency,
      date,
      deleted: false,
      includeVAT: true, // Always true now
      philippineTaxation, // Store Philippine taxation details
    };

    onSave(expense);
    resetForm();
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={[styles.modalContainer, { backgroundColor }]}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#007AFF" />
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: textColor }]}>
            {editingExpense ? 'Edit Expense' : 'Add Expense'}
          </Text>
          <TouchableOpacity onPress={handleSave}>
            <Text style={styles.saveButton}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Total Amount</Text>
            <TextInput
              style={[styles.input, { color: textColor, borderColor: textColor }]}
              value={amount}
              onChangeText={setAmount}
              placeholder="Enter total amount"
              keyboardType="numeric"
              placeholderTextColor={placeholderColor}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Description</Text>
            <TextInput
              style={[styles.input, { color: textColor, borderColor: textColor }]}
              value={description}
              onChangeText={setDescription}
              placeholder="Enter description"
              placeholderTextColor={placeholderColor}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Tax Information</Text>
            {amount && (
              <View style={[
                styles.vatInfo, 
                { backgroundColor: backgroundColor === '#000000' ? '#2C2C2E' : '#F8F9FA' }
              ]}>
                <Text style={[
                  styles.vatText, 
                  { 
                    color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000',
                    fontWeight: 'bold' 
                  }
                ]}>
                  Total Amount: {selectedCurrency === 'PHP' ? '₱' : '$'}{parseFloat(amount || '0').toFixed(2)}
                </Text>
                <Text style={[
                  styles.vatText, 
                  { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' }
                ]}>
                  Net Amount: {selectedCurrency === 'PHP' ? '₱' : '$'}{calculateNetFromTotal(parseFloat(amount || '0')).toFixed(2)}
                </Text>
                <Text style={[
                  styles.vatText, 
                  { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' }
                ]}>
                  VAT ({VAT_PERCENTAGE}%): {selectedCurrency === 'PHP' ? '₱' : '$'}{calculateVATFromTotal(parseFloat(amount || '0')).toFixed(2)}
                </Text>
                {/* Philippine Digital Goods Taxation */}
                {selectedCategory && selectedCurrency === 'PHP' && PHILIPPINE_DIGITAL_GOODS_CATEGORIES.includes(selectedCategory.value) && (
                  <>
                    <View style={[styles.taxSeparator, { borderTopColor: backgroundColor === '#000000' ? '#444' : '#E0E0E0' }]} />
                    <Text style={[
                      styles.vatText, 
                      { 
                        color: backgroundColor === '#000000' ? '#FF9F0A' : '#007AFF',
                        fontWeight: 'bold' 
                      }
                    ]}>
                      🇵🇭 Philippine Digital Goods Tax
                    </Text>
                    {(() => {
                      const taxation = calculatePhilippineTaxation(parseFloat(amount || '0'), selectedCategory.value, selectedCurrency);
                      return (
                        <>
                          {taxation.withholdingTax > 0 && (
                            <Text style={[
                              styles.vatText, 
                              { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' }
                            ]}>
                              Withholding Tax (5%): ₱{taxation.withholdingTax.toFixed(2)}
                            </Text>
                          )}
                          <Text style={[
                            styles.vatText, 
                            { 
                              color: backgroundColor === '#000000' ? '#FF6B6B' : '#DC3545',
                              fontWeight: 'bold' 
                            }
                          ]}>
                            Total Tax Burden: ₱{(taxation.vat + taxation.withholdingTax).toFixed(2)}
                          </Text>
                          <Text style={[
                            styles.vatText, 
                            { 
                              color: backgroundColor === '#000000' ? '#4ECDC4' : '#28A745',
                              fontSize: 12 
                            }
                          ]}>
                            Net After All Taxes: ₱{(parseFloat(amount || '0') - taxation.vat - taxation.withholdingTax).toFixed(2)}
                          </Text>
                        </>
                      );
                    })()}
                  </>
                )}
              </View>
            )}
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Category *</Text>
            
            {/* Core Categories Section */}
            <View style={styles.categorySection}>
              <Text style={[styles.sectionHeader, { color: textColor }]}>Essential Categories</Text>
              <View style={styles.categoryGrid}>
                {categories.filter(cat => !cat.deleted && parseInt(cat.id) <= 6).map((item) => {
                  const categoryIcon = getCategoryIcon(item.value);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.categoryCard,
                        { backgroundColor: backgroundColor === '#000000' ? '#2C2C2E' : '#F8F9FA' },
                        selectedCategory?.id === item.id && [
                          styles.selectedCategoryCard,
                          { borderColor: getCategoryColor(item.value) }
                        ],
                      ]}
                      onPress={() => setSelectedCategory(item)}
                    >
                      <View style={[styles.categoryIconContainer, { backgroundColor: getCategoryColor(item.value) + '20' }]}>
                        <Ionicons name={categoryIcon} size={20} color={getCategoryColor(item.value)} />
                      </View>
                      <Text style={[
                        styles.categoryCardText, 
                        { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' },
                        selectedCategory?.id === item.id && { fontWeight: '600' }
                      ]}>
                        {item.name}
                      </Text>
                      {selectedCategory?.id === item.id && (
                        <View style={styles.checkmarkContainer}>
                          <Ionicons name="checkmark-circle" size={18} color={getCategoryColor(item.value)} />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>

            {/* Digital Goods Categories Section */}
            <View style={styles.categorySection}>
              <Text style={[styles.sectionHeader, { color: textColor }]}>
                🇵🇭 Digital Goods & Services
              </Text>
              <Text style={[styles.sectionSubtext, { color: textColor + '80' }]}>
                Subject to Philippine taxation when paid in PHP
              </Text>
              <View style={styles.categoryGrid}>
                {categories.filter(cat => !cat.deleted && parseInt(cat.id) > 6).map((item) => {
                  const categoryIcon = getCategoryIcon(item.value);
                  return (
                    <TouchableOpacity
                      key={item.id}
                      style={[
                        styles.categoryCard,
                        styles.digitalCategoryCard,
                        { backgroundColor: backgroundColor === '#000000' ? '#1A1A2E' : '#F0F8FF' },
                        selectedCategory?.id === item.id && [
                          styles.selectedCategoryCard,
                          { borderColor: '#007AFF' }
                        ],
                      ]}
                      onPress={() => setSelectedCategory(item)}
                    >
                      <View style={[styles.categoryIconContainer, { backgroundColor: '#007AFF20' }]}>
                        <Ionicons name={categoryIcon} size={20} color="#007AFF" />
                      </View>
                      <Text style={[
                        styles.categoryCardText, 
                        { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' },
                        selectedCategory?.id === item.id && { fontWeight: '600' }
                      ]}>
                        {item.name}
                      </Text>
                      {selectedCategory?.id === item.id && (
                        <View style={styles.checkmarkContainer}>
                          <Ionicons name="checkmark-circle" size={18} color="#007AFF" />
                        </View>
                      )}
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Payment Method *</Text>
            <View style={styles.categoriesContainer}>
              {DEFAULT_PAYMENT_METHODS.map((method) => (
                <TouchableOpacity
                  key={method}
                  style={[
                    styles.categoryItem,
                    { backgroundColor: backgroundColor === '#000000' ? '#2C2C2E' : '#F8F9FA' },
                    selectedPaymentMethod === method && styles.selectedCategory,
                  ]}
                  onPress={() => setSelectedPaymentMethod(method)}
                >
                  <Text style={[
                    styles.categoryText, 
                    { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' }
                  ]}>
                    {method}
                  </Text>
                  {selectedPaymentMethod === method && (
                    <Ionicons name="checkmark" size={20} color="#007AFF" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Currency *</Text>
            <View style={styles.categoriesContainer}>
              {DEFAULT_EXPENSE_CURRENCIES.map((currency) => (
                <TouchableOpacity
                  key={currency}
                  style={[
                    styles.categoryItem,
                    { backgroundColor: backgroundColor === '#000000' ? '#2C2C2E' : '#F8F9FA' },
                    selectedCurrency === currency && styles.selectedCategory,
                  ]}
                  onPress={() => setSelectedCurrency(currency)}
                >
                  <Text style={[
                    styles.categoryText, 
                    { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' }
                  ]}>
                    {currency} {currency === 'PHP' ? '(₱)' : '($)'}
                  </Text>
                  {selectedCurrency === currency && (
                    <Ionicons name="checkmark" size={20} color="#007AFF" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

export default function ExpenseList() {
  const [expenses, setExpenses] = useState<MonthlyExpense[]>([]);
  const [categories, setCategories] = useState<ExpenseCategory[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingExpense, setEditingExpense] = useState<MonthlyExpense | undefined>();
  const [loading, setLoading] = useState(true);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');

  // Create color variations using proper opacity values
  const getColorWithOpacity = (color: string, opacity: string) => {
    // Remove any existing opacity and add new one
    const baseColor = color.length === 7 ? color : color.substring(0, 7);
    return baseColor + opacity;
  };
  
  const textColorLight = getColorWithOpacity(textColor, '80');
  const textColorExtraLight = getColorWithOpacity(textColor, '60'); 
  const textColorVeryLight = getColorWithOpacity(textColor, '40');
  const textColorBorder = getColorWithOpacity(textColor, '20');

  useFocusEffect(
    React.useCallback(() => {
      loadData();
    }, [])
  );

  const loadData = async () => {
    try {
      setLoading(true);
      
      // Force reset categories to ensure we have all categories including digital goods
      await ExpenseCategoriesService.forceReset();
      
      const [expensesData, categoriesData] = await Promise.all([
        MonthlyExpensesService.getAll(),
        ExpenseCategoriesService.getAll(),
      ]);
      
      setExpenses(expensesData.filter(exp => !exp.deleted).sort((a, b) => b.date.getTime() - a.date.getTime()));
      setCategories(categoriesData);
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load expenses');
    } finally {
      setLoading(false);
    }
  };

  const handleAddExpense = async (expenseData: Omit<MonthlyExpense, 'id'>) => {
    try {
      if (editingExpense) {
        await MonthlyExpensesService.update(editingExpense.id, expenseData);
      } else {
        await MonthlyExpensesService.create(expenseData);
      }
      loadData();
      setEditingExpense(undefined);
    } catch (error) {
      console.error('Error saving expense:', error);
      Alert.alert('Error', 'Failed to save expense');
    }
  };

  const handleEditExpense = (expense: MonthlyExpense) => {
    setEditingExpense(expense);
    setIsModalVisible(true);
  };

  const handleDeleteExpense = (expense: MonthlyExpense) => {
    Alert.alert(
      'Delete Expense',
      'Are you sure you want to delete this expense?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await MonthlyExpensesService.delete(expense.id);
              loadData();
            } catch (error) {
              console.error('Error deleting expense:', error);
              Alert.alert('Error', 'Failed to delete expense');
            }
          },
        },
      ]
    );
  };

  const renderExpenseItem = ({ item }: { item: MonthlyExpense }) => {
    const currencySymbol = item.currency === 'PHP' ? '₱' : '$';
    return (
      <View style={[styles.expenseItem, { borderBottomColor: textColorBorder }]}>
        <View style={styles.expenseHeader}>
          <View style={styles.expenseInfo}>
            <Text style={[styles.expenseAmount, { color: tintColor }]}>
              {currencySymbol}{item.money.toFixed(2)}
              <Text style={[styles.vatLabel, { color: textColorLight }]}> (incl. VAT)</Text>
            </Text>
            <Text style={[styles.expenseCategory, { color: textColorLight }]}>
              {item.type.name}
              {/* Digital goods indicator */}
              {PHILIPPINE_DIGITAL_GOODS_CATEGORIES.includes(item.type.value) && item.currency === 'PHP' && (
                <Text style={[styles.digitalGoodsIndicator, { color: '#007AFF' }]}> 🇵🇭 Digital</Text>
              )}
            </Text>
            <Text style={[styles.paymentMethod, { color: textColorExtraLight }]}>
              Payment: {item.paymentMethod || 'Cash'} • {item.currency || 'USD'}
            </Text>
            <Text style={[styles.vatBreakdown, { color: textColorVeryLight }]}>
              VAT: {currencySymbol}{calculateVATFromTotal(item.money).toFixed(2)} • Net: {currencySymbol}{calculateNetFromTotal(item.money).toFixed(2)}
            </Text>
            {/* Philippine taxation details for digital goods */}
            {PHILIPPINE_DIGITAL_GOODS_CATEGORIES.includes(item.type.value) && item.currency === 'PHP' && (() => {
              const taxation = calculatePhilippineTaxation(item.money, item.type.value, item.currency);
              return taxation.withholdingTax > 0 ? (
                <Text style={[styles.philippineTaxBreakdown, { color: '#FF6B6B' }]}>
                  🇵🇭 Withholding: ₱{taxation.withholdingTax.toFixed(2)} • Total Tax: ₱{(taxation.vat + taxation.withholdingTax).toFixed(2)}
                </Text>
              ) : null;
            })()}
          </View>
          <View style={styles.expenseActions}>
            <TouchableOpacity
              onPress={() => handleEditExpense(item)}
              style={styles.actionButton}
            >
              <Ionicons name="pencil" size={20} color="#007AFF" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => handleDeleteExpense(item)}
              style={styles.actionButton}
            >
              <Ionicons name="trash" size={20} color="#FF3B30" />
            </TouchableOpacity>
          </View>
        </View>
        
        {item.description ? (
          <Text style={[styles.expenseDescription, { color: textColor }]}>
            {item.description}
          </Text>
        ) : null}
        
        <Text style={[styles.expenseDate, { color: textColorExtraLight }]}>
          {item.date.toLocaleDateString()}
        </Text>
      </View>
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered, { backgroundColor }]}>
        <Text style={[styles.loadingText, { color: textColor }]}>Loading...</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor }]}>
      <FlatList
        data={expenses}
        keyExtractor={(item) => item.id}
        renderItem={renderExpenseItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={
          <View style={styles.header}>
            <Text style={[styles.title, { color: textColor }]}>Expenses</Text>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: tintColor }]}
              onPress={() => {
                setEditingExpense(undefined);
                setIsModalVisible(true);
              }}
            >
              <Ionicons name="add" size={24} color={tintColor === '#fff' ? '#000' : 'white'} />
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="receipt-outline" size={64} color={textColorVeryLight} />
            <Text style={[styles.emptyText, { color: textColorExtraLight }]}>
              No expenses yet
            </Text>
            <Text style={[styles.emptySubText, { color: textColorVeryLight }]}>
              Tap the + button to add your first expense
            </Text>
          </View>
        }
      />

      <AddExpenseModal
        visible={isModalVisible}
        onClose={() => {
          setIsModalVisible(false);
          setEditingExpense(undefined);
        }}
        onSave={handleAddExpense}
        categories={categories}
        editingExpense={editingExpense}
      />
    </View>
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
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  addButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    justifyContent: 'center',
    alignItems: 'center',
  },
  listContainer: {
    paddingBottom: 20,
  },
  expenseItem: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  expenseHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  expenseInfo: {
    flex: 1,
  },
  expenseAmount: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 2,
  },
  expenseCategory: {
    fontSize: 14,
    fontWeight: '500',
  },
  paymentMethod: {
    fontSize: 12,
    fontStyle: 'italic',
    marginTop: 2,
  },
  expenseDescription: {
    fontSize: 16,
    marginTop: 8,
    lineHeight: 22,
  },
  expenseDate: {
    fontSize: 12,
    marginTop: 8,
  },
  expenseActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
  },
  loadingText: {
    fontSize: 16,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 80,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
  },
  emptySubText: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  // Modal styles
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: '#E5E5E7',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  saveButton: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  formGroup: {
    marginBottom: 24,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  categoryItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    marginBottom: 8,
  },
  selectedCategory: {
    backgroundColor: '#007AFF20',
  },
  categoryText: {
    fontSize: 16,
  },
  categoriesContainer: {
    gap: 8,
  },
  // Enhanced category styling
  categorySection: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionSubtext: {
    fontSize: 12,
    marginBottom: 12,
    opacity: 0.7,
  },
  categoryGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    justifyContent: 'space-between',
  },
  categoryCard: {
    width: '48%',
    paddingVertical: 16,
    paddingHorizontal: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: 'transparent',
    alignItems: 'center',
    minHeight: 80,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  digitalCategoryCard: {
    borderColor: '#007AFF20',
  },
  selectedCategoryCard: {
    borderWidth: 2,
    shadowOpacity: 0.2,
    elevation: 4,
  },
  categoryIconContainer: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryCardText: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 16,
  },
  checkmarkContainer: {
    position: 'absolute',
    top: 8,
    right: 8,
  },
  vatInfo: {
    padding: 12,
    borderRadius: 8,
    marginTop: 8,
  },
  taxSeparator: {
    borderTopWidth: 1,
    marginVertical: 8,
  },
  vatText: {
    fontSize: 14,
    marginBottom: 4,
  },
  vatLabel: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  vatBreakdown: {
    fontSize: 11,
    marginTop: 2,
  },
  digitalGoodsIndicator: {
    fontSize: 12,
    fontWeight: 'bold',
  },
  philippineTaxBreakdown: {
    fontSize: 11,
    marginTop: 2,
    fontWeight: '500',
  },
});
