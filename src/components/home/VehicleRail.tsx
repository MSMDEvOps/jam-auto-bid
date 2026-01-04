import React from 'react';
import { FlatList, StyleSheet, Text, View, TouchableOpacity } from 'react-native';
import { Vehicle } from '../../data/dummyVehicles';
import VehicleCard from '../features/VehicleCard';
import { THEME } from '../../constants/theme';
import { ArrowRight } from 'lucide-react-native';

interface VehicleRailProps {
    title: string;
    vehicles: Vehicle[];
    onVehiclePress: (vehicle: Vehicle) => void;
    onSeeAllPress?: () => void;
}

import { useTheme } from '../../hooks/useTheme';

export default function VehicleRail({ title, vehicles, onVehiclePress, onSeeAllPress }: VehicleRailProps) {
    const { colors } = useTheme();
    const styles = React.useMemo(() => createStyles(colors), [colors]);

    if (!vehicles || vehicles.length === 0) return null;

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>{title}</Text>
                {onSeeAllPress && (
                    <TouchableOpacity style={styles.seeAllBtn} onPress={onSeeAllPress}>
                        <Text style={styles.seeAllText}>See All</Text>
                        <ArrowRight size={16} color={colors.primary} />
                    </TouchableOpacity>
                )}
            </View>

            <FlatList
                horizontal
                data={vehicles}
                keyExtractor={(item) => item.id}
                showsHorizontalScrollIndicator={false}
                contentContainerStyle={styles.listContent}
                renderItem={({ item }) => (
                    <View style={styles.cardWrapper}>
                        <VehicleCard
                            vehicle={item}
                            onPress={onVehiclePress}
                            imageWidth={280}
                        // We might need to adjust card style for horizontal responsiveness
                        // but existing VehicleCard is flexible width
                        />
                    </View>
                )}
            />
        </View>
    );
}

const createStyles = (colors: typeof THEME.colors) => StyleSheet.create({
    container: {
        marginBottom: THEME.spacing.l,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        paddingHorizontal: THEME.spacing.m,
        marginBottom: THEME.spacing.s,
    },
    title: {
        ...THEME.typography.h3,
        color: colors.text.primary,
    },
    seeAllBtn: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
    },
    seeAllText: {
        fontSize: 14,
        fontWeight: '600',
        color: colors.primary,
    },
    listContent: {
        paddingHorizontal: THEME.spacing.m,
        gap: THEME.spacing.m,
    },
    cardWrapper: {
        width: 280, // Fixed width for horizontal scrolling
    }
});
