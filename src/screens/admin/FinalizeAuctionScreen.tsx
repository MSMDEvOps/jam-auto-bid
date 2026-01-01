import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TextInput, TouchableOpacity, Alert, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { THEME } from '../../constants/theme';
import { supabase } from '../../services/supabase';
import { ArrowLeft, Calculator, Send, DollarSign, Truck, FileText } from 'lucide-react-native';

type RouteProps = RouteProp<RootStackParamList, 'FinalizeAuction'>;

export default function FinalizeAuctionScreen() {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation();
    const { vehicleId } = route.params;

    const [loading, setLoading] = useState(true);
    const [vehicle, setVehicle] = useState<any>(null);
    const [winningBid, setWinningBid] = useState<any>(null);
    const [submitting, setSubmitting] = useState(false);

    // Form State
    const [transportFee, setTransportFee] = useState('');
    const [otherFee, setOtherFee] = useState('');
    const [otherFeeDesc, setOtherFeeDesc] = useState('');

    useEffect(() => {
        fetchAuctionDetails();
    }, [vehicleId]);

    const fetchAuctionDetails = async () => {
        try {
            // Get Vehicle
            const { data: vData, error: vError } = await supabase
                .from('vehicles')
                .select('*')
                .eq('id', vehicleId)
                .single();
            if (vError) throw vError;
            setVehicle(vData);

            // Get Winning Bid
            const { data: bData, error: bError } = await supabase
                .from('bids')
                .select('*, profiles(full_name, email)')
                .eq('vehicle_id', vehicleId)
                .order('amount', { ascending: false })
                .limit(1)
                .single();

            // If no bids, bData might be null or error depending on supabase version/config
            // But we handle it:
            if (bData) {
                setWinningBid(bData);
            }
        } catch (error) {
            console.error('Error fetching details:', error);
            Alert.alert('Error', 'Could not load auction details');
        } finally {
            setLoading(false);
        }
    };

    const handleFinalize = async () => {
        if (!winningBid) {
            Alert.alert('Error', 'No winning bid found. Cannot finalize.');
            return;
        }

        Alert.alert(
            'Confirm Finalization',
            'This will mark the item as SOLD and send the official invoice message to the winner. Correct?',
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Send Invoice',
                    onPress: processFinalization
                }
            ]
        );
    };

    const processFinalization = async () => {
        setSubmitting(true);
        try {
            const { data, error } = await supabase.rpc('finalize_auction_sale', {
                p_vehicle_id: vehicleId,
                p_transport_fee: parseFloat(transportFee) || 0,
                p_other_fee: parseFloat(otherFee) || 0,
                p_other_fee_desc: otherFeeDesc || null
            });

            if (error) throw error;

            if (data && data.success) {
                Alert.alert('Success', 'Auction finalized and winner notified!', [
                    { text: 'OK', onPress: () => navigation.goBack() }
                ]);
            } else {
                throw new Error(data?.message || 'Unknown error');
            }

        } catch (error: any) {
            console.error('Finalize error:', error);
            Alert.alert('Error', error.message || 'Failed to finalize auction');
        } finally {
            setSubmitting(false);
        }
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-JM', { style: 'currency', currency: 'JMD', minimumFractionDigits: 0 }).format(amount);
    };

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator size="large" color={THEME.colors.primary} />
            </View>
        );
    }

    if (!vehicle) {
        return (
            <View style={styles.center}>
                <Text>Vehicle not found</Text>
            </View>
        );
    }

    // Calculations
    const bidAmount = winningBid ? winningBid.amount : 0;
    const bidFee = bidAmount * 0.015;
    const transport = parseFloat(transportFee) || 0;
    const other = parseFloat(otherFee) || 0;
    const total = bidAmount + bidFee + transport + other;

    return (
        <KeyboardAvoidingView
            style={styles.container}
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            keyboardVerticalOffset={Platform.OS === 'ios' ? 100 : 0}
        >
            <View style={styles.header}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ArrowLeft size={24} color={THEME.colors.text.primary} />
                </TouchableOpacity>
                <Text style={styles.headerTitle}>Finalize Auction</Text>
            </View>

            <ScrollView contentContainerStyle={styles.content}>

                {/* 1. Auction Summary */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Auction Result</Text>
                    <Text style={styles.vehicleTitle}>{vehicle.year} {vehicle.make} {vehicle.model}</Text>

                    <View style={styles.row}>
                        <Text style={styles.label}>Winner:</Text>
                        <Text style={styles.value}>{winningBid?.profiles?.full_name || 'Unknown'}</Text>
                    </View>
                    <View style={styles.row}>
                        <Text style={styles.label}>Winning Bid:</Text>
                        <Text style={[styles.value, { color: THEME.colors.primary, fontWeight: 'bold' }]}>
                            {formatCurrency(bidAmount)}
                        </Text>
                    </View>
                </View>

                {/* 2. Fee Inputs */}
                <View style={styles.card}>
                    <Text style={styles.cardTitle}>Fee Adjustment</Text>

                    {/* A. Bidding Fee (Fixed) */}
                    <View style={styles.feeRow}>
                        <View style={styles.feeLabelWrap}>
                            <Calculator size={18} color="#666" />
                            <View>
                                <Text style={styles.feeName}>Auction Fee (1.5%)</Text>
                                <Text style={styles.feeSub}>Auto-calculated</Text>
                            </View>
                        </View>
                        <Text style={styles.feeValue}>{formatCurrency(bidFee)}</Text>
                    </View>

                    <View style={styles.divider} />

                    {/* B. Transport Fee */}
                    <View style={styles.inputContainer}>
                        <View style={styles.inputLabelWrap}>
                            <Truck size={18} color="#666" />
                            <Text style={styles.inputLabel}>Transportation Fee</Text>
                        </View>
                        <View style={styles.inputWrap}>
                            <DollarSign size={16} color="#999" style={{ marginLeft: 8 }} />
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                keyboardType="numeric"
                                value={transportFee}
                                onChangeText={setTransportFee}
                            />
                        </View>
                    </View>

                    {/* C. Other Fees */}
                    <View style={styles.inputContainer}>
                        <View style={styles.inputLabelWrap}>
                            <FileText size={18} color="#666" />
                            <Text style={styles.inputLabel}>Other Fees</Text>
                        </View>
                        <TextInput
                            style={[styles.input, { flex: 1, marginBottom: 8, height: 40, borderWidth: 1, borderColor: '#eee', borderRadius: 8, paddingHorizontal: 8 }]}
                            placeholder="Description (e.g. Storage)"
                            value={otherFeeDesc}
                            onChangeText={setOtherFeeDesc}
                        />
                        <View style={styles.inputWrap}>
                            <DollarSign size={16} color="#999" style={{ marginLeft: 8 }} />
                            <TextInput
                                style={styles.input}
                                placeholder="0.00"
                                keyboardType="numeric"
                                value={otherFee}
                                onChangeText={setOtherFee}
                            />
                        </View>
                    </View>

                </View>

                {/* 3. Total Preview */}
                <View style={[styles.card, { backgroundColor: THEME.colors.primary }]}>
                    <Text style={[styles.cardTitle, { color: '#fff' }]}>Total Due</Text>
                    <Text style={styles.bigTotal}>{formatCurrency(total)}</Text>
                    <Text style={{ color: 'rgba(255,255,255,0.8)', fontSize: 12 }}>
                        This amount will be sent to the winner.
                    </Text>
                </View>

            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity
                    style={[styles.submitBtn, submitting && { opacity: 0.7 }]}
                    onPress={handleFinalize}
                    disabled={submitting}
                >
                    {submitting ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <>
                            <Send size={20} color="#fff" style={{ marginRight: 8 }} />
                            <Text style={styles.submitText}>Finalize & Notify Winner</Text>
                        </>
                    )}
                </TouchableOpacity>
            </View>

        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        paddingTop: 60,
        paddingBottom: 20,
        paddingHorizontal: 20,
        backgroundColor: THEME.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: THEME.colors.border,
    },
    backBtn: {
        marginRight: 16,
    },
    headerTitle: {
        fontSize: 20,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
    },
    content: {
        padding: 20,
        paddingBottom: 100,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 16,
        padding: 20,
        marginBottom: 20,
        ...THEME.shadows.small,
    },
    cardTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
        marginBottom: 16,
        opacity: 0.8,
    },
    vehicleTitle: {
        fontSize: 22,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
        marginBottom: 12,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 8,
    },
    label: {
        color: THEME.colors.text.secondary,
        fontSize: 16,
    },
    value: {
        color: THEME.colors.text.primary,
        fontSize: 16,
    },

    // Fees
    feeRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: 16,
    },
    feeLabelWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12,
    },
    feeName: {
        fontSize: 16,
        fontWeight: '600',
        color: THEME.colors.text.primary,
    },
    feeSub: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
    },
    feeValue: {
        fontSize: 16,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
    },
    divider: {
        height: 1,
        backgroundColor: '#eee',
        marginVertical: 16,
    },
    inputContainer: {
        marginBottom: 16,
    },
    inputLabelWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 8,
        marginBottom: 8,
    },
    inputLabel: {
        fontSize: 14,
        fontWeight: '600',
        color: THEME.colors.text.primary,
    },
    inputWrap: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: '#f8f9fa',
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#e0e0e0',
        height: 50,
    },
    input: {
        flex: 1,
        height: '100%',
        paddingHorizontal: 10,
        fontSize: 16,
        color: THEME.colors.text.primary,
    },

    bigTotal: {
        fontSize: 36,
        fontWeight: 'bold',
        color: '#fff',
        marginVertical: 4,
    },

    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        paddingBottom: 40,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    submitBtn: {
        backgroundColor: THEME.colors.primary,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        height: 56,
        borderRadius: 12,
        ...THEME.shadows.medium,
    },
    submitText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
