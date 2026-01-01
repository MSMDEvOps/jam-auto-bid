import React from 'react';
import { View, Text, Image, ScrollView, StyleSheet, TouchableOpacity, SafeAreaView, Dimensions } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { MapPin, Calendar, Gauge, ArrowLeft, Heart, ShieldAlert } from 'lucide-react-native';
import { Vehicle } from '../../data/dummyVehicles';
import { THEME } from '../../constants/theme';
import AnimatedButton from '../../components/common/AnimatedButton';

type DetailScreenRouteProp = RouteProp<{ params: { vehicle: Vehicle } }, 'params'>;

export default function VehicleDetailScreen() {
    const navigation = useNavigation();
    const route = useRoute<DetailScreenRouteProp>();
    const { vehicle } = route.params;

    const formatCurrency = (amount: number) => {
        return '$' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    };

    return (
        <View style={styles.container}>
            <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                {/* Image Header */}
                <View style={styles.imageContainer}>
                    <Image source={{ uri: vehicle.image }} style={styles.image} />
                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <ArrowLeft size={24} color={THEME.colors.text.primary} />
                    </TouchableOpacity>
                </View>

                {/* Content */}
                <View style={styles.content}>
                    <View style={styles.header}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.condition}>{vehicle.condition}</Text>
                            <Text style={styles.title}>{vehicle.title}</Text>
                        </View>
                        <TouchableOpacity style={styles.favButton}>
                            <Heart size={24} color={THEME.colors.text.primary} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.price}>{formatCurrency(vehicle.price)}</Text>

                    {/* Quick Specs */}
                    <View style={styles.specsContainer}>
                        <View style={styles.specItem}>
                            <Calendar size={20} color={THEME.colors.text.secondary} />
                            <Text style={styles.specLabel}>{vehicle.year}</Text>
                        </View>
                        <View style={styles.specLine} />
                        <View style={styles.specItem}>
                            <Gauge size={20} color={THEME.colors.text.secondary} />
                            <Text style={styles.specLabel}>{vehicle.mileage.toLocaleString()} km</Text>
                        </View>
                        <View style={styles.specLine} />
                        <View style={styles.specItem}>
                            <MapPin size={20} color={THEME.colors.text.secondary} />
                            <Text style={styles.specLabel}>{vehicle.location}</Text>
                        </View>
                    </View>

                    {/* Description Section */}
                    <Text style={styles.sectionTitle}>Description</Text>
                    <Text style={styles.description}>
                        This {vehicle.year} {vehicle.make} {vehicle.model} is in {vehicle.condition.toLowerCase()} condition.
                        Located in {vehicle.location}. Great opportunity for buyers looking for a reliable vehicle at a competitive price.
                    </Text>

                    {vehicle.condition === 'Damaged' && (
                        <View style={styles.warningBox}>
                            <ShieldAlert size={24} color={THEME.colors.status.error} />
                            <Text style={styles.warningText}>
                                This vehicle is sold as damaged/wrecked. Please inspect carefully before bidding.
                            </Text>
                        </View>
                    )}

                </View>
            </ScrollView>

            {/* Action Bar */}
            <SafeAreaView style={styles.bottomBar}>
                <View style={styles.actionButtons}>
                    <AnimatedButton
                        title="Make Offer"
                        onPress={() => (navigation as any).navigate('Negotiation', {
                            vehicle,
                            otherUserName: 'Seller', // Should be fetched from vehicle.seller_id
                            subjectType: 'vehicle',
                            // conversationId will be resolved in NegotiationScreen or checked before navigating (ideal)
                            // For now, we pass context and let NegotiationScreen handle lookup
                        })}
                        variant="secondary"
                        style={{ flex: 1 }}
                        textStyle={{ color: THEME.colors.text.primary }}
                    />
                    <AnimatedButton
                        title="Buy Now"
                        onPress={() => console.log('Buy Now')}
                        variant="primary"
                        style={{ flex: 1 }}
                    />
                </View>
            </SafeAreaView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
    },
    imageContainer: {
        height: 350,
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
        backgroundColor: 'rgba(255,255,255,0.9)',
        justifyContent: 'center',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    content: {
        padding: THEME.spacing.l,
        paddingBottom: 100,
        borderTopLeftRadius: THEME.borderRadius.xl,
        borderTopRightRadius: THEME.borderRadius.xl,
        marginTop: -30,
        backgroundColor: THEME.colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    condition: {
        ...THEME.typography.caption,
        color: THEME.colors.text.secondary,
        textTransform: 'uppercase',
        fontWeight: '700',
        marginBottom: 4,
    },
    title: {
        ...THEME.typography.h2,
        color: THEME.colors.text.primary,
        lineHeight: 30,
    },
    favButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: THEME.colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    price: {
        ...THEME.typography.h1,
        color: THEME.colors.primary,
        marginBottom: 24,
    },
    specsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: THEME.colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 24,
        ...THEME.shadows.small,
    },
    specItem: {
        alignItems: 'center',
        flex: 1,
    },
    specLabel: {
        marginTop: 6,
        fontWeight: '600',
        color: THEME.colors.text.secondary,
        fontSize: 12,
    },
    specLine: {
        width: 1,
        backgroundColor: THEME.colors.border,
        height: '80%',
        alignSelf: 'center',
    },
    sectionTitle: {
        ...THEME.typography.h3,
        marginBottom: 10,
        color: THEME.colors.text.primary,
    },
    description: {
        ...THEME.typography.body,
        color: THEME.colors.text.secondary,
        marginBottom: 20,
    },
    warningBox: {
        backgroundColor: '#FFF5F5',
        padding: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: '#FFE0E0',
        flexDirection: 'row',
        alignItems: 'center',
    },
    warningText: {
        marginLeft: 10,
        color: THEME.colors.status.error,
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: THEME.colors.surface,
        borderTopWidth: 1,
        borderTopColor: THEME.colors.border,
        paddingVertical: 10,
        paddingHorizontal: 20,
        ...THEME.shadows.large,
    },
    actionButtons: {
        flexDirection: 'row',
        gap: 12,
    },
});
