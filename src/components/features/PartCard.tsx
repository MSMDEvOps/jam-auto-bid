import React from 'react';
import { View, Text, Image, StyleSheet, TouchableOpacity } from 'react-native';
import { Part } from '../../data/dummyParts';
import { Tag, Box } from 'lucide-react-native'; // Box for stock, Tag for Part #
import { THEME } from '../../constants/theme';
import { useHaptics } from '../../hooks/useHaptics';

interface PartCardProps {
    part: Part;
    onPress: (part: Part) => void;
}

export default function PartCard({ part, onPress }: PartCardProps) {
    const haptics = useHaptics();

    const handlePress = () => {
        haptics.medium();
        onPress(part);
    };

    const formatCurrency = (amount: number) => {
        return '$' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    };

    const getConditionColor = (condition: string | null | undefined) => {
        if (!condition) return THEME.colors.status.warning;
        if (condition.includes('New')) return THEME.colors.status.success;
        if (condition.includes('Like New')) return THEME.colors.primary;
        if (condition.includes('Good')) return THEME.colors.status.info;
        return THEME.colors.status.warning; // Salvage/Other
    };

    return (
        <TouchableOpacity
            style={styles.card}
            onPress={handlePress}
            activeOpacity={0.9}
        >
            <Image
                source={{ uri: part.images?.[0] || part.image_url || 'https://via.placeholder.com/150' }}
                style={styles.image}
            />

            <View style={styles.badgeContainer}>
                <View style={[styles.badge, { backgroundColor: getConditionColor(part.condition) }]}>
                    <Text style={styles.badgeText}>{part.condition}</Text>
                </View>
                {part.stock_quantity < 5 && (
                    <View style={[styles.badge, styles.lowStock]}>
                        <Text style={styles.badgeText}>Low Stock</Text>
                    </View>
                )}
            </View>

            <View style={styles.content}>
                <Text style={styles.category}>{part.category}</Text>
                <Text style={styles.title} numberOfLines={2}>{part.title}</Text>
                <Text style={styles.price}>{formatCurrency(part.price)}</Text>

                <View style={styles.footer}>
                    {part.seller_name && (
                        <View style={styles.sellerRow}>
                            <Text style={styles.sellerLabel}>Seller:</Text>
                            <Text style={styles.sellerName}>{part.seller_name}</Text>
                        </View>
                    )}
                    <View style={styles.infoRow}>
                        <Tag size={14} color={THEME.colors.text.secondary} />
                        <Text style={styles.infoText}>MPN: {part.part_number}</Text>
                    </View>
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
        // Flexible width logic could be handled by parent, but basic block is fine
    },
    image: {
        width: '100%',
        height: 160,
        resizeMode: 'cover',
    },
    badgeContainer: {
        position: 'absolute',
        top: 10,
        left: 10,
        flexDirection: 'row',
        gap: 6,
        flexWrap: 'wrap',
    },
    badge: {
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: THEME.borderRadius.s,
        ...THEME.shadows.small,
    },
    lowStock: {
        backgroundColor: THEME.colors.status.error,
    },
    badgeText: {
        color: '#fff',
        fontSize: 10,
        fontWeight: '700',
        textTransform: 'uppercase',
    },
    content: {
        padding: THEME.spacing.m,
    },
    category: {
        fontSize: 12,
        fontWeight: '600',
        color: THEME.colors.primary,
        marginBottom: 4,
        textTransform: 'uppercase',
    },
    title: {
        fontSize: 16,
        fontWeight: '700',
        color: THEME.colors.text.primary,
        marginBottom: 8,
        height: 40, // Fixed height for 2 lines roughly
    },
    price: {
        fontSize: 18,
        fontWeight: '800',
        color: THEME.colors.text.primary,
        marginBottom: 12,
    },
    footer: {
        borderTopWidth: 1,
        borderTopColor: THEME.colors.border,
        paddingTop: 8,
    },
    infoRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
    },
    infoText: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
        fontWeight: '500',
    },
    sellerRow: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        marginBottom: 6,
    },
    sellerLabel: {
        fontSize: 11,
        color: '#888',
    },
    sellerName: {
        fontSize: 11,
        fontWeight: '600',
        color: THEME.colors.text.primary,
    },
});
