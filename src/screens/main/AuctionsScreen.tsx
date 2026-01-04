import React, { useEffect, useState } from 'react';
import { View, StyleSheet, SafeAreaView, Text, ActivityIndicator } from 'react-native';
import VehicleList from '../../components/features/VehicleList';
import { supabase } from '../../services/supabase';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { THEME } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { getDisplayName } from '../../utils/userUtils';

type NavigationProp = StackNavigationProp<RootStackParamList, 'AuctionDetail'>;

export default function AuctionsScreen() {
    const navigation = useNavigation<NavigationProp>();
    const { colors } = useTheme();
    const styles = React.useMemo(() => createStyles(colors), [colors]);

    const [auctionVehicles, setAuctionVehicles] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchAuctions();

        // Subscribe to changes
        const channel = supabase.channel('public:vehicles')
            .on('postgres_changes', { event: '*', schema: 'public', table: 'vehicles', filter: 'is_auction=eq.true' }, () => {
                fetchAuctions();
            })
            .subscribe();

        return () => { supabase.removeChannel(channel); };
    }, []);

    const fetchAuctions = async () => {
        try {
            const { data, error } = await supabase
                .from('vehicles')
                .select('*, profiles(full_name, account_type, business_name)')
                .eq('is_auction', true)
                .eq('status', 'approved')
                .order('auction_end_time', { ascending: true }); // Ending soonest first

            if (error) throw error;

            const mappedData = (data || []).map((v: any) => ({
                ...v,
                seller_name: getDisplayName(v.profiles)
            }));

            setAuctionVehicles(mappedData);
        } catch (error) {
            console.error('Error fetching auctions:', error);
        } finally {
            setLoading(false);
        }
    };

    const handlePress = (vehicle: any) => {
        navigation.navigate('AuctionDetail', { vehicle });
    };

    return (
        <SafeAreaView style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>Live Auctions</Text>
                <View style={styles.liveBadge}>
                    <Text style={styles.liveText}>LIVE</Text>
                </View>
            </View>

            {loading ? (
                <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                    <ActivityIndicator size="large" color={colors.primary} />
                </View>
            ) : (
                <VehicleList vehicles={auctionVehicles} onVehiclePress={handlePress} />
            )}
        </SafeAreaView>
    );
}

const createStyles = (colors: typeof THEME.colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    header: {
        padding: THEME.spacing.l,
        flexDirection: 'row',
        alignItems: 'center',
        gap: THEME.spacing.m,
        backgroundColor: colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: colors.border,
        ...THEME.shadows.small,
    },
    title: {
        ...THEME.typography.h1,
        fontSize: 28,
        color: colors.text.primary,
    },
    liveBadge: {
        backgroundColor: colors.status.error,
        paddingHorizontal: THEME.spacing.s,
        paddingVertical: 4,
        borderRadius: THEME.borderRadius.s,
    },
    liveText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 12,
        letterSpacing: 1,
    },
});
