import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MainTabParamList } from './types';
import HomeScreen from '../screens/main/HomeScreen';
import AuctionsScreen from '../screens/main/AuctionsScreen';
import PartsScreen from '../screens/main/PartsScreen';
import ProfileScreen from '../screens/main/ProfileScreen';
import InboxScreen from '../screens/main/InboxScreen';
import { Home, Gavel, Wrench, User, MessageSquare } from 'lucide-react-native';
import { THEME } from '../constants/theme';
import { useHaptics } from '../hooks/useHaptics';

const Tab = createBottomTabNavigator<MainTabParamList>();

export default function MainTabNavigator() {
    const haptics = useHaptics();
    const insets = useSafeAreaInsets();

    const TAB_BAR_HEIGHT = 60 + insets.bottom;

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: THEME.colors.primary,
                tabBarInactiveTintColor: THEME.colors.text.secondary,
                tabBarStyle: {
                    backgroundColor: THEME.colors.surface,
                    borderTopWidth: 0,
                    height: TAB_BAR_HEIGHT,
                    paddingBottom: Math.max(insets.bottom, 12),
                    paddingTop: 12,
                    ...THEME.shadows.large,
                },
                tabBarLabelStyle: styles.tabLabel,
                tabBarIconStyle: styles.tabIcon,
            }}
        >
            <Tab.Screen
                name="Home"
                component={HomeScreen}
                options={{
                    tabBarIcon: ({ color, size }) => <Home color={color} size={size} />,
                    tabBarLabel: 'Home',
                }}
                listeners={{
                    tabPress: () => haptics.light(),
                }}
            />
            <Tab.Screen
                name="Auctions"
                component={AuctionsScreen}
                options={{
                    tabBarIcon: ({ color, size }) => <Gavel color={color} size={size} />,
                    tabBarLabel: 'Auctions',
                }}
                listeners={{
                    tabPress: () => haptics.light(),
                }}
            />
            <Tab.Screen
                name="Parts"
                component={PartsScreen}
                options={{
                    tabBarLabel: 'Parts',
                    tabBarIcon: ({ color, size }) => <Wrench color={color} size={size} />,
                }}
                listeners={{
                    tabPress: () => haptics.light(),
                }}
            />

            <Tab.Screen
                name="Inbox"
                component={InboxScreen}
                options={{
                    tabBarLabel: 'Inbox',
                    tabBarIcon: ({ color, size }) => <MessageSquare color={color} size={size} />,
                }}
                listeners={{
                    tabPress: () => haptics.light(),
                }}
            />
            <Tab.Screen
                name="Profile"
                component={ProfileScreen}
                options={{
                    tabBarLabel: 'Profile',
                    tabBarIcon: ({ color, size }) => <User color={color} size={size} />,
                }}
                listeners={{
                    tabPress: () => haptics.light(),
                }}
            />
        </Tab.Navigator>
    );
}

const styles = StyleSheet.create({
    tabLabel: {
        fontSize: 10,
        fontWeight: '600',
        marginTop: 2,
    },
    tabIcon: {
        // Any specific icon styling if needed
    }
});
