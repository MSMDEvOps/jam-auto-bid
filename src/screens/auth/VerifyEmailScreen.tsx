import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, Image, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { useNavigation, useRoute } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { AuthStackParamList } from '../../navigation/types';
import { THEME } from '../../constants/theme';

type NavigationProp = StackNavigationProp<AuthStackParamList, 'VerifyEmail'>;

export default function VerifyEmailScreen() {
    const navigation = useNavigation<NavigationProp>();
    const route = useRoute();
    const { email } = route.params as { email: string };
    const { verifyOtp } = useAuthStore();

    const [code, setCode] = useState('');
    const [loading, setLoading] = useState(false);

    const handleVerify = async () => {
        if (!code) {
            Alert.alert('Error', 'Please enter the verification code');
            return;
        }

        setLoading(true);
        const success = await verifyOtp(email, code);
        setLoading(false);

        if (success) {
            Alert.alert('Success', 'Email verified successfully!', [
                { text: 'OK', onPress: () => navigation.navigate('Login') } // Or navigate to Onboarding/Main
            ]);
        }
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
        >
            <ScrollView contentContainerStyle={styles.scrollContent}>
                <View style={styles.header}>
                    <Image
                        source={require('../../../assets/logo.png')}
                        style={styles.logo}
                        resizeMode="contain"
                    />
                    <Text style={styles.title}>Verify Email</Text>
                    <Text style={styles.subtitle}>Enter the code sent to {email}</Text>
                </View>

                <View style={styles.inputContainer}>
                    <TextInput
                        style={styles.input}
                        placeholder="Verification Code"
                        placeholderTextColor={THEME.colors.text.secondary}
                        value={code}
                        onChangeText={setCode}
                        keyboardType="number-pad"
                        autoCapitalize="none"
                        maxLength={8}
                    />

                    <TouchableOpacity style={styles.button} onPress={handleVerify} disabled={loading}>
                        {loading ? (
                            <ActivityIndicator color="#fff" />
                        ) : (
                            <Text style={styles.buttonText}>Verify</Text>
                        )}
                    </TouchableOpacity>

                    <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginTop: 20 }}>
                        <Text style={styles.linkText}>Back to Signup</Text>
                    </TouchableOpacity>
                </View>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
    },
    scrollContent: {
        flexGrow: 1,
        justifyContent: 'center',
        padding: 24,
    },
    header: {
        alignItems: 'center',
        marginBottom: 30,
    },
    logo: {
        width: 100,
        height: 100,
        marginBottom: 10,
    },
    title: {
        fontSize: 32,
        fontWeight: 'bold',
        color: THEME.colors.primary,
        marginBottom: 10,
    },
    subtitle: {
        fontSize: 16,
        color: THEME.colors.text.secondary,
        textAlign: 'center',
    },
    inputContainer: {
        width: '100%',
    },
    input: {
        backgroundColor: THEME.colors.surface,
        padding: 15,
        borderRadius: 10,
        marginBottom: 15,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        fontSize: 16,
        color: THEME.colors.text.primary,
        textAlign: 'center',
        letterSpacing: 4,
    },
    button: {
        backgroundColor: THEME.colors.primary,
        padding: 15,
        borderRadius: 10,
        alignItems: 'center',
        marginTop: 10,
    },
    buttonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
    linkText: {
        color: THEME.colors.primary,
        textAlign: 'center',
        fontSize: 16,
    },
});
