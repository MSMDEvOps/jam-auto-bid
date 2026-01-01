import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Vehicle } from '../../data/dummyVehicles';
import { MapPin, Clock } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import { useHaptics } from '../../hooks/useHaptics';

interface VehicleCardProps {
    vehicle: Vehicle;
    onPress: (vehicle: Vehicle) => void;
}

export default function VehicleCard({ vehicle, onPress }: VehicleCardProps) {
    const haptics = useHaptics();

    const handlePress = () => {
        haptics.medium();
        onPress(vehicle);
    };

    const formatCurrency = (amount: number) => {
        return '$' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    };

    const getConditionColor = (condition: string) => {
        switch (condition) {
            case 'New': return THEME.colors.status.success;
            case 'Used': return THEME.colors.primary;
            case 'Damaged': return THEME.colors.status.error;
            case 'As-Is': return THEME.colors.status.warning;
            default: return THEME.colors.text.secondary;
        }
    };

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={handlePress}
            activeOpacity={0.9}
        >
            <Image source={{ uri: vehicle.image }} style={styles.image} />

            <View style={styles.badgeContainer}>
                <View style={[styles.badge, { backgroundColor: getConditionColor(vehicle.condition) }]}>
                    <Text style={styles.badgeText}>{vehicle.condition}</Text>
                </View>
                {vehicle.endTime && (
                    <View style={[styles.badge, styles.auction]}>
                        <Clock size={12} color="#fff" style={{ marginRight: 4 }} />
                        <Text style={styles.badgeText}>Auction</Text>
                    </View>
                )}
            </View>

            <View style={styles.content}>
                <Text style={styles.title} numberOfLines={1}>{vehicle.title}</Text>
                <Text style={styles.price}>{formatCurrency(vehicle.price)}</Text>

                <View style={styles.footer}>
                    <View style={styles.location}>
                        <MapPin size={14} color={THEME.colors.text.secondary} />
                        <Text style={styles.locationText}>{vehicle.location}</Text>
                    </View>
                    <Text style={styles.mileage}>{vehicle.mileage.toLocaleString()} km</Text>
                </View>
            </View>
        </TouchableOpacity>
    );
}

const styles = StyleSheet.create({
    card: {
        backgroundColor: THEME.colors.surface,
        borderRadius: THEME.borderRadius.m,
        marginBottom: THEME.spacing.m,
        ...THEME.shadows.medium,
        overflow: 'hidden',
    },
    image: {
        width: '100%',
        height: 200,
        resizeMode: 'cover',
    },
    badgeContainer: {
        position: 'absolute',
        top: 12,
        left: 12,
        flexDirection: 'row',
        gap: 8,
    },
    badge: {
        paddingHorizontal: 10,
        paddingVertical: 5,
        borderRadius: THEME.borderRadius.s,
        flexDirection: 'row',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    auction: {
        backgroundColor: THEME.colors.status.info
    },
    badgeText: {
        color: '#fff',
        fontSize: 11,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    content: {
        padding: THEME.spacing.m,
    },
    title: {
        ...THEME.typography.h3,
        fontSize: 18,
        marginBottom: 4,
        color: THEME.colors.text.primary,
    },
    price: {
        fontSize: 20,
        fontWeight: '800',
        color: THEME.colors.primary,
        marginBottom: 12,
    },
    footer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginTop: 4,
    },
    location: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    locationText: {
        ...THEME.typography.caption,
        marginLeft: 4,
        fontWeight: '500',
    },
    mileage: {
        ...THEME.typography.caption,
        fontWeight: '500',
    },
});
