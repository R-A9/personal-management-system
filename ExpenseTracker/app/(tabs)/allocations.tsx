import React, { useState, useCallback } from 'react';
import { View, StyleSheet, FlatList, TouchableOpacity, Modal } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { ThemedText } from '@/components/ThemedText';
import { ThemedView } from '@/components/ThemedView';
import { Button, Card, Title, Paragraph } from 'react-native-paper';
import { getAllocations, deleteAllocation } from '@/services/moneyManagementService';
import { Allocation } from '@/types/allocation';
import AllocationModal from '@/components/AllocationModal';

export default function AllocationsScreen() {
    const [allocations, setAllocations] = useState<Allocation[]>([]);
    const [modalVisible, setModalVisible] = useState(false);
    const [selectedAllocation, setSelectedAllocation] = useState<Allocation | null>(null);
    const [loading, setLoading] = useState(true);

    const fetchAllocations = useCallback(async () => {
        try {
            setLoading(true);
            const data = await getAllocations();
            setAllocations(data);
        } catch (error) {
            console.error('Failed to fetch allocations:', error);
        } finally {
            setLoading(false);
        }
    }, []);

    useFocusEffect(
        useCallback(() => {
            fetchAllocations();
        }, [fetchAllocations])
    );

    const handleSave = () => {
        fetchAllocations();
        setModalVisible(false);
    };

    const openModal = (allocation: Allocation | null = null) => {
        setSelectedAllocation(allocation);
        setModalVisible(true);
    };

    const handleDelete = async (id: string) => {
        try {
            await deleteAllocation(id);
            fetchAllocations();
        } catch (error) {
            console.error('Failed to delete allocation:', error);
        }
    };

    const renderItem = ({ item }: { item: Allocation }) => (
        <Card style={styles.card}>
            <Card.Content>
                <Title>{item.name}</Title>
                <Paragraph>Source: {item.source_type} - {item.source_value}</Paragraph>
                <Paragraph>Target: {item.target_name}</Paragraph>
                <Paragraph>Percentage: {item.percentage}%</Paragraph>
            </Card.Content>
            <Card.Actions>
                <Button onPress={() => openModal(item)}>Edit</Button>
                <Button onPress={() => handleDelete(item.id)}>Delete</Button>
            </Card.Actions>
        </Card>
    );

    return (
        <ThemedView style={styles.container}>
            <ThemedText type="title" style={styles.title}>Money Allocations</ThemedText>
            <Button icon="plus" mode="contained" onPress={() => openModal()} style={styles.addButton}>
                Add Allocation
            </Button>
            {loading ? (
                <ThemedText>Loading...</ThemedText>
            ) : (
                <FlatList
                    data={allocations}
                    renderItem={renderItem}
                    keyExtractor={(item) => item.id}
                    contentContainerStyle={styles.list}
                />
            )}
            <Modal
                visible={modalVisible}
                animationType="slide"
                onRequestClose={() => setModalVisible(false)}
            >
                <AllocationModal
                    allocation={selectedAllocation}
                    onSave={handleSave}
                    onClose={() => setModalVisible(false)}
                />
            </Modal>
        </ThemedView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 16,
    },
    title: {
        marginBottom: 16,
    },
    addButton: {
        marginBottom: 16,
    },
    list: {
        paddingBottom: 16,
    },
    card: {
        marginBottom: 16,
    },
});
