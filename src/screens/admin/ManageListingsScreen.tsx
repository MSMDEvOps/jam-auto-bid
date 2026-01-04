import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, Alert, ActivityIndicator } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { THEME } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { CheckCircle, XCircle, Trash2, Edit, AlertCircle } from 'lucide-react-native';
import { getDisplayName } from '../../utils/userUtils';

export default function ManageListingsScreen() {
    const [activeTab, setActiveTab] = useState<'live' | 'pending'>('live');
    const [listings, setListings] = useState<any[]>([]);
    const [loading, setLoading] = useState(false);

    const fetchListings = useCallback(async () => {
        setLoading(true);
        try {
            // Fetch Vehicles
            let vehicleQuery = supabase
                .from('vehicles')
                .select('*, seller:profiles(full_name, email, phone_number, account_type, business_name)')
                .order('created_at', { ascending: false });

            // Fetch Parts
            let partQuery = supabase
                .from('parts')
                .select('*, seller:profiles(full_name, email, phone_number, account_type, business_name)')
                .order('created_at', { ascending: false });

            if (activeTab === 'pending') {
                vehicleQuery = vehicleQuery.eq('status', 'pending');
                partQuery = partQuery.eq('status', 'pending');
            } else {
                vehicleQuery = vehicleQuery.neq('status', 'pending');
                partQuery = partQuery.neq('status', 'pending');
            }

            const [vehicles, parts] = await Promise.all([vehicleQuery, partQuery]);

            if (vehicles.error) throw vehicles.error;
            if (parts.error) throw parts.error;

            // Combine and tag
            const combined = [
                ...(vehicles.data || []).map(v => ({ ...v, type: 'vehicle' })),
                ...(parts.data || []).map(p => ({ ...p, type: 'part' }))
            ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

            setListings(combined);

        } catch (error: any) {
            console.error('Error fetching listings:', error);
            Alert.alert('Error', 'Failed to load listings.');
        } finally {
            setLoading(false);
        }
    }, [activeTab]);

    useFocusEffect(
        useCallback(() => {
            fetchListings();
        }, [fetchListings])
    );

    const handleApprove = async (item: any) => {
        try {
            const table = item.type === 'part' ? 'parts' : 'vehicles';
            const { error } = await supabase
                .from(table)
                .update({ status: 'approved' })
                .eq('id', item.id);

            if (error) throw error;
            Alert.alert('Success', 'Listing approved!');
            fetchListings();
        } catch (error: any) {
            Alert.alert('Error', error.message);
        }
    };

    const handleReject = async (item: any) => {
        Alert.alert(
            'Reject Listing',
            'Are you sure you want to reject this listing? It will be deleted.',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Reject & Delete',
                    style: 'destructive',
                    onPress: async () => {
                        try {
                            const table = item.type === 'part' ? 'parts' : 'vehicles';
                            const { error } = await supabase
                                .from(table)
                                .delete()
                                .eq('id', item.id);

                            if (error) throw error;
                            fetchListings();
                        } catch (error: any) {
                            Alert.alert('Error', error.message);
                        }
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: any }) => (
        <View style={styles.card}>
            <Image
                source={{ uri: item.images?.[0] || item.image_url || 'https://via.placeholder.com/150' }}
                style={styles.image}
            />
            <View style={styles.cardContent}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                    <Text style={styles.cardTitle}>{item.title}</Text>
                    <View style={[styles.typeBadge, { backgroundColor: item.type === 'vehicle' ? '#E3F2FD' : '#FFF3E0' }]}>
                        <Text style={[styles.typeText, { color: item.type === 'vehicle' ? '#1565C0' : '#EF6C00' }]}>
                            {item.type === 'vehicle' ? 'Vehicle' : 'Part'}
                        </Text>
                    </View>
                </View>

                <Text style={styles.cardSubtitle}>
                    {item.type === 'vehicle' ? `${item.year} ${item.make} ${item.model}` : item.category} • ${item.price?.toLocaleString()}
                </Text>

                {item.seller && (
                    <Text style={styles.sellerText}>By: {getDisplayName(item.seller) || item.seller.email}</Text>
                )}

                {item.ad_reference && (
                    <Text style={styles.refCode}>Ref: {item.ad_reference}</Text>
                )}

                <View style={styles.statusBadge}>
                    <Text style={[
                        styles.statusText,
                        { color: item.status === 'approved' ? 'green' : item.status === 'pending' ? 'orange' : 'gray' }
                    ]}>
                        {item.status?.toUpperCase()}
                    </Text>
                </View>
            </View>

            <View style={styles.actions}>
                {item.status === 'pending' ? (
                    <>
                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#E8F5E9' }]}
                            onPress={() => handleApprove(item)}
                        >
                            <CheckCircle size={20} color="green" />
                            <Text style={[styles.actionText, { color: 'green' }]}>Approve</Text>
                        </TouchableOpacity>
                        <TouchableOpacity
                            style={[styles.actionBtn, { backgroundColor: '#FFEBEE' }]}
                            onPress={() => handleReject(item)}
                        >
                            <XCircle size={20} color="red" />
                            <Text style={[styles.actionText, { color: 'red' }]}>Reject</Text>
                        </TouchableOpacity>
                    </>
                ) : (
                    <TouchableOpacity style={[styles.actionBtn, { backgroundColor: '#F5F5F5' }]}>
                        <Edit size={20} color={THEME.colors.text.secondary} />
                        <Text style={[styles.actionText, { color: THEME.colors.text.secondary }]}>Edit</Text>
                    </TouchableOpacity>
                )}
            </View>
        </View>
    );

    return (
        <View style={styles.container}>
            <Text style={styles.headerTitle}>Manage Listings</Text>

            <View style={styles.tabs}>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'live' && styles.activeTab]}
                    onPress={() => setActiveTab('live')}
                >
                    <Text style={[styles.tabText, activeTab === 'live' && styles.activeTabText]}>Live Stock</Text>
                </TouchableOpacity>
                <TouchableOpacity
                    style={[styles.tab, activeTab === 'pending' && styles.activeTab]}
                    onPress={() => setActiveTab('pending')}
                >
                    <Text style={[styles.tabText, activeTab === 'pending' && styles.activeTabText]}>Pending</Text>
                </TouchableOpacity>
            </View>

            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={THEME.colors.primary} />
                </View>
            ) : (
                <FlatList
                    data={listings}
                    keyExtractor={item => item.id}
                    renderItem={renderItem}
                    contentContainerStyle={styles.list}
                    ListEmptyComponent={
                        <View style={styles.emptyState}>
                            <AlertCircle size={48} color="#ccc" />
                            <Text style={styles.emptyText}>No listings found in {activeTab}.</Text>
                        </View>
                    }
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F7F9FC',
        padding: 16,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: '#333',
        marginBottom: 16,
    },
    tabs: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 4,
        marginBottom: 16,
    },
    tab: {
        flex: 1,
        paddingVertical: 10,
        alignItems: 'center',
        borderRadius: 10,
    },
    activeTab: {
        backgroundColor: THEME.colors.primary,
    },
    tabText: {
        fontWeight: '600',
        color: '#666',
    },
    activeTabText: {
        color: '#fff',
    },
    list: {
        paddingBottom: 20,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        marginBottom: 12,
        flexDirection: 'row',
        padding: 12,
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    image: {
        width: 80,
        height: 80,
        borderRadius: 8,
        backgroundColor: '#eee',
    },
    cardContent: {
        flex: 1,
        marginLeft: 12,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: '700',
        color: '#333',
    },
    cardSubtitle: {
        fontSize: 14,
        color: '#666',
        marginTop: 2,
    },
    refCode: {
        fontSize: 12,
        color: THEME.colors.primary,
        marginTop: 4,
        fontWeight: '600',
    },
    statusBadge: {
        marginTop: 6,
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: 4,
        backgroundColor: '#f0f0f0',
    },
    statusText: {
        fontSize: 10,
        fontWeight: '700',
    },
    actions: {
        flexDirection: 'column',
        gap: 8,
        marginLeft: 8,
    },
    actionBtn: {
        padding: 8,
        borderRadius: 8,
        alignItems: 'center',
        justifyContent: 'center',
        minWidth: 60,
    },
    actionText: {
        fontSize: 10,
        fontWeight: '600',
        marginTop: 2,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    emptyState: {
        alignItems: 'center',
        marginTop: 50,
    },
    emptyText: {
        marginTop: 12,
        fontSize: 16,
        color: '#999',
    },
    typeBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        alignSelf: 'flex-start',
    },
    typeText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    sellerText: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
        fontStyle: 'italic',
        marginTop: 2,
    },
});
