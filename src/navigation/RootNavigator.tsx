import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { ActivityIndicator, View } from 'react-native';

import LoginScreen from '../screens/auth/LoginScreen';
import SignupScreen from '../screens/auth/SignupScreen';
import VerifyEmailScreen from '../screens/auth/VerifyEmailScreen';
import CompleteProfileScreen from '../screens/auth/CompleteProfileScreen';
import MainTabNavigator from './MainTabNavigator';

import VehicleDetailScreen from '../screens/main/VehicleDetailScreen';
import PartDetailScreen from '../screens/main/PartsDetailScreen';
import AuctionDetailScreen from '../screens/main/AuctionDetailScreen';
import ChatScreen from '../screens/main/ChatScreen';
import NegotiationScreen from '../screens/main/NegotiationScreen';
import AdminDashboardScreen from '../screens/admin/AdminDashboardScreen';
import AddListingScreen from '../screens/admin/AddListingScreen';
import UserManagementScreen from '../screens/admin/UserManagementScreen';
import ManageListingsScreen from '../screens/admin/ManageListingsScreen';
import PostAdScreen from '../screens/main/PostAdScreen';
import FinalizeAuctionScreen from '../screens/admin/FinalizeAuctionScreen';

import { useAuthStore } from '../store/authStore';
import { AuthStackParamList, RootStackParamList } from './types';
import { THEME } from '../constants/theme';
import { usePushNotifications } from '../hooks/usePushNotifications';

const Stack = createStackNavigator<RootStackParamList>();
const AuthStack = createStackNavigator<AuthStackParamList>();

function AuthNavigator() {
    return (
        <AuthStack.Navigator screenOptions={{ headerShown: false }}>
            <AuthStack.Screen name="Login" component={LoginScreen} />
            <AuthStack.Screen name="Signup" component={SignupScreen} />
            <AuthStack.Screen name="VerifyEmail" component={VerifyEmailScreen} />
        </AuthStack.Navigator>
    );
}

export default function RootNavigator() {
    const { session, profile, isLoading, checkSession } = useAuthStore();
    usePushNotifications(); // Init Push Notifications

    useEffect(() => {
        checkSession();
    }, []);

    if (isLoading) {
        return (
            <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
                <ActivityIndicator size="large" color={THEME.colors.primary} />
            </View>
        );
    }

    return (
        <NavigationContainer>
            <Stack.Navigator screenOptions={{ headerShown: false }}>
                {session ? (
                    // Check if password has been set
                    profile?.password_set ? (
                        <>
                            <Stack.Screen name="Main" component={MainTabNavigator} />
                            <Stack.Screen name="VehicleDetail" component={VehicleDetailScreen} />
                            <Stack.Screen name="PartDetail" component={PartDetailScreen} />
                            <Stack.Screen name="AuctionDetail" component={AuctionDetailScreen} />
                            <Stack.Screen name="Chat" component={ChatScreen} options={{ headerShown: false }} />
                            <Stack.Screen name="Negotiation" component={NegotiationScreen} />
                            <Stack.Screen name="AdminDashboard" component={AdminDashboardScreen} />
                            <Stack.Screen name="AddListing" component={AddListingScreen} />
                            <Stack.Screen name="UserManagement" component={UserManagementScreen} />
                            <Stack.Screen name="ManageListings" component={ManageListingsScreen} />
                            <Stack.Screen name="PostAd" component={PostAdScreen} />
                            <Stack.Screen name="FinalizeAuction" component={FinalizeAuctionScreen} />
                            <Stack.Screen name="CompleteProfile" component={CompleteProfileScreen} />
                        </>
                    ) : (
                        <Stack.Screen name="CompleteProfile" component={CompleteProfileScreen} />
                    )
                ) : (
                    <Stack.Screen name="Auth" component={AuthNavigator} />
                )}
            </Stack.Navigator>
        </NavigationContainer>
    );
}
