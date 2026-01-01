import React from 'react';
import { View, StyleSheet, SafeAreaView, Text } from 'react-native';
import VehicleList from '../../components/features/VehicleList';
import { DUMMY_VEHICLES, Vehicle } from '../../data/dummyVehicles';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { THEME } from '../../constants/theme';

type NavigationProp = StackNavigationProp<RootStackParamList, 'AuctionDetail'>;

export default function AuctionsScreen() {
    const navigation = useNavigation<NavigationProp>();

    // Filter only vehicles with endTime (mocking auctions)
    const auctionVehicles = DUMMY_VEHICLES.filter(v => v.endTime);

    const handlePress = (vehicle: Vehicle) => {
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
            <VehicleList vehicles={auctionVehicles} onVehiclePress={handlePress} />
        </SafeAreaView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
    },
    header: {
        padding: THEME.spacing.l,
        flexDirection: 'row',
        alignItems: 'center',
        gap: THEME.spacing.m,
        backgroundColor: THEME.colors.surface,
        borderBottomWidth: 1,
        borderBottomColor: THEME.colors.border,
        ...THEME.shadows.small,
    },
    title: {
        ...THEME.typography.h1,
        fontSize: 28,
        color: THEME.colors.text.primary,
    },
    liveBadge: {
        backgroundColor: THEME.colors.status.error,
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
