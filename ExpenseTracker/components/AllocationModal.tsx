import React, { useState, useEffect } from 'react';
import { View, StyleSheet, ScrollView } from 'react-native';
import { Button, TextInput, Title, Switch, HelperText } from 'react-native-paper';
import { Allocation } from '@/types/allocation';
import { saveAllocation } from '@/services/moneyManagementService';

interface AllocationModalProps {
    allocation: Allocation | null;
    onSave: () => void;
    onClose: () => void;
}

export default function AllocationModal({ allocation, onSave, onClose }: AllocationModalProps) {
    const [name, setName] = useState('');
    const [description, setDescription] = useState('');
    const [sourceType, setSourceType] = useState<'income' | 'payment_method' | 'balance'>('income');
    const [sourceValue, setSourceValue] = useState('');
    const [targetName, setTargetName] = useState('');
    const [percentage, setPercentage] = useState('');
    const [currency, setCurrency] = useState('USD');
    const [autoAllocate, setAutoAllocate] = useState(false);
    const [errors, setErrors] = useState<Record<string, string>>({});

    useEffect(() => {
        if (allocation) {
            setName(allocation.name);
            setDescription(allocation.description || '');
            setSourceType(allocation.source_type);
            setSourceValue(allocation.source_value);
            setTargetName(allocation.target_name);
            setPercentage(String(allocation.percentage));
            setCurrency(allocation.currency);
            setAutoAllocate(allocation.auto_allocate || false);
        }
    }, [allocation]);

    const validate = () => {
        const newErrors: Record<string, string> = {};
        if (!name) newErrors.name = 'Name is required';
        if (!sourceValue) newErrors.sourceValue = 'Source value is required';
        if (!targetName) newErrors.targetName = 'Target name is required';
        if (!percentage || isNaN(Number(percentage)) || Number(percentage) <= 0 || Number(percentage) > 100) {
            newErrors.percentage = 'Percentage must be a number between 0 and 100';
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    };

    const handleSave = async () => {
        if (!validate()) return;

        const allocationData: Partial<Allocation> = {
            id: allocation?.id,
            name,
            description,
            source_type: sourceType,
            source_value: sourceValue,
            target_name: targetName,
            percentage: Number(percentage),
            currency,
            auto_allocate: autoAllocate,
        };

        try {
            await saveAllocation(allocationData);
            onSave();
        } catch (error) {
            console.error('Failed to save allocation:', error);
        }
    };

    return (
        <ScrollView contentContainerStyle={styles.container}>
            <Title>{allocation ? 'Edit Allocation' : 'Add Allocation'}</Title>
            
            <TextInput
                label="Allocation Name"
                value={name}
                onChangeText={setName}
                style={styles.input}
                error={!!errors.name}
            />
            <HelperText type="error" visible={!!errors.name}>{errors.name}</HelperText>

            <TextInput
                label="Description"
                value={description}
                onChangeText={setDescription}
                style={styles.input}
            />

            {/* Simplified Source Type Picker - can be improved with a proper dropdown */}
            <TextInput
                label="Source Type (income, payment_method, balance)"
                value={sourceType}
                onChangeText={(text) => setSourceType(text as any)}
                style={styles.input}
            />

            <TextInput
                label="Source Value (e.g., 'Salary', 'Credit Card')"
                value={sourceValue}
                onChangeText={setSourceValue}
                style={styles.input}
                error={!!errors.sourceValue}
            />
            <HelperText type="error" visible={!!errors.sourceValue}>{errors.sourceValue}</HelperText>

            <TextInput
                label="Target Name (e.g., 'Savings', 'Vacation Fund')"
                value={targetName}
                onChangeText={setTargetName}
                style={styles.input}
                error={!!errors.targetName}
            />
            <HelperText type="error" visible={!!errors.targetName}>{errors.targetName}</HelperText>

            <TextInput
                label="Percentage"
                value={percentage}
                onChangeText={setPercentage}
                keyboardType="numeric"
                style={styles.input}
                error={!!errors.percentage}
            />
            <HelperText type="error" visible={!!errors.percentage}>{errors.percentage}</HelperText>

            <View style={styles.switchContainer}>
                <TextInput.label>Auto-allocate</TextInput.label>
                <Switch value={autoAllocate} onValueChange={setAutoAllocate} />
            </View>

            <Button mode="contained" onPress={handleSave} style={styles.button}>
                Save
            </Button>
            <Button mode="outlined" onPress={onClose} style={styles.button}>
                Cancel
            </Button>
        </ScrollView>
    );
}

const styles = StyleSheet.create({
    container: {
        padding: 20,
    },
    input: {
        marginBottom: 10,
    },
    button: {
        marginTop: 10,
    },
    switchContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: 10,
        marginBottom: 10,
    }
});
