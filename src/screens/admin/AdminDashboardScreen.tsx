import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, RefreshControl, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { THEME } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { StatCard } from '../../components/admin/StatCard';
import { Users, Car, Wrench, Gavel, MessageSquare, Plus, ListChecks, Settings, LogOut } from 'lucide-react-native';
import { useAuthStore } from '../../store/authStore';

type AdminNavigationProp = StackNavigationProp<RootStackParamList, 'AdminDashboard'>;

/* 
 * This screen fetches real-time metrics using the database function 'get_admin_stats'.
 * It provides a high-level overview of the platform's health.
 */

export default function AdminDashboardScreen() {
    const navigation = useNavigation<AdminNavigationProp>();
    const { signOut, user } = useAuthStore();
    const [refreshing, setRefreshing] = useState(false);

    // Stats State
    const [stats, setStats] = useState({
        total_users: 0,
        total_vehicles: 0,
        total_parts: 0,
        active_auctions: 0,
        total_messages: 0
    });

    const fetchStats = async () => {
        try {
            const { data, error } = await supabase.rpc('get_admin_stats');
            if (error) throw error;
            if (data) setStats(data);
        } catch (error) {
            console.error('Error fetching admin stats:', error);
            // Silent error for dashboard widgets, maybe show stale data
        }
    };

    const onRefresh = useCallback(async () => {
        setRefreshing(true);
        await fetchStats();
        // Artificial delay for satisfaction if response is too fast?
        // await new Promise(r => setTimeout(r, 500)); 
        setRefreshing(false);
    }, []);

    useEffect(() => {
        fetchStats();
    }, []);

    const handleLogout = async () => {
        Alert.alert('Logout', 'Are you sure you want to logout?', [
            { text: 'Cancel', style: 'cancel' },
            {
                text: 'Logout',
                style: 'destructive',
                onPress: () => {
                    signOut();
                    // Navigation handles auth state change automatically usually, 
                    // or we force navigate to Auth
                }
            }
        ]);
    };

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <View>
                    <Text style={styles.headerTitle}>Admin Dashboard</Text>
                    <Text style={styles.headerSubtitle}>Welcome back, Admin</Text>
                </View>
                <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
                    <LogOut size={20} color={THEME.colors.status.error} />
                </TouchableOpacity>
            </View>

            <ScrollView
                contentContainerStyle={styles.content}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={THEME.colors.primary} />}
            >
                {/* Metrics Grid */}
                <Text style={styles.sectionTitle}>Overview</Text>
                <View style={styles.grid}>
                    <StatCard
                        title="Total Users"
                        value={stats.total_users}
                        icon={Users}
                        color="#4A90E2"
                    />
                    <StatCard
                        title="Vehicles"
                        value={stats.total_vehicles}
                        icon={Car}
                        color="#50E3C2"
                    />
                    <StatCard
                        title="Parts"
                        value={stats.total_parts}
                        icon={Wrench}
                        color="#F5A623"
                    />
                    <StatCard
                        title="Auctions"
                        value={stats.active_auctions}
                        icon={Gavel}
                        color="#9013FE"
                    />
                    <StatCard
                        title="Messages"
                        value={stats.total_messages}
                        icon={MessageSquare}
                        color="#FF4081"
                    />
                </View>

                {/* Auction Review Section */}
                <Text style={styles.sectionTitle}>Auctions to Finalize</Text>
                <TouchableOpacity
                    style={[styles.actionCard, { borderLeftWidth: 4, borderLeftColor: THEME.colors.primary }]}
                    onPress={() => Alert.prompt('Find Auction', 'Enter Vehicle ID to finalize', (id) => id && navigation.navigate('FinalizeAuction', { vehicleId: id }))}
                >
                    <View style={[styles.actionIcon, { backgroundColor: '#E3F2FD' }]}>
                        <Gavel size={24} color={THEME.colors.primary} />
                    </View>
                    <View style={styles.actionInfo}>
                        <Text style={styles.actionTitle}>Review Ended Auctions</Text>
                        <Text style={styles.actionDesc}>Check for items requiring fee calculation</Text>
                    </View>
                </TouchableOpacity>

                {/* Quick Actions */}
                <Text style={styles.sectionTitle}>Management</Text>

                <TouchableOpacity
                    style={styles.actionCard}
                    onPress={() => navigation.navigate('ManageListings')}
                >
                    <View style={[styles.actionIcon, { backgroundColor: THEME.colors.primary + '15' }]}>
                        <ListChecks size={24} color={THEME.colors.primary} />
                    </View>
                    <View style={styles.actionInfo}>
                        <Text style={styles.actionTitle}>Manage Listings</Text>
                        <Text style={styles.actionDesc}>Approve or reject pending ads</Text>
                    </View>
                </TouchableOpacity>

                <TouchableOpacity
                    style={styles.actionCard}
                    onPress={() => navigation.navigate('AddListing')}
                >
                    <View style={[styles.actionIcon, { backgroundColor: '#4CAF5015' }]}>
                        <Plus size={24} color="#4CAF50" />
                    </View>
                    <View style={styles.actionInfo}>
                        <Text style={styles.actionTitle}>Create Listing</Text>
                        <Text style={styles.actionDesc}>Post a new vehicle or part</Text>
                    </View>
                </TouchableOpacity>

                {/* Placeholders for future tools */}
                <TouchableOpacity style={[styles.actionCard, { opacity: 0.6 }]}>
                    <View style={[styles.actionIcon, { backgroundColor: '#9E9E9E15' }]}>
                        <Settings size={24} color="#9E9E9E" />
                    </View>
                    <View style={styles.actionInfo}>
                        <Text style={styles.actionTitle}>System Settings</Text>
                        <Text style={styles.actionDesc}>Configure app parameters</Text>
                    </View>
                </TouchableOpacity>

            </ScrollView>
        </View>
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
        paddingHorizontal: 20,
        paddingTop: 60,
        paddingBottom: 20,
        backgroundColor: THEME.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: THEME.colors.border,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
    },
    headerSubtitle: {
        fontSize: 14,
        color: THEME.colors.text.secondary,
    },
    logoutButton: {
        padding: 10,
        backgroundColor: '#fee2e2',
        borderRadius: 50,
    },
    content: {
        padding: 16,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: THEME.colors.text.primary,
        marginBottom: 12,
        marginTop: 8,
        paddingHorizontal: 4,
    },
    grid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        marginBottom: 24,
    },
    actionCard: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: THEME.colors.surface,
        padding: 16,
        borderRadius: 16,
        marginBottom: 12,
        ...THEME.shadows.small,
    },
    actionIcon: {
        width: 50,
        height: 50,
        borderRadius: 25,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    actionInfo: {
        flex: 1,
    },
    actionTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: THEME.colors.text.primary,
        marginBottom: 4,
    },
    actionDesc: {
        fontSize: 14,
        color: THEME.colors.text.secondary,
    },
});
