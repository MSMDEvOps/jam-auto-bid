import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity, ScrollView, Dimensions } from 'react-native';
import { Vehicle } from '../../data/dummyVehicles';
import { MapPin, Clock } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import { useHaptics } from '../../hooks/useHaptics';
import { useTheme } from '../../hooks/useTheme';

interface VehicleCardProps {
    vehicle: Vehicle;
    onPress: (vehicle: Vehicle) => void;
    imageWidth?: number;
}

const { width: windowWidth } = Dimensions.get('window');

export default function VehicleCard({ vehicle, onPress, imageWidth }: VehicleCardProps) {
    const haptics = useHaptics();
    const { colors } = useTheme();
    const styles = React.useMemo(() => createStyles(colors), [colors]);
    const [activeImageIndex, setActiveImageIndex] = React.useState(0);

    // Calculate actual card width (default to window width minus padding if not provided)
    const cardWidth = imageWidth || (windowWidth - (THEME.spacing.m * 2));

    const handlePress = () => {
        haptics.medium();
        onPress(vehicle);
    };

    const formatCurrency = (amount: number) => {
        return '$' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    };

    const getConditionColor = (condition: string) => {
        switch (condition) {
            case 'New': return colors.status.success;
            case 'Used': return colors.primary;
            case 'Damaged': return colors.status.error;
            case 'As-Is': return colors.status.warning;
            default: return colors.text.secondary;
        }
    };

    // Resolve images: check array, then single url, then legacy image, then placeholder
    const images = (vehicle as any).images && (vehicle as any).images.length > 0
        ? (vehicle as any).images
        : [(vehicle as any).image_url || vehicle.image || 'https://via.placeholder.com/200'];

    return (
        <View style={[styles.card, { width: cardWidth }]}>
            {/* Image Carousel */}
            <View style={[styles.imageContainer, { width: cardWidth }]}>
                <ScrollView
                    horizontal
                    pagingEnabled
                    showsHorizontalScrollIndicator={false}
                    decelerationRate="fast"
                    scrollEventThrottle={16}
                    disableIntervalMomentum={true}
                    snapToInterval={cardWidth} // Explicit snap size
                    contentContainerStyle={{ width: cardWidth * images.length }} // Strict content width
                    onScroll={(e) => {
                        const slide = Math.round(e.nativeEvent.contentOffset.x / cardWidth);
                        if (slide !== activeImageIndex) setActiveImageIndex(slide);
                    }}
                    style={{ width: cardWidth, height: 200 }}
                >
                    {images.map((img: string, index: number) => (
                        <TouchableOpacity
                            key={index}
                            activeOpacity={0.9}
                            onPress={handlePress}
                            style={{ width: cardWidth, height: 200 }}
                        >
                            <Image
                                source={{ uri: img }}
                                style={{ width: cardWidth, height: 200, resizeMode: 'cover' }}
                            />
                        </TouchableOpacity>
                    ))}
                </ScrollView>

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

                {/* Pagination Dots */}
                {images.length > 1 && (
                    <View style={styles.pagination}>
                        {images.map((_: any, i: number) => (
                            <View key={i} style={[styles.dot, i === activeImageIndex && styles.activeDot]} />
                        ))}
                    </View>
                )}
            </View>

            <TouchableOpacity
                activeOpacity={0.7}
                onPress={handlePress}
                style={styles.content}
            >
                <Text style={styles.title} numberOfLines={1}>{vehicle.title}</Text>
                <Text style={styles.price}>{formatCurrency(vehicle.price)}</Text>

                <View style={styles.footer}>
                    {vehicle.seller_name && (
                        <View style={styles.sellerRow}>
                            <Text style={styles.sellerLabel}>Seller:</Text>
                            <Text style={styles.sellerName}>{vehicle.seller_name}</Text>
                        </View>
                    )}
                    <View style={styles.location}>
                        <MapPin size={14} color={colors.text.secondary} />
                        <Text style={styles.locationText}>{vehicle.location || 'JA'}</Text>
                    </View>
                </View>
            </TouchableOpacity>
        </View>
    );
}

const createStyles = (colors: typeof THEME.colors) => StyleSheet.create({
    card: {
        backgroundColor: colors.surface,
        borderRadius: THEME.borderRadius.m,
        marginBottom: THEME.spacing.m,
        ...THEME.shadows.medium,
        overflow: 'hidden',
    },
    imageContainer: {
        height: 200,
        position: 'relative',
    },
    carousel: {
        flex: 1,
    },
    image: {
        height: 200,
        resizeMode: 'cover',
    },
    badgeContainer: {
        position: 'absolute',
        top: 12,
        left: 12,
        flexDirection: 'row',
        gap: 8,
        pointerEvents: 'none', // Allow clicks through badges?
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
    pagination: {
        position: 'absolute',
        bottom: 10,
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'center',
        gap: 6,
    },
    dot: {
        width: 6,
        height: 6,
        borderRadius: 3,
        backgroundColor: 'rgba(255,255,255,0.5)',
    },
    activeDot: {
        backgroundColor: '#fff',
        width: 16,
    },
    content: {
        padding: THEME.spacing.m,
    },
    title: {
        ...THEME.typography.h3,
        fontSize: 18,
        marginBottom: 4,
        color: colors.text.primary,
    },
    price: {
        fontSize: 20,
        fontWeight: '800',
        color: colors.primary,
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
        color: colors.text.secondary,
        fontSize: 13,
    },
    mileage: {
        ...THEME.typography.caption,
        fontWeight: '500',
        color: colors.text.secondary,
        fontSize: 13,
    },
    sellerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    sellerLabel: {
        fontSize: 12,
        color: '#888',
    },
    sellerName: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text.primary,
    },
});
