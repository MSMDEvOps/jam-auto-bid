import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, SafeAreaView, StatusBar, TouchableOpacity, ScrollView, TextInput, ActivityIndicator, RefreshControl } from 'react-native';
import { THEME } from '../../constants/theme';
import { Search, Filter, Wrench, Zap, Disc, CircleDot, Car, Cog } from 'lucide-react-native';
import { supabase } from '../../services/supabase';
import PartCard from '../../components/features/PartCard';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';

// Mock Categories for Quick Access - Keep these as frontend quick filters
const QUICK_CATEGORIES = [
    { id: 'all', label: 'All', icon: <Wrench size={20} color="#fff" />, color: THEME.colors.primary },
    { id: 'Body', label: 'Body', icon: <Car size={20} color="#fff" />, color: '#5C6BC0' },
    { id: 'Engine', label: 'Engine', icon: <Cog size={20} color="#fff" />, color: '#78909C' },
    { id: 'Maintenance', label: 'Maint.', icon: <Disc size={20} color="#fff" />, color: '#E53935' }, // Changed from Brakes to map to DB properly
    { id: 'Wheels', label: 'Wheels', icon: <CircleDot size={20} color="#fff" />, color: '#43A047' },
    { id: 'Electrical', label: 'Electric', icon: <Zap size={20} color="#fff" />, color: '#FDD835' },
];

export default function PartsScreen() {
    const navigation = useNavigation<StackNavigationProp<RootStackParamList>>();
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedCategory, setSelectedCategory] = useState('all');

    // Data State
    const [parts, setParts] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchParts = useCallback(async () => {
        try {
            let query = supabase
                .from('parts')
                .select('*')
                .eq('status', 'active')
                .order('created_at', { ascending: false });

            // Apply Category Filter if not All
            if (selectedCategory !== 'all') {
                query = query.eq('category', selectedCategory);
            }

            // Apply Search (Client side filtering might be better for complex text search unless using Full Text Search extension)
            // For MVP, we fetch and then filter client side for search, or use simple ilike for title
            if (searchQuery) {
                query = query.ilike('title', `%${searchQuery}%`);
            }

            const { data, error } = await query;
            if (error) throw error;

            setParts(data || []);

        } catch (error) {
            console.error('Error fetching parts:', error);
        } finally {
            setLoading(false);
        }
    }, [selectedCategory, searchQuery]);

    useEffect(() => {
        // Debounce search slightly or just fetch on effect
        // For simplicity, fetch immediately but maybe debounce in real app
        fetchParts();
    }, [fetchParts]);

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchParts();
        setRefreshing(false);
    };

    const handlePartPress = (part: any) => {
        navigation.navigate('PartDetail', { part });
    };

    return (
        <SafeAreaView style={styles.container}>
            <StatusBar barStyle="dark-content" backgroundColor={THEME.colors.background} />

            <View style={styles.header}>
                <Text style={styles.headerTitle}>Parts & Accessories</Text>
            </View>

            <ScrollView
                showsVerticalScrollIndicator={false}
                contentContainerStyle={styles.scrollContent}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.primary} />}
            >
                {/* Search Bar */}
                <View style={styles.searchContainer}>
                    <View style={styles.searchWrapper}>
                        <Search size={20} color={THEME.colors.text.secondary} />
                        <TextInput
                            style={styles.searchInput}
                            placeholder="Search parts, tires, accessories..."
                            placeholderTextColor={THEME.colors.text.secondary}
                            value={searchQuery}
                            onChangeText={setSearchQuery} // Trigger re-fetch via useEffect dependency
                        />
                    </View>
                    <TouchableOpacity style={styles.filterBtn}>
                        <Filter size={20} color="#fff" />
                    </TouchableOpacity>
                </View>

                {/* Categories */}
                <Text style={styles.sectionTitle}>Categories</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.categoriesContainer}>
                    {QUICK_CATEGORIES.map((cat) => (
                        <TouchableOpacity
                            key={cat.id}
                            style={styles.catItem}
                            onPress={() => setSelectedCategory(cat.id)}
                            activeOpacity={0.8}
                        >
                            <View style={[styles.catIcon, { backgroundColor: cat.color }]}>
                                {cat.icon}
                            </View>
                            <Text style={[
                                styles.catLabel,
                                selectedCategory === cat.id && { color: THEME.colors.primary, fontWeight: '700' }
                            ]}>
                                {cat.label}
                            </Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>

                {/* Parts Grid */}
                <Text style={styles.sectionTitle}>
                    {loading ? 'Loading Inventory...' : `Results (${parts.length})`}
                </Text>

                <View style={styles.grid}>
                    {loading && !refreshing ? (
                        <ActivityIndicator size="large" color={THEME.colors.primary} style={{ marginTop: 20, width: '100%' }} />
                    ) : parts.length > 0 ? (
                        parts.map((part) => (
                            <View key={part.id} style={styles.gridItem}>
                                <PartCard part={part} onPress={() => handlePartPress(part)} />
                            </View>
                        ))
                    ) : (
                        <View style={styles.emptyContainer}>
                            <Wrench size={48} color="#ccc" />
                            <Text style={styles.emptyText}>No parts found.</Text>
                            <Text style={styles.emptySubText}>Try adjusting your search or category.</Text>
                        </View>
                    )}
                </View>

            </ScrollView>
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
    },
    header: {
        padding: THEME.spacing.m,
        backgroundColor: THEME.colors.surface,
        ...THEME.shadows.small,
    },
    headerTitle: {
        ...THEME.typography.h2,
        color: THEME.colors.text.primary,
    },
    scrollContent: {
        paddingBottom: 80,
    },
    searchContainer: {
        flexDirection: 'row',
        padding: THEME.spacing.m,
        gap: 12,
    },
    searchWrapper: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: THEME.colors.surface,
        borderRadius: THEME.borderRadius.l,
        paddingHorizontal: 12,
        height: 48,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        gap: 8,
    },
    searchInput: {
        flex: 1,
        height: '100%',
        fontSize: 14,
        color: THEME.colors.text.primary,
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
    sectionTitle: {
        ...THEME.typography.h3,
        marginLeft: THEME.spacing.m,
        marginBottom: THEME.spacing.s,
        marginTop: 10,
    },
    categoriesContainer: {
        paddingHorizontal: THEME.spacing.m,
        gap: 20,
        paddingBottom: THEME.spacing.m,
    },
    catItem: {
        alignItems: 'center',
        gap: 6,
    },
    catIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    catLabel: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
        fontWeight: '500',
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        paddingHorizontal: THEME.spacing.m,
        gap: 10, // Adjusted gap
    },
    gridItem: {
        width: '48%', // Adjusted to fit 2 columns with gap
        marginBottom: 10,
    },
    emptyContainer: {
        width: '100%',
        alignItems: 'center',
        paddingVertical: 40,
        opacity: 0.7,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: THEME.colors.text.secondary,
        marginTop: 10,
    },
    emptySubText: {
        fontSize: 14,
        color: THEME.colors.text.light,
    }
});
