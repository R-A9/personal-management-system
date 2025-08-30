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
import { IncomeService } from '@/services/expenseService';
import { Income, DEFAULT_CURRENCIES, DEFAULT_INCOME_SOURCES } from '@/types/expense';
import { useThemeColor } from '@/hooks/useThemeColor';

interface AddIncomeModalProps {
  visible: boolean;
  onClose: () => void;
  onSave: (income: Omit<Income, 'id'>) => void;
  editingIncome?: Income;
}

const AddIncomeModal: React.FC<AddIncomeModalProps> = ({
  visible,
  onClose,
  onSave,
  editingIncome,
}) => {
  const [amount, setAmount] = useState('');
  const [information, setInformation] = useState('');
  const [selectedCurrency, setSelectedCurrency] = useState('USD');
  const [selectedSource, setSelectedSource] = useState('GCash');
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
  const placeholderColor = getColorWithOpacity(textColor, '80');

  useEffect(() => {
    if (editingIncome) {
      setAmount(editingIncome.amount.toString());
      setInformation(editingIncome.information);
      setSelectedCurrency(editingIncome.currency);
      setSelectedSource(editingIncome.source || 'GCash');
      setDate(editingIncome.date);
    } else {
      resetForm();
    }
  }, [editingIncome, visible]);

  const resetForm = () => {
    setAmount('');
    setInformation('');
    setSelectedCurrency('USD');
    setSelectedSource('GCash');
    setDate(new Date());
  };

  const handleSave = () => {
    if (!amount || !information) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    const income = {
      amount: parseFloat(amount),
      information,
      currency: selectedCurrency,
      source: selectedSource,
      date,
      deleted: false,
    };

    onSave(income);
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
            {editingIncome ? 'Edit Income' : 'Add Income'}
          </Text>
          <TouchableOpacity onPress={handleSave}>
            <Text style={styles.saveButton}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.modalContent}>
          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Amount *</Text>
            <TextInput
              style={[styles.input, { color: textColor, borderColor: textColor }]}
              value={amount}
              onChangeText={setAmount}
              placeholder="Enter amount"
              keyboardType="numeric"
              placeholderTextColor={placeholderColor}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Description *</Text>
            <TextInput
              style={[styles.input, { color: textColor, borderColor: textColor }]}
              value={information}
              onChangeText={setInformation}
              placeholder="Enter description"
              placeholderTextColor={placeholderColor}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Currency</Text>
            <FlatList
              data={DEFAULT_CURRENCIES}
              keyExtractor={(item) => item}
              horizontal
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.currencyItem,
                    { backgroundColor: backgroundColor === '#000000' ? '#2C2C2E' : '#F8F9FA' },
                    selectedCurrency === item && styles.selectedCurrency,
                  ]}
                  onPress={() => setSelectedCurrency(item)}
                >
                  <Text style={[
                    styles.currencyText, 
                    { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' }
                  ]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>

          <View style={styles.formGroup}>
            <Text style={[styles.label, { color: textColor }]}>Source</Text>
            <FlatList
              data={DEFAULT_INCOME_SOURCES}
              keyExtractor={(item) => item}
              horizontal
              showsHorizontalScrollIndicator={false}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={[
                    styles.sourceItem,
                    { backgroundColor: backgroundColor === '#000000' ? '#2C2C2E' : '#F8F9FA' },
                    selectedSource === item && styles.selectedSource,
                  ]}
                  onPress={() => setSelectedSource(item)}
                >
                  <Text style={[
                    styles.sourceText, 
                    { color: backgroundColor === '#000000' ? '#FFFFFF' : '#000000' }
                  ]}>
                    {item}
                  </Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

export default function IncomeList() {
  const [incomes, setIncomes] = useState<Income[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [editingIncome, setEditingIncome] = useState<Income | undefined>();
  const [loading, setLoading] = useState(true);

  const backgroundColor = useThemeColor({}, 'background');
  const textColor = useThemeColor({}, 'text');
  const tintColor = useThemeColor({}, 'tint');

  // Pre-calculate color variations to avoid string concatenation issues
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
      const incomesData = await IncomeService.getAll();
      setIncomes(incomesData.filter(inc => !inc.deleted).sort((a, b) => b.date.getTime() - a.date.getTime()));
    } catch (error) {
      console.error('Error loading data:', error);
      Alert.alert('Error', 'Failed to load income data');
    } finally {
      setLoading(false);
    }
  };

  const handleAddIncome = async (incomeData: Omit<Income, 'id'>) => {
    try {
      if (editingIncome) {
        await IncomeService.update(editingIncome.id, incomeData);
      } else {
        await IncomeService.create(incomeData);
      }
      loadData();
      setEditingIncome(undefined);
    } catch (error) {
      console.error('Error saving income:', error);
      Alert.alert('Error', 'Failed to save income');
    }
  };

  const handleEditIncome = (income: Income) => {
    setEditingIncome(income);
    setIsModalVisible(true);
  };

  const handleDeleteIncome = (income: Income) => {
    Alert.alert(
      'Delete Income',
      'Are you sure you want to delete this income entry?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await IncomeService.delete(income.id);
              loadData();
            } catch (error) {
              console.error('Error deleting income:', error);
              Alert.alert('Error', 'Failed to delete income');
            }
          },
        },
      ]
    );
  };

  const totalIncome = incomes.reduce((sum, income) => sum + income.amount, 0);

  const renderIncomeItem = ({ item }: { item: Income }) => (
    <View style={[styles.incomeItem, { borderBottomColor: textColorBorder }]}>
      <View style={styles.incomeHeader}>
        <View style={styles.incomeInfo}>
          <Text style={[styles.incomeAmount, { color: '#34C759' }]}>
            +{item.currency} {item.amount.toFixed(2)}
          </Text>
          <Text style={[styles.incomeDescription, { color: textColor }]}>
            {item.information}
          </Text>
          <Text style={[styles.incomeSource, { color: textColorLight }]}>
            Source: {item.source || 'GCash'}
          </Text>
        </View>
        <View style={styles.incomeActions}>
          <TouchableOpacity
            onPress={() => handleEditIncome(item)}
            style={styles.actionButton}
          >
            <Ionicons name="pencil" size={20} color="#007AFF" />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => handleDeleteIncome(item)}
            style={styles.actionButton}
          >
            <Ionicons name="trash" size={20} color="#FF3B30" />
          </TouchableOpacity>
        </View>
      </View>
      
      <Text style={[styles.incomeDate, { color: textColorExtraLight }]}>
        {item.date.toLocaleDateString()}
      </Text>
    </View>
  );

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
        data={incomes}
        keyExtractor={(item) => item.id}
        renderItem={renderIncomeItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContainer}
        ListHeaderComponent={
          <View style={styles.header}>
            <View>
              <Text style={[styles.title, { color: textColor }]}>Income</Text>
              <Text style={[styles.totalAmount, { color: '#34C759' }]}>
                Total: ${totalIncome.toFixed(2)}
              </Text>
            </View>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: tintColor }]}
              onPress={() => {
                setEditingIncome(undefined);
                setIsModalVisible(true);
              }}
            >
              <Ionicons 
                name="add" 
                size={24} 
                color={tintColor === '#fff' ? '#000' : 'white'} 
              />
            </TouchableOpacity>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Ionicons name="trending-up-outline" size={64} color={textColorVeryLight} />
            <Text style={[styles.emptyText, { color: textColorExtraLight }]}>
              No income entries yet
            </Text>
            <Text style={[styles.emptySubText, { color: textColorVeryLight }]}>
              Tap the + button to add your first income
            </Text>
          </View>
        }
      />

      <AddIncomeModal
        visible={isModalVisible}
        onClose={() => {
          setIsModalVisible(false);
          setEditingIncome(undefined);
        }}
        onSave={handleAddIncome}
        editingIncome={editingIncome}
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
    alignItems: 'flex-start',
    paddingVertical: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
  },
  totalAmount: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 4,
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
  incomeItem: {
    paddingVertical: 16,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  incomeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  incomeInfo: {
    flex: 1,
  },
  incomeAmount: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 4,
  },
  incomeDescription: {
    fontSize: 16,
    lineHeight: 22,
  },
  incomeDate: {
    fontSize: 12,
    marginTop: 8,
  },
  incomeActions: {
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
  currencyItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
  },
  selectedCurrency: {
    backgroundColor: '#007AFF20',
  },
  currencyText: {
    fontSize: 14,
    fontWeight: '500',
  },
  sourceItem: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    marginRight: 8,
  },
  selectedSource: {
    backgroundColor: '#007AFF20',
  },
  sourceText: {
    fontSize: 14,
    fontWeight: '500',
  },
  incomeSource: {
    fontSize: 12,
    marginTop: 4,
    fontStyle: 'italic',
  },
});
