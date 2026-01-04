import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, TextInput, Alert, KeyboardAvoidingView, Platform, ActivityIndicator } from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '../../navigation/types';
import { ArrowLeft, Clock, DollarSign, AlertCircle } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { useAuthStore } from '../../store/authStore';
import { getDisplayName } from '../../utils/userUtils';

type RouteProps = RouteProp<RootStackParamList, 'AuctionDetail'>;

interface Bid {
    id: string;
    bidder_id: string;
    amount: number;
    created_at: string;
    profiles?: {
        full_name: string;
    };
}

export default function AuctionDetailScreen() {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { vehicle: initialVehicle } = route.params;
    const { user } = useAuthStore();

    const [vehicle, setVehicle] = useState(initialVehicle);
    const [bids, setBids] = useState<Bid[]>([]);
    const [currentPrice, setCurrentPrice] = useState(initialVehicle.price || 0);
    const [timeLeft, setTimeLeft] = useState('');
    const [bidAmount, setBidAmount] = useState('');
    const [loading, setLoading] = useState(true);
    const [isBidding, setIsBidding] = useState(false);

    // FETCH INITIAL DATA
    const fetchAuctionData = useCallback(async () => {
        try {
            // 1. Get latest vehicle data (for end time & price)
            const { data: vehicleData } = await supabase
                .from('vehicles')
                .select('*')
                .eq('id', vehicle.id)
                .single();

            if (vehicleData) {
                setVehicle(vehicleData);
                // If it has a starting bid or current price, use it
                // Logic: price is usually the "current high bid" in auctions
                setCurrentPrice(vehicleData.price || 0);
            }

            // 2. Get Bids
            const { data: bidsData } = await supabase
                .from('bids')
                .select('*, profiles(full_name, account_type, business_name)')
                .eq('vehicle_id', vehicle.id)
                .order('amount', { ascending: false });

            if (bidsData) {
                setBids(bidsData);
                if (bidsData.length > 0) {
                    setCurrentPrice(bidsData[0].amount);
                }
            }
        } catch (error) {
            console.error('Error fetching auction data:', error);
        } finally {
            setLoading(false);
        }
    }, [vehicle.id]);

    useEffect(() => {
        fetchAuctionData();

        // REALTIME SUBSCRIPTION
        const bidSubscription = supabase
            .channel(`auction:${vehicle.id}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'bids',
                    filter: `vehicle_id=eq.${vehicle.id}`,
                },
                (payload) => {
                    // New bid received!
                    console.log('New Bid:', payload.new);
                    fetchAuctionData(); // Refetch everything to get profile names and update timer if soft close happened
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(bidSubscription);
        };
    }, [vehicle.id, fetchAuctionData]);

    // TIMER LOGIC
    useEffect(() => {
        if (!vehicle.auction_end_time) return;

        const interval = setInterval(() => {
            const end = new Date(vehicle.auction_end_time).getTime();
            const now = new Date().getTime();
            const diff = end - now;

            if (diff <= 0) {
                setTimeLeft('Auction Ended');
                clearInterval(interval);
                return;
            }

            const h = Math.floor(diff / (1000 * 60 * 60));
            const m = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
            const s = Math.floor((diff % (1000 * 60)) / 1000);

            // Format for aesthetics
            const pad = (n: number) => n.toString().padStart(2, '0');
            setTimeLeft(`${h}h ${pad(m)}m ${pad(s)}s`);
        }, 1000);

        return () => clearInterval(interval);
    }, [vehicle.auction_end_time]);

    const placeBid = async () => {
        if (!user) {
            Alert.alert('Sign In Required', 'You must be signed in to place a bid.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign In', onPress: () => navigation.navigate('Auth') }
            ]);
            return;
        }

        const amount = parseInt(bidAmount.replace(/[^0-9]/g, ''));
        if (isNaN(amount) || amount <= currentPrice) {
            Alert.alert('Invalid Bid', `Bid must be higher than ${formatCurrency(currentPrice)}`);
            return;
        }

        setIsBidding(true);
        try {
            // 1. Insert Bid
            const { error: bidError } = await supabase
                .from('bids')
                .insert({
                    vehicle_id: vehicle.id,
                    bidder_id: user.id,
                    amount: amount
                });

            if (bidError) throw bidError;

            // 2. Update Vehicle Price (Helpers for consistency)
            const { error: vehicleError } = await supabase
                .from('vehicles')
                .update({ price: amount })
                .eq('id', vehicle.id);

            if (vehicleError) console.error('Error updating vehicle price:', vehicleError);

            setBidAmount('');
            Alert.alert('Success', 'Bid placed successfully!');
            // Realtime listener will handle the UI update

        } catch (error: any) {
            Alert.alert('Error', error.message || 'Failed to place bid');
        } finally {
            setIsBidding(false);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-JM', { style: 'currency', currency: 'JMD', minimumFractionDigits: 0 }).format(amount);
    };

    const getStatusColor = () => {
        if (timeLeft === 'Auction Ended') return THEME.colors.status.error;
        if (timeLeft.includes('0h 0')) return THEME.colors.status.warning; // Last minutes
        return THEME.colors.primary; // Standard
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            {/* Header Image */}
            <View style={styles.imageContainer}>
                <Image source={{ uri: vehicle.image_url || 'https://via.placeholder.com/400' }} style={styles.image} />
                <TouchableOpacity
                    style={styles.backButton}
                    onPress={() => navigation.goBack()}
                >
                    <ArrowLeft size={24} color="#000" />
                </TouchableOpacity>

                <View style={[styles.timerBadge, { backgroundColor: getStatusColor() }]}>
                    <Clock size={16} color="#fff" />
                    <Text style={styles.timerText}>{timeLeft || 'Loading...'}</Text>
                </View>
            </View>

            <ScrollView style={styles.content}>
                <Text style={styles.title}>{vehicle.year} {vehicle.make} {vehicle.model}</Text>
                <Text style={styles.subtitle}>{vehicle.trim}</Text>

                <View style={styles.priceContainer}>
                    <Text style={styles.label}>Current Bid</Text>
                    <Text style={[styles.price, { color: getStatusColor() }]}>
                        {formatCurrency(currentPrice)}
                    </Text>
                </View>

                {/* Bid History */}
                <View style={styles.bidHistory}>
                    <Text style={styles.sectionTitle}>Live Bids ({bids.length})</Text>

                    {loading ? (
                        <ActivityIndicator color={THEME.colors.primary} />
                    ) : bids.length === 0 ? (
                        <Text style={styles.emptyText}>No bids yet. Be the first!</Text>
                    ) : (
                        bids.map((bid) => (
                            <View key={bid.id} style={styles.bidRow}>
                                <View style={styles.bidderInfo}>
                                    <Text style={styles.bidUser}>
                                        {bid.bidder_id === user?.id ? 'You' : getDisplayName(bid.profiles)}
                                    </Text>
                                    <Text style={styles.bidTime}>
                                        {new Date(bid.created_at).toLocaleTimeString()}
                                    </Text>
                                </View>
                                <Text style={styles.bidAmount}>{formatCurrency(bid.amount)}</Text>
                            </View>
                        ))
                    )}
                </View>
            </ScrollView>

            {/* Bidding Controls (Only if Active) */}
            {vehicle.status === 'active' && timeLeft !== 'Auction Ended' && (
                <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                    <View style={styles.inputWrapper}>
                        <DollarSign size={20} color="#666" />
                        <TextInput
                            style={styles.input}
                            placeholder={`Inc. ${formatCurrency(currentPrice + 100)}`}
                            keyboardType="numeric"
                            value={bidAmount}
                            onChangeText={setBidAmount}
                        />
                    </View>
                    <TouchableOpacity
                        style={[styles.bidButton, isBidding && { opacity: 0.7 }]}
                        onPress={placeBid}
                        disabled={isBidding}
                    >
                        {isBidding ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.bidButtonText}>Place Bid</Text>
                        )}
                    </TouchableOpacity>
                </View>
            )}

            {/* Admin Controls (Only if Ended + Admin + Pending Review) */}
            {/* Note: In a real app we'd check isAdmin here. For now hidden unless appropriate. 
                We will build a separate dedicated admin screen for finalizing, so we might just show a status here.
            */}
            {timeLeft === 'Auction Ended' && (
                <View style={[styles.footer, { backgroundColor: '#f8f9fa' }]}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', width: '100%' }}>
                        <AlertCircle size={20} color={THEME.colors.status.info} style={{ marginRight: 8 }} />
                        <Text style={{ color: THEME.colors.text.secondary }}>Auction Ended. Processing results...</Text>
                    </View>
                </View>
            )}

        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    imageContainer: {
        height: 250,
        width: '100%',
        position: 'relative',
    },
    image: {
        width: '100%',
        height: '100%',
        resizeMode: 'cover',
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.8)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    timerBadge: {
        position: 'absolute',
        bottom: 20,
        right: 20,
        paddingHorizontal: 12,
        paddingVertical: 6,
        borderRadius: 20,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    timerText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 14,
    },
    content: {
        flex: 1,
        padding: 20,
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
    },
    subtitle: {
        fontSize: 16,
        color: THEME.colors.text.secondary,
        marginBottom: 20,
    },
    priceContainer: {
        marginBottom: 30,
        alignItems: 'center',
    },
    label: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    price: {
        fontSize: 42,
        fontWeight: 'bold',
        color: THEME.colors.primary,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 15,
        color: THEME.colors.text.primary,
    },
    bidHistory: {
        backgroundColor: '#f8f9fa',
        borderRadius: 16,
        padding: 20,
        minHeight: 200,
    },
    bidRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingVertical: 12,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    bidderInfo: {
        flex: 1,
    },
    bidUser: {
        fontWeight: '600',
        color: THEME.colors.text.primary,
        fontSize: 16,
    },
    bidTime: {
        color: THEME.colors.text.light,
        fontSize: 12,
        marginTop: 2,
    },
    bidAmount: {
        fontWeight: 'bold',
        color: THEME.colors.primary,
        fontSize: 16,
    },
    emptyText: {
        textAlign: 'center',
        color: THEME.colors.text.secondary,
        marginTop: 20,
        fontStyle: 'italic',
    },
    footer: {
        padding: 20,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        flexDirection: 'row',
        gap: 15,
        backgroundColor: '#fff',
    },
    inputWrapper: {
        flex: 1,
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
        borderRadius: 12,
        paddingHorizontal: 15,
        borderWidth: 1,
        borderColor: '#e0e0e0',
    },
    input: {
        flex: 1,
        height: 54,
        marginLeft: 10,
        fontSize: 18,
        fontWeight: '600',
    },
    bidButton: {
        backgroundColor: THEME.colors.primary,
        paddingHorizontal: 24,
        justifyContent: 'center',
        borderRadius: 12,
        minWidth: 120,
        alignItems: 'center',
        ...THEME.shadows.medium,
    },
    bidButtonText: {
        color: '#fff',
        fontWeight: 'bold',
        fontSize: 16,
    },
});
