import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Image, ActivityIndicator, Alert, Switch } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { THEME } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { useThemeStore } from '../../store/themeStore';
import { Settings, Heart, List, LogOut, Moon, ChevronRight, Eye, Edit2, ShieldCheck, User } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProfileStats } from '../../hooks/useProfileStats';
import { supabase } from '../../services/supabase';

// TABS
type TabType = 'listings' | 'watchlist' | 'settings';

export default function ProfileScreen() {
    const { signOut, user, profile } = useAuthStore();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { stats, loading: statsLoading, refetch } = useProfileStats();

    // Theme
    const { colors, isDarkMode } = useTheme();
    const { toggleTheme } = useThemeStore();
    const styles = React.useMemo(() => createStyles(colors), [colors]);

    // State
    const [activeTab, setActiveTab] = useState<TabType>('listings');
    // Removed mock darkMode state
    const [myListings, setMyListings] = useState<any[]>([]);
    const [listingsLoading, setListingsLoading] = useState(false);
    const [watchlist, setWatchlist] = useState<any[]>([]);
    const [watchlistLoading, setWatchlistLoading] = useState(false);

    const fetchMyListings = useCallback(async () => {
        if (!user) return;
        setListingsLoading(true);
        try {
            // Fetch Vehicles
            const { data: vehicles } = await supabase
                .from('vehicles')
                .select('*')
                .eq('seller_id', user.id)
                .order('created_at', { ascending: false });

            // Fetch Parts
            const { data: parts } = await supabase
                .from('parts')
                .select('*')
                .eq('seller_id', user.id)
                .order('created_at', { ascending: false });

            const combined = [
                ...(vehicles || []).map(v => ({ ...v, type: 'vehicle' })),
                ...(parts || []).map(p => ({ ...p, type: 'part' }))
            ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

            setMyListings(combined);
        } catch (err) {
            console.error(err);
        } finally {
            setListingsLoading(false);
        }
    }, [user]);

    const fetchWatchlist = useCallback(async () => {
        if (!user) return;
        setWatchlistLoading(true);
        try {
            const { data: favs } = await supabase
                .from('favorites')
                .select('*')
                .eq('user_id', user.id);

            if (!favs || favs.length === 0) {
                setWatchlist([]);
                return;
            }

            const vehicleIds = favs.filter(f => f.item_type === 'vehicle').map(f => f.item_id);
            const partIds = favs.filter(f => f.item_type === 'part').map(f => f.item_id);

            let vehicles: any[] = [];
            let parts: any[] = [];

            if (vehicleIds.length > 0) {
                const { data } = await supabase.from('vehicles').select('*').in('id', vehicleIds);
                vehicles = (data || []).map(v => ({ ...v, type: 'vehicle' }));
            }

            if (partIds.length > 0) {
                const { data } = await supabase.from('parts').select('*').in('id', partIds);
                parts = (data || []).map(p => ({ ...p, type: 'part' }));
            }

            const combined = [...vehicles, ...parts].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
            setWatchlist(combined);
        } catch (err) {
            console.error('Error fetching watchlist:', err);
        } finally {
            setWatchlistLoading(false);
        }
    }, [user]);

    // Refetch stats when screen comes into focus
    useFocusEffect(
        useCallback(() => {
            refetch();
            fetchMyListings();
            fetchWatchlist();
        }, [refetch, fetchMyListings, fetchWatchlist])
    );

    const handleSignOut = async () => {
        Alert.alert(
            "Sign Out",
            "Are you sure you want to sign out?",
            [
                { text: "Cancel", style: "cancel" },
                { text: "Sign Out", style: "destructive", onPress: signOut }
            ]
        );
    };

    const renderListingItem = (item: any) => (
        <TouchableOpacity
            key={item.id}
            style={styles.listingCard}
            onPress={() => {
                if (item.type === 'vehicle') {
                    (navigation as any).navigate('VehicleDetail', { vehicle: item });
                } else {
                    (navigation as any).navigate('PartDetail', { part: item });
                }
            }}
        >
            <Image
                source={{ uri: item.image_url || item.images?.[0] || 'https://via.placeholder.com/150' }}
                style={styles.listingImage}
            />
            <View style={styles.listingContent}>
                <View style={styles.listingHeader}>
                    <Text style={styles.listingTitle} numberOfLines={1}>
                        {item.title || `${item.year} ${item.make} ${item.model}`}
                    </Text>
                    <View style={[styles.statusBadge,
                    { backgroundColor: item.status === 'sold' ? '#ffebee' : '#e8f5e9' }
                    ]}>
                        <Text style={[styles.statusText,
                        { color: item.status === 'sold' ? 'red' : 'green' }
                        ]}>
                            {item.status?.toUpperCase() || 'ACTIVE'}
                        </Text>
                    </View>
                </View>

                <Text style={styles.listingPrice}>${Number(item.price).toLocaleString()}</Text>

                <View style={styles.listingFooter}>
                    <View style={styles.viewCount}>
                        <Eye size={14} color="#999" />
                        <Text style={styles.viewCountText}>{item.view_count || 0} Views</Text>
                    </View>
                    <Text style={styles.dateText}>
                        {new Date(item.created_at).toLocaleDateString()}
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    // --- RENDERERS ---

    const renderHeader = () => (
        <View style={styles.header}>
            <View style={styles.profileRow}>
                <View style={styles.avatarContainer}>
                    <Image
                        source={{ uri: profile?.avatar_url || 'https://via.placeholder.com/150' }}
                        style={styles.avatar}
                    />
                    <TouchableOpacity style={styles.editAvatarBtn} onPress={() => (navigation as any).navigate('CompleteProfile', { isEditing: true })}>
                        <Edit2 size={12} color="#fff" />
                    </TouchableOpacity>
                </View>
                <View style={styles.profileInfo}>
                    <Text style={styles.name}>{profile?.full_name || 'User'}</Text>
                    <Text style={styles.email}>{user?.email}</Text>
                    <View style={styles.roleBadge}>
                        <ShieldCheck size={12} color={THEME.colors.primary} />
                        <Text style={styles.roleText}>{profile?.role === 'admin' ? 'Administrator' : 'Verified Member'}</Text>
                    </View>
                </View>
            </View>

            {/* Stats Grid */}
            <View style={styles.statsContainer}>
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{stats.total_ads}</Text>
                    <Text style={styles.statLabel}>Ads Posted</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{stats.total_views}</Text>
                    <Text style={styles.statLabel}>Total Views</Text>
                </View>
                <View style={styles.statDivider} />
                <View style={styles.statBox}>
                    <Text style={styles.statValue}>{stats.items_sold}</Text>
                    <Text style={styles.statLabel}>Items Sold</Text>
                </View>
            </View>
        </View>
    );

    const renderTabs = () => (
        <View style={styles.tabBar}>
            <TouchableOpacity
                style={[styles.tabItem, activeTab === 'listings' && styles.activeTab]}
                onPress={() => setActiveTab('listings')}
            >
                <List size={20} color={activeTab === 'listings' ? THEME.colors.primary : '#999'} />
                <Text style={[styles.tabText, activeTab === 'listings' && styles.activeTabText]}>Listings</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.tabItem, activeTab === 'watchlist' && styles.activeTab]}
                onPress={() => setActiveTab('watchlist')}
            >
                <Heart size={20} color={activeTab === 'watchlist' ? THEME.colors.primary : '#999'} />
                <Text style={[styles.tabText, activeTab === 'watchlist' && styles.activeTabText]}>Watchlist</Text>
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.tabItem, activeTab === 'settings' && styles.activeTab]}
                onPress={() => setActiveTab('settings')}
            >
                <Settings size={20} color={activeTab === 'settings' ? THEME.colors.primary : '#999'} />
                <Text style={[styles.tabText, activeTab === 'settings' && styles.activeTabText]}>Settings</Text>
            </TouchableOpacity>
        </View>
    );



    const renderPlaceholderTab = (title: string, icon: any) => (
        <View style={styles.emptyState}>
            {icon}
            <Text style={styles.emptyTitle}>No {title} Yet</Text>
            <Text style={styles.emptySubtitle}>Items will appear here once you interact with the app.</Text>
        </View>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {renderHeader()}
            {renderTabs()}

            <ScrollView contentContainerStyle={{ paddingBottom: 100 }} showsVerticalScrollIndicator={false}>
                {activeTab === 'settings' && (
                    <View style={styles.contentContainer}>
                        <Text style={styles.sectionTitle}>App Settings</Text>

                        <View style={styles.settingRow}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconBox, { backgroundColor: isDarkMode ? '#333' : '#E3F2FD' }]}>
                                    <Moon size={20} color={colors.primary} />
                                </View>
                                <Text style={styles.settingLabel}>Dark Mode</Text>
                            </View>
                            <Switch
                                value={isDarkMode}
                                onValueChange={toggleTheme}
                                trackColor={{ true: colors.primary, false: '#767577' }}
                                thumbColor={isDarkMode ? "#fff" : "#f4f3f4"}
                            />
                        </View>

                        {(user?.email === 'admin@jamautobid.com' || profile?.role === 'admin') && (
                            <TouchableOpacity style={styles.settingRow} onPress={() => (navigation as any).navigate('AdminDashboard')}>
                                <View style={styles.settingLeft}>
                                    <View style={[styles.iconBox, { backgroundColor: isDarkMode ? '#1B5E20' : '#E8F5E9' }]}>
                                        <ShieldCheck size={20} color={colors.status.success} />
                                    </View>
                                    <Text style={styles.settingLabel}>Admin Dashboard</Text>
                                </View>
                                <ChevronRight size={20} color={colors.text.secondary} />
                            </TouchableOpacity>
                        )}

                        <Text style={[styles.sectionTitle, { marginTop: 30 }]}>Account</Text>

                        <TouchableOpacity style={styles.settingRow} onPress={() => (navigation as any).navigate('CompleteProfile', { isEditing: true })}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconBox, { backgroundColor: isDarkMode ? '#E65100' : '#FFF3E0' }]}>
                                    <User size={20} color="orange" />
                                </View>
                                <Text style={styles.settingLabel}>Personal Information</Text>
                            </View>
                            <ChevronRight size={20} color={colors.text.secondary} />
                        </TouchableOpacity>

                        <TouchableOpacity style={styles.settingRow} onPress={handleSignOut}>
                            <View style={styles.settingLeft}>
                                <View style={[styles.iconBox, { backgroundColor: isDarkMode ? '#B71C1C' : '#FFEBEE' }]}>
                                    <LogOut size={20} color={colors.status.error} />
                                </View>
                                <Text style={[styles.settingLabel, { color: colors.status.error }]}>Sign Out</Text>
                            </View>
                        </TouchableOpacity>

                    </View>
                )}

                {activeTab === 'listings' && (
                    <View style={styles.contentContainer}>
                        {listingsLoading ? (
                            <ActivityIndicator color={THEME.colors.primary} style={{ marginTop: 20 }} />
                        ) : myListings.length > 0 ? (
                            myListings.map(renderListingItem)
                        ) : (
                            renderPlaceholderTab('Listings', <List size={48} color="#ddd" />)
                        )}
                    </View>
                )}

                {activeTab === 'watchlist' && (
                    <View style={styles.contentContainer}>
                        {watchlistLoading ? (
                            <ActivityIndicator color={THEME.colors.primary} style={{ marginTop: 20 }} />
                        ) : watchlist.length > 0 ? (
                            watchlist.map(renderListingItem)
                        ) : (
                            renderPlaceholderTab('Favorites', <Heart size={48} color="#ddd" />)
                        )}
                    </View>
                )}
            </ScrollView>
        </View>
    );
}

const createStyles = (colors: typeof THEME.colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        backgroundColor: colors.surface,
        padding: 20,
        paddingBottom: 0,
    },
    profileRow: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 25,
    },
    avatarContainer: {
        position: 'relative',
        marginRight: 15,
    },
    avatar: {
        width: 80,
        height: 80,
        borderRadius: 40,
        backgroundColor: colors.border,
    },
    editAvatarBtn: {
        position: 'absolute',
        bottom: 0,
        right: 0,
        backgroundColor: colors.primary,
        width: 28,
        height: 28,
        borderRadius: 14,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 2,
        borderColor: colors.surface,
    },
    profileInfo: {
        flex: 1,
    },
    name: {
        fontSize: 22,
        fontWeight: 'bold',
        color: colors.text.primary,
        marginBottom: 4,
    },
    email: {
        fontSize: 14,
        color: colors.text.secondary,
        marginBottom: 8,
    },
    roleBadge: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.status.info + '20', // Add transparency
        alignSelf: 'flex-start',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 12,
        gap: 4,
    },
    roleText: {
        fontSize: 12,
        color: colors.primary,
        fontWeight: '600',
    },
    statsContainer: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: 12,
        paddingVertical: 15,
        borderWidth: 1,
        borderColor: colors.border,
        marginBottom: 20,
        // Shadow
        shadowColor: "#000",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 5,
        elevation: 2,
    },
    statBox: {
        flex: 1,
        alignItems: 'center',
    },
    statValue: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text.primary,
        marginBottom: 4,
    },
    statLabel: {
        fontSize: 12,
        color: colors.text.secondary,
    },
    statDivider: {
        width: 1,
        backgroundColor: colors.border,
        height: '60%',
        alignSelf: 'center',
    },
    tabBar: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
    },
    tabItem: {
        flex: 1,
        alignItems: 'center',
        paddingVertical: 15,
        borderBottomWidth: 2,
        borderBottomColor: 'transparent',
        flexDirection: 'row',
        justifyContent: 'center',
        gap: 8,
    },
    activeTab: {
        borderBottomColor: colors.primary,
    },
    tabText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    activeTabText: {
        color: colors.primary,
    },
    contentContainer: {
        padding: 20,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text.primary,
        marginBottom: 15,
    },
    settingRow: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: colors.surface,
        padding: 15,
        borderRadius: 12,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.border,
    },
    settingLeft: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 15,
    },
    iconBox: {
        width: 40,
        height: 40,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    settingLabel: {
        fontSize: 16,
        color: colors.text.primary,
        fontWeight: '500',
    },
    emptyState: {
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 50,
        gap: 10,
    },
    emptyTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: colors.text.secondary,
        marginTop: 10,
    },
    emptySubtitle: {
        fontSize: 14,
        color: colors.text.secondary,
        textAlign: 'center',
        maxWidth: 250,
    },
    listingCard: {
        flexDirection: 'row',
        backgroundColor: colors.surface,
        borderRadius: 12,
        padding: 10,
        marginBottom: 12,
        borderWidth: 1,
        borderColor: colors.border,
        ...THEME.shadows.small,
    },
    listingImage: {
        width: 80,
        height: 80,
        borderRadius: 8,
        backgroundColor: colors.border,
    },
    listingContent: {
        flex: 1,
        marginLeft: 12,
        justifyContent: 'center',
    },
    listingHeader: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 4,
    },
    listingTitle: {
        fontSize: 16,
        fontWeight: '600',
        color: colors.text.primary,
        flex: 1,
        marginRight: 8,
    },
    statusBadge: {
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
    },
    statusText: {
        fontSize: 10,
        fontWeight: 'bold',
    },
    listingPrice: {
        fontSize: 14,
        fontWeight: 'bold',
        color: colors.primary,
        marginBottom: 8,
    },
    listingFooter: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
    },
    viewCount: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    viewCountText: {
        fontSize: 12,
        color: colors.text.secondary,
    },
    dateText: {
        fontSize: 12,
        color: colors.text.secondary,
    },
});
