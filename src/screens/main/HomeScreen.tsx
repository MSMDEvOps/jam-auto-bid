import React, { useState } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity, Text, ScrollView } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { DUMMY_VEHICLES, Vehicle } from '../../data/dummyVehicles';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { LogOut, Search, SlidersHorizontal } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import CategoryRail from '../../components/home/CategoryRail';
import VehicleRail from '../../components/home/VehicleRail';
import FilterModal from '../../components/home/FilterModal';

type NavigationProp = StackNavigationProp<RootStackParamList, 'Main'>;

export default function HomeScreen() {
    const { signOut, user } = useAuthStore();
    const navigation = useNavigation<NavigationProp>();

    const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
    const [filterModalVisible, setFilterModalVisible] = useState(false);

    // Segment data
    const newVehicles = DUMMY_VEHICLES.filter(v => v.condition === 'New');
    const usedVehicles = DUMMY_VEHICLES.filter(v => v.condition === 'Used');
    const damagedVehicles = DUMMY_VEHICLES.filter(v => v.condition === 'Damaged');
    // Using cheap/as-is as proxy for parts or just reuse dummy vehicles for now
    const partsVehicles = DUMMY_VEHICLES.filter(v => v.condition === 'As-Is');

    const handleVehiclePress = (vehicle: Vehicle) => {
        navigation.navigate('VehicleDetail', { vehicle });
    };

    const handleCategorySelect = (id: string) => {
        setSelectedCategory(prev => prev === id ? undefined : id);
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={THEME.colors.background} />

            {/* Header */}
            <View style={styles.header}>
                <View>
                    <Text style={styles.greeting}>Welcome back,</Text>
                    <Text style={styles.username}>{user?.email?.split('@')[0] || 'User'}</Text>
                </View>
                <View style={{ flexDirection: 'row', gap: 12 }}>
                    <TouchableOpacity style={styles.postAdBtn} onPress={() => navigation.navigate('PostAd')}>
                        <Text style={styles.postAdText}>+ Post Ad</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.logoutBtn} onPress={signOut}>
                        <LogOut size={20} color={THEME.colors.status.error} />
                    </TouchableOpacity>
                </View>
            </View>

            <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 40 }}>
                {/* Search Bar Trigger */}
                <View style={styles.searchContainer}>
                    <TouchableOpacity
                        style={styles.searchBar}
                        activeOpacity={0.8}
                        onPress={() => setFilterModalVisible(true)}
                    >
                        <Search size={20} color={THEME.colors.text.secondary} />
                        <Text style={styles.placeholder}>Search Make, Model, Year...</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={styles.filterBtn}
                        onPress={() => setFilterModalVisible(true)}
                    >
                        <SlidersHorizontal size={20} color="#fff" />
                    </TouchableOpacity>
                </View>

                {/* Categories */}
                <View style={styles.section}>
                    <Text style={styles.sectionHeader}>Browse by Type</Text>
                    <CategoryRail
                        onSelectCategory={handleCategorySelect}
                        selectedCategory={selectedCategory}
                    />
                </View>

                {/* Rails */}
                <VehicleRail
                    title="🔥 Brand New Arrivals"
                    vehicles={newVehicles}
                    onVehiclePress={handleVehiclePress}
                />

                <VehicleRail
                    title="🚗 Quality Used Cars"
                    vehicles={usedVehicles}
                    onVehiclePress={handleVehiclePress}
                />

                <VehicleRail
                    title="⚠️ Damaged / Repairable"
                    vehicles={damagedVehicles}
                    onVehiclePress={handleVehiclePress}
                />

                <VehicleRail
                    title="⚙️ Parts & Accessories"
                    vehicles={partsVehicles}
                    onVehiclePress={handleVehiclePress}
                />

            </ScrollView>

            <FilterModal
                visible={filterModalVisible}
                onClose={() => setFilterModalVisible(false)}
                onApply={(filters) => console.log('Filters:', filters)}
            />
        </SafeAreaView >
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: THEME.spacing.l,
        paddingVertical: THEME.spacing.m,
        backgroundColor: THEME.colors.surface,
    },
    greeting: {
        ...THEME.typography.body,
        color: THEME.colors.text.secondary,
        fontSize: 14,
    },
    username: {
        ...THEME.typography.h2,
        color: THEME.colors.text.primary,
        fontSize: 20,
    },
    logoutBtn: {
        padding: THEME.spacing.s,
        backgroundColor: '#FFF0F0',
        borderRadius: THEME.borderRadius.m,
        justifyContent: 'center',
    },
    postAdBtn: {
        backgroundColor: THEME.colors.secondary, // Gold/Orange
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        justifyContent: 'center',
        ...THEME.shadows.small,
    },
    postAdText: {
        color: '#000',
        fontWeight: 'bold',
        fontSize: 14,
    },
    searchContainer: {
        flexDirection: 'row',
        paddingHorizontal: THEME.spacing.m,
        paddingVertical: THEME.spacing.m,
        gap: 12,
    },
    searchBar: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: THEME.colors.surface,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: THEME.borderRadius.l,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        gap: 10,
    },
    placeholder: {
        color: THEME.colors.text.secondary,
        fontSize: 14,
    },
    filterBtn: {
        width: 48,
        height: 48,
        backgroundColor: THEME.colors.primary,
        borderRadius: THEME.borderRadius.l,
        justifyContent: 'center',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    section: {
        marginBottom: THEME.spacing.m,
    },
    sectionHeader: {
        ...THEME.typography.h3,
        paddingHorizontal: THEME.spacing.m,
        marginBottom: 4,
    },
});
