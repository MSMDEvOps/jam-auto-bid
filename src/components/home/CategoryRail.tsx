import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Car, Truck, Bike, Bus, Tractor, Ship } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import { useHaptics } from '../../hooks/useHaptics';

// Defining Categories with unique colors
const CATEGORIES = [
    { id: 'sedan', label: 'Cars', Icon: Car, color: '#E3F2FD', iconColor: '#1E88E5' }, // Blue
    { id: 'suv', label: 'SUV', Icon: Bus, color: '#E8F5E9', iconColor: '#43A047' },   // Green
    { id: 'truck', label: 'Truck', Icon: Truck, color: '#FFF3E0', iconColor: '#FB8C00' }, // Orange
    { id: 'motorcycle', label: 'Moto', Icon: Bike, color: '#FFEBEE', iconColor: '#E53935' }, // Red
    { id: 'heavy', label: 'Heavy', Icon: Tractor, color: '#FFF8E1', iconColor: '#FDD835' }, // Yellow
    { id: 'rv', label: 'RV', Icon: Bus, color: '#F3E5F5', iconColor: '#8E24AA' },    // Purple
];

interface CategoryRailProps {
    onSelectCategory: (id: string) => void;
    selectedCategory?: string;
}

import { useTheme } from '../../hooks/useTheme';

export default function CategoryRail({ onSelectCategory, selectedCategory }: CategoryRailProps) {
    const haptics = useHaptics();
    const { colors } = useTheme();
    const styles = React.useMemo(() => createStyles(colors), [colors]);

    const handlePress = (id: string) => {
        haptics.light();
        onSelectCategory(id);
    };

    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.container}
        >
            {CATEGORIES.map(({ id, label, Icon, color, iconColor }) => {
                const isSelected = selectedCategory === id;
                return (
                    <TouchableOpacity
                        key={id}
                        style={styles.item}
                        onPress={() => handlePress(id)}
                        activeOpacity={0.7}
                    >
                        <View
                            style={[
                                styles.iconBox,
                                { backgroundColor: isSelected ? colors.primary : color }
                            ]}
                        >
                            <Icon
                                size={24}
                                color={isSelected ? '#fff' : iconColor}
                            />
                        </View>
                        <Text style={[styles.label, isSelected && styles.labelSelected]}>
                            {label}
                        </Text>
                    </TouchableOpacity>
                );
            })}
        </ScrollView>
    );
}

const createStyles = (colors: typeof THEME.colors) => StyleSheet.create({
    container: {
        paddingHorizontal: THEME.spacing.m,
        paddingVertical: THEME.spacing.m,
        gap: 16,
    },
    item: {
        alignItems: 'center',
        gap: 8,
    },
    iconBox: {
        width: 60,
        height: 60,
        borderRadius: 30, // Circle
        justifyContent: 'center',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    label: {
        fontSize: 12,
        fontWeight: '600',
        color: colors.text.secondary,
    },
    labelSelected: {
        color: colors.primary,
        fontWeight: '700',
    },
});
