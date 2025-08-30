import React from 'react';
import { StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import ExpenseList from '@/components/ExpenseList';
import { useThemeColor } from '@/hooks/useThemeColor';

export default function ExploreScreen() {
  const backgroundColor = useThemeColor({}, 'background');
  
  return (
    <SafeAreaView style={[styles.container, { backgroundColor }]}>
      <ExpenseList />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});