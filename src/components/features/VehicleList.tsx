import React, { useState } from 'react';
import { View, FlatList, StyleSheet, Text, TouchableOpacity, ScrollView } from 'react-native';
import { Vehicle } from '../../data/dummyVehicles';
import VehicleCard from './VehicleCard';
import { THEME } from '../../constants/theme';

interface VehicleListProps {
    vehicles: Vehicle[];
    onVehiclePress: (vehicle: Vehicle) => void;
}

const CATEGORIES = ['All', 'New', 'Used', 'Damaged', 'As-Is'];

export default function VehicleList({ vehicles, onVehiclePress }: VehicleListProps) {
    const [selectedCategory, setSelectedCategory] = useState('All');

    const filteredVehicles = selectedCategory === 'All'
        ? vehicles
        : vehicles.filter(v => v.condition === selectedCategory);

    return (
        <View style={styles.container}>
            <View style={styles.filterContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterContent}>
                    {CATEGORIES.map((category) => (
                        <TouchableOpacity
                            key={category}
                            style={[
                                styles.filterTab,
                                selectedCategory === category && styles.selectedTab
                            ]}
                            onPress={() => setSelectedCategory(category)}
                        >
                            <Text style={[
                                styles.filterText,
                                selectedCategory === category && styles.selectedFilterText
                            ]}>
                                {category}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <FlatList
                data={filteredVehicles}
                renderItem={({ item }) => <VehicleCard vehicle={item} onPress={onVehiclePress} />}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                showsVerticalScrollIndicator={false}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    filterContainer: {
        paddingVertical: 12,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    filterContent: {
        paddingHorizontal: 16,
    },
    filterTab: {
        paddingHorizontal: 20,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#f5f5f5',
        marginRight: 10,
    },
    selectedTab: {
        backgroundColor: THEME.colors.primary,
    },
    filterText: {
        fontSize: 14,
        color: '#666',
        fontWeight: '600',
    },
    selectedFilterText: {
        color: '#fff',
    },
    listContent: {
        padding: 16,
    },
});
