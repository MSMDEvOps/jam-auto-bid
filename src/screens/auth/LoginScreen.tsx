import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, Image } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { THEME } from '../../constants/theme';
import { Mail, Lock, KeyRound, LogIn, UserPlus } from 'lucide-react-native';

export default function LoginScreen() {
    const { signInWithOtp, verifyOtp, signInWithPassword } = useAuthStore();

    // Mode: 'login' (Password) or 'signup' (OTP)
    const [mode, setMode] = useState<'login' | 'signup'>('login');

    // OTP Step: 'email' or 'code' (Only relevant for toggle text/logic)
    const [signupStep, setSignupStep] = useState<'email' | 'code'>('email');

    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [loading, setLoading] = useState(false);

    // --- Actions ---

    const handleLogin = async () => {
        if (!email || !password) {
            Alert.alert('Missing Fields', 'Please enter email and password.');
            return;
        }
        setLoading(true);
        await signInWithPassword(email, password);
        setLoading(false);
    };

    const handleSignupSendCode = async () => {
        if (!email.includes('@')) {
            Alert.alert('Invalid Email', 'Please enter a valid email address.');
            return;
        }
        setLoading(true);
        const success = await signInWithOtp(email);
        setLoading(false);
        if (success) {
            setSignupStep('code');
            Alert.alert('Code Sent', 'Please check your email for the verification code.');
        }
    };

    const handleSignupVerify = async () => {
        if (otp.length < 6) {
            Alert.alert('Invalid Code', 'Code must be 6+ digits.');
            return;
        }
        setLoading(true);
        await verifyOtp(email, otp);
        setLoading(false);
    };

    const handleForgotPassword = async () => {
        // Simple entry into OTP flow for password reset
        setMode('signup');
        setSignupStep('email');
        Alert.alert('Reset Password', 'Please use the Signup/OTP method to verify your email, then you can reset your password.');
    };

    // --- Render Helpers ---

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
                    <Text style={styles.appName}>JamAutoBid</Text>
                    <Text style={styles.tagline}>Premium Auto Auctions & Parts</Text>
                </View>

                {/* Toggle Switch */}
                <View style={styles.toggleContainer}>
                    <TouchableOpacity
                        style={[styles.toggleButton, mode === 'login' && styles.toggleButtonActive]}
                        onPress={() => setMode('login')}
                    >
                        <Text style={[styles.toggleText, mode === 'login' && styles.toggleTextActive]}>Log In</Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                        style={[styles.toggleButton, mode === 'signup' && styles.toggleButtonActive]}
                        onPress={() => {
                            setMode('signup');
                            setSignupStep('email');
                        }}
                    >
                        <Text style={[styles.toggleText, mode === 'signup' && styles.toggleTextActive]}>Sign Up</Text>
                    </TouchableOpacity>
                </View>

                <View style={styles.formCard}>
                    {mode === 'login' ? (
                        <>
                            <Text style={styles.formTitle}>Welcome Back</Text>
                            <View style={styles.inputGroup}>
                                <Mail size={20} color={THEME.colors.text.secondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Email Address"
                                    placeholderTextColor={THEME.colors.text.secondary}
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />
                            </View>
                            <View style={styles.inputGroup}>
                                <Lock size={20} color={THEME.colors.text.secondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Password"
                                    placeholderTextColor={THEME.colors.text.secondary}
                                    value={password}
                                    onChangeText={setPassword}
                                    secureTextEntry
                                />
                            </View>

                            <TouchableOpacity onPress={handleForgotPassword} style={styles.forgotLink}>
                                <Text style={styles.forgotText}>Forgot Password?</Text>
                            </TouchableOpacity>

                            <TouchableOpacity style={styles.primaryButton} onPress={handleLogin} disabled={loading}>
                                {loading ? <ActivityIndicator color="#fff" /> : (
                                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                                        <LogIn size={20} color="#fff" />
                                        <Text style={styles.primaryButtonText}>Log In</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        </>
                    ) : (
                        // SIGNUP / OTP MODE - ALWAYS VISIBLE OTP
                        <>
                            <Text style={styles.formTitle}>Create Account</Text>

                            {/* Email Input */}
                            <View style={styles.inputGroup}>
                                <Mail size={20} color={THEME.colors.text.secondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Email Address"
                                    placeholderTextColor={THEME.colors.text.secondary}
                                    value={email}
                                    onChangeText={setEmail}
                                    autoCapitalize="none"
                                    keyboardType="email-address"
                                />
                            </View>

                            <TouchableOpacity
                                style={[styles.primaryButton, { marginBottom: 24 }]}
                                onPress={handleSignupSendCode}
                                disabled={loading}
                            >
                                {loading ? <ActivityIndicator color="#fff" /> : (
                                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                                        <Mail size={20} color="#fff" />
                                        <Text style={styles.primaryButtonText}>
                                            {signupStep === 'code' ? 'Resend Code' : 'Send Code'}
                                        </Text>
                                    </View>
                                )}
                            </TouchableOpacity>

                            {/* OTP Input - ALWAYS VISIBLE */}
                            <Text style={styles.helperText}>
                                Enter the 8-digit code below:
                            </Text>

                            <View style={styles.inputGroup}>
                                <KeyRound size={20} color={THEME.colors.text.secondary} style={styles.inputIcon} />
                                <TextInput
                                    style={styles.input}
                                    placeholder="Enter Verification Code"
                                    placeholderTextColor={THEME.colors.text.secondary}
                                    value={otp}
                                    onChangeText={setOtp}
                                    keyboardType="number-pad"
                                    maxLength={8}
                                />
                            </View>

                            <TouchableOpacity style={styles.primaryButton} onPress={handleSignupVerify} disabled={loading}>
                                {loading ? <ActivityIndicator color="#fff" /> : (
                                    <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
                                        <UserPlus size={20} color="#fff" />
                                        <Text style={styles.primaryButtonText}>Verify & Proceed</Text>
                                    </View>
                                )}
                            </TouchableOpacity>
                        </>
                    )}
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
        width: 120,
        height: 120,
        marginBottom: 16,
    },
    appName: {
        fontSize: 42,
        fontWeight: '900',
        color: THEME.colors.primary,
        marginBottom: 8,
    },
    tagline: {
        fontSize: 16,
        color: THEME.colors.text.secondary,
        fontWeight: '500',
    },
    toggleContainer: {
        flexDirection: 'row',
        backgroundColor: THEME.colors.surface,
        borderRadius: 12,
        padding: 4,
        marginBottom: 24,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    toggleButton: {
        flex: 1,
        paddingVertical: 12,
        alignItems: 'center',
        borderRadius: 8,
    },
    toggleButtonActive: {
        backgroundColor: THEME.colors.primary,
    },
    toggleText: {
        fontSize: 16,
        fontWeight: '600',
        color: THEME.colors.text.secondary,
    },
    toggleTextActive: {
        color: '#fff',
    },
    formCard: {
        backgroundColor: THEME.colors.surface,
        borderRadius: 20,
        padding: 24,
        ...THEME.shadows.medium,
    },
    formTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
        marginBottom: 8,
        textAlign: 'center',
    },
    helperText: {
        fontSize: 14,
        color: THEME.colors.text.secondary,
        textAlign: 'center',
        marginBottom: 12,
    },
    inputGroup: {
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: THEME.colors.background,
        borderRadius: 12,
        paddingHorizontal: 16,
        marginBottom: 16,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        height: 56,
    },
    inputDisabled: {
        opacity: 0.7,
        backgroundColor: '#f9f9f9',
    },
    inputIcon: {
        marginRight: 12,
    },
    input: {
        flex: 1,
        fontSize: 16,
        color: THEME.colors.text.primary,
    },
    primaryButton: {
        backgroundColor: THEME.colors.primary,
        height: 56,
        borderRadius: 12,
        alignItems: 'center',
        justifyContent: 'center',
        marginTop: 8,
        ...THEME.shadows.small,
    },
    primaryButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    forgotLink: {
        alignSelf: 'center',
        marginVertical: 16,
    },
    forgotText: {
        color: THEME.colors.primary,
        fontSize: 14,
        fontWeight: '600',
    },
});
