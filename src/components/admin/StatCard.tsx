import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { THEME } from '../../constants/theme';
import { AnimatedNumber } from '../common/AnimatedNumber';
import { LucideIcon } from 'lucide-react-native';

interface StatCardProps {
    title: string;
    value: number;
    icon: LucideIcon;
    color?: string;
    delay?: number;
}

export const StatCard: React.FC<StatCardProps> = ({ title, value, icon: Icon, color = THEME.colors.primary, delay = 0 }) => {
    return (
        <View style={styles.card}>
            <View style={[styles.iconContainer, { backgroundColor: color + '20' }]}>
                <Icon size={24} color={color} />
            </View>
            <View>
                <Text style={styles.title}>{title}</Text>
                <AnimatedNumber
                    value={value}
                    style={[styles.value, { color: color }]}
                    duration={1500}
                />
            </View>
        </View>
    );
};

const styles = StyleSheet.create({
    card: {
        backgroundColor: THEME.colors.surface,
        borderRadius: 16,
        padding: 16,
        flex: 1,
        minWidth: '45%',
        margin: 6,
        ...THEME.shadows.small,
        flexDirection: 'row',
        alignItems: 'center',
        gap: 12
    },
    iconContainer: {
        width: 48,
        height: 48,
        borderRadius: 24,
        justifyContent: 'center',
        alignItems: 'center',
    },
    title: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
        fontWeight: '600',
        marginBottom: 2
    },
    value: {
        fontSize: 24,
        fontWeight: 'bold',
    }
});
