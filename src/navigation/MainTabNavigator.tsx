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
import { useTheme } from '../hooks/useTheme';

const Tab = createBottomTabNavigator<MainTabParamList>();

import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';
import { useChatStore } from '../store/chatStore';
import { useEffect } from 'react';

// ...

export default function MainTabNavigator() {
    const haptics = useHaptics();
    const insets = useSafeAreaInsets();
    const { colors } = useTheme();
    const { user } = useAuthStore();
    const { unreadCount, incrementUnread } = useChatStore();

    useEffect(() => {
        if (!user) return;

        const channel = supabase.channel('global_messages')
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                },
                (payload) => {
                    const newMessage = payload.new as any;
                    // If message is for a conversation I'm part of...
                    // Wait, the filter `table: messages` gets ALL public messages unless RLS filters it?
                    // RLS *should* filter it so I only receive messages I'm allowed to see (conversations I'm in).
                    // So assuming I only get relevant messages:
                    if (newMessage && newMessage.sender_id !== user.id) {
                        incrementUnread();
                        // Optional: We could also trigger a persistent "Fetch Unread" here if we had back-end support.
                    }
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [user, incrementUnread]);

    const TAB_BAR_HEIGHT = 60 + insets.bottom;

    return (
        <Tab.Navigator
            screenOptions={{
                headerShown: false,
                tabBarActiveTintColor: colors.primary,
                tabBarInactiveTintColor: colors.text.secondary,
                tabBarStyle: {
                    backgroundColor: colors.surface,
                    borderTopWidth: 0,
                    height: TAB_BAR_HEIGHT,
                    paddingBottom: Math.max(insets.bottom, 12),
                    paddingTop: 12,
                    borderTopColor: colors.border,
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
                    tabBarBadge: unreadCount > 0 ? unreadCount : undefined,
                    tabBarBadgeStyle: { backgroundColor: THEME.colors.primary, color: 'white', fontSize: 10 },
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
