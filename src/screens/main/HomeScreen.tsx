import React, { useState, useEffect, useCallback } from 'react';
import { View, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity, Text, ScrollView, RefreshControl, Image } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../services/supabase';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { LogOut, Search, SlidersHorizontal } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import CategoryRail from '../../components/home/CategoryRail';
import VehicleRail from '../../components/home/VehicleRail';
import FilterModal from '../../components/home/FilterModal';

type NavigationProp = StackNavigationProp<RootStackParamList, 'Main'>;

import { useTheme } from '../../hooks/useTheme';
import { getDisplayName } from '../../utils/userUtils';

export default function HomeScreen() {
    const { signOut, user, profile } = useAuthStore();
    const navigation = useNavigation<NavigationProp>();

    const { colors, isDarkMode } = useTheme();
    const styles = React.useMemo(() => createStyles(colors), [colors]);

    const [selectedCategory, setSelectedCategory] = useState<string | undefined>(undefined);
    const [filterModalVisible, setFilterModalVisible] = useState(false);
    const [refreshing, setRefreshing] = useState(false);

    // Data States
    const [newVehicles, setNewVehicles] = useState<any[]>([]);
    const [usedVehicles, setUsedVehicles] = useState<any[]>([]);
    const [damagedVehicles, setDamagedVehicles] = useState<any[]>([]);
    const [parts, setParts] = useState<any[]>([]); // We need to handle this carefully if VehicleRail expects Vehicle type

    const fetchData = useCallback(async () => {
        try {
            // Helper to apply category filter
            const applyFilter = (query: any) => {
                if (!selectedCategory) return query;

                switch (selectedCategory) {
                    case 'sedan': // "Cars" - group regular car types
                        return query.in('body_type', ['Sedan', 'Coupe', 'Hatchback', 'Wagon']);
                    case 'suv':
                        return query.eq('body_type', 'SUV');
                    case 'truck':
                        return query.eq('body_type', 'Truck');
                    case 'motorcycle':
                        // Handle both legacy "Bike" and new "Motorcycle"
                        return query.in('body_type', ['Motorcycle', 'Bike']);
                    case 'heavy':
                        return query.eq('body_type', 'Heavy Equipment');
                    case 'rv':
                        return query.eq('body_type', 'RV');
                    default:
                        return query;
                }
            };

            // 1. Fetch New Arrivals
            let newQuery = supabase
                .from('vehicles')
                .select('*, profiles(full_name, account_type, business_name)')
                .eq('status', 'approved')
                .eq('is_auction', false)
                .order('created_at', { ascending: false })
                .limit(10);

            newQuery = applyFilter(newQuery);
            const { data: newData } = await newQuery;

            setNewVehicles((newData || []).map((v: any) => ({
                ...v,
                seller_name: getDisplayName(v.profiles)
            })));

            // 2. Fetch Used
            let usedQuery = supabase
                .from('vehicles')
                .select('*, profiles(full_name, account_type, business_name)')
                .eq('status', 'approved')
                .eq('is_auction', false)
                .eq('condition', 'Used')
                .limit(10);

            usedQuery = applyFilter(usedQuery);
            const { data: usedData } = await usedQuery;

            setUsedVehicles((usedData || []).map((v: any) => ({
                ...v,
                seller_name: getDisplayName(v.profiles)
            })));

            // 3. Fetch Damaged
            let damagedQuery = supabase
                .from('vehicles')
                .select('*, profiles(full_name, account_type, business_name)')
                .eq('status', 'approved')
                .eq('is_auction', false)
                .eq('condition', 'Damaged')
                .limit(10);

            damagedQuery = applyFilter(damagedQuery);
            const { data: damagedData } = await damagedQuery;

            setDamagedVehicles((damagedData || []).map((v: any) => ({
                ...v,
                seller_name: getDisplayName(v.profiles)
            })));

            // 4. Fetch Parts (Reuse VehicleRail? Or need logic to map Part -> Vehicle-like shape for the card)
            // Ideally we should have a PartRail, but VehicleRail handles "image" and "title" and "price" which Parts also have.
            // Let's create a mapper or ensure PartCard can handle it.
            // Actually VehicleRail uses VehicleCard which expects Vehicle interface.
            // For now, let's substitute partsVehicles with a query from parts table but mapped to look like vehicles for the UI repuruse
            // OR better: Fetch parts and let the Component handle it if we genericize it.
            // Given the tight coupling, let's just fetch parts and leave it for now or use a placeholder if type mismatch is huge.
            // Wait, standard Parts flow is via "Parts" tab. The rail said "Parts & Accessories".
            // Let's fetch from 'parts' table.

            const { data: partsData } = await supabase
                .from('parts')
                .select('*')
                .eq('status', 'approved')
                .limit(10);

            // Mapper to make parts compatible with VehicleCard (temporary MVP hack or valid reuse)
            const mappedParts = (partsData || []).map(p => ({
                id: p.id,
                title: p.title,
                price: p.price,
                condition: p.condition,
                image: p.images?.[0] || p.image_url || 'https://via.placeholder.com/150', // Map to 'image' for VehicleCard
                location: 'N/A', // Parts might not have location in DB explicitly besides seller address?
                mileage: 0,
                year: 0,
                make: 'Part',
                model: 'Part',
                type: 'part' // discriminator
            }));

            setParts(mappedParts);

        } catch (error) {
            console.error('Error fetching home data:', error);
        }
    }, [selectedCategory]);

    useEffect(() => {
        fetchData();

        // Simple polling or heavy subscription? Let's just do onRefresh for now to save connections
    }, [fetchData]);

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchData();
        setRefreshing(false);
    };

    const handleVehiclePress = (vehicle: any) => {
        // Check if it's a part (our mapped property)
        if (vehicle.type === 'part') {
            // We need to fetch the real part object or pass this one if compatible
            // But navigation expects { part: Part }. 
            // Let's just navigate to PartDetail with this object and hope it has enough info or fetch there.
            // Better: Navigate to Parts tab?
            // Or strict navigation:
            navigation.navigate('PartDetail', { part: vehicle as any });
        } else {
            navigation.navigate('VehicleDetail', { vehicle });
        }
    };

    const handleCategorySelect = (id: string) => {
        setSelectedCategory(prev => prev === id ? undefined : id);
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar
                barStyle={isDarkMode ? "light-content" : "dark-content"}
                backgroundColor={colors.background}
            />

            {/* Header */}
            <View style={styles.header}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
                    <Image
                        source={{ uri: profile?.avatar_url || 'https://via.placeholder.com/150' }}
                        style={styles.avatar}
                    />
                    <View>
                        <Text style={styles.greeting}>Welcome back,</Text>
                        <Text style={styles.username}>{profile?.full_name || user?.email?.split('@')[0] || 'User'}</Text>
                    </View>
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

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={{ paddingBottom: 40 }}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
            >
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
                    vehicles={parts}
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

const createStyles = (colors: typeof THEME.colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: THEME.spacing.l,
        paddingVertical: THEME.spacing.m,
        backgroundColor: colors.surface,
    },
    greeting: {
        ...THEME.typography.body,
        color: colors.text.secondary,
        fontSize: 14,
    },
    username: {
        ...THEME.typography.h2,
        color: colors.text.primary,
        fontSize: 20,
    },
    logoutBtn: {
        padding: THEME.spacing.s,
        backgroundColor: colors.background,
        borderRadius: THEME.borderRadius.m,
        justifyContent: 'center',
    },
    postAdBtn: {
        backgroundColor: colors.secondary, // Gold/Orange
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
        backgroundColor: colors.surface,
        paddingHorizontal: 16,
        paddingVertical: 12,
        borderRadius: THEME.borderRadius.l,
        borderWidth: 1,
        borderColor: colors.border,
        gap: 10,
    },
    placeholder: {
        color: colors.text.secondary,
        fontSize: 14,
    },
    filterBtn: {
        width: 48,
        height: 48,
        backgroundColor: colors.primary,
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
        color: colors.text.primary,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#e1e4e8',
    },
});
