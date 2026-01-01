import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { THEME } from '../../constants/theme';
import { CircleCheck, Lock } from 'lucide-react-native';

export default function CompleteProfileScreen() {
    const { completeSignup } = useAuthStore();

    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [loading, setLoading] = useState(false);

    const validatePassword = (pwd: string) => {
        const hasMinLen = pwd.length >= 6;
        const hasUpper = /[A-Z]/.test(pwd);
        const hasSymbol = /[!@#$&*]/.test(pwd);
        return hasMinLen && hasUpper && hasSymbol;
    };

    const handleComplete = async () => {
        if (password !== confirmPassword) {
            Alert.alert('Mismatch', 'Passwords do not match.');
            return;
        }
        if (!validatePassword(password)) {
            Alert.alert('Weak Password', 'Password must be 6+ chars, with 1 uppercase letter and 1 symbol (!@#$&*).');
            return;
        }

        setLoading(true);
        const success = await completeSignup(password);
        setLoading(false);
        // RootNavigator handles redirection based on profile.password_set
    };

    return (
        <View style={styles.container}>
            <View style={styles.content}>
                <View style={styles.header}>
                    <Lock size={48} color={THEME.colors.primary} />
                    <Text style={styles.title}>Secure Your Account</Text>
                    <Text style={styles.subtitle}>
                        Create a password to access your dashboard and garage.
                    </Text>
                </View>

                <View style={styles.requirements}>
                    <Text style={styles.reqTitle}>Password must include:</Text>
                    <RequirementItem label="At least 6 characters" valid={password.length >= 6} />
                    <RequirementItem label="One uppercase letter" valid={/[A-Z]/.test(password)} />
                    <RequirementItem label="One special symbol (!@#$&*)" valid={/[!@#$&*]/.test(password)} />
                </View>

                <TextInput
                    style={styles.input}
                    placeholder="New Password"
                    placeholderTextColor={THEME.colors.text.secondary}
                    value={password}
                    onChangeText={setPassword}
                    secureTextEntry
                />

                <TextInput
                    style={styles.input}
                    placeholder="Confirm Password"
                    placeholderTextColor={THEME.colors.text.secondary}
                    value={confirmPassword}
                    onChangeText={setConfirmPassword}
                    secureTextEntry
                />

                <TouchableOpacity style={styles.button} onPress={handleComplete} disabled={loading}>
                    {loading ? (
                        <ActivityIndicator color="#fff" />
                    ) : (
                        <Text style={styles.buttonText}>Submit & Enter Dashboard</Text>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const RequirementItem = ({ label, valid }: { label: string, valid: boolean }) => (
    <View style={styles.reqItem}>
        <CircleCheck size={16} color={valid ? THEME.colors.status.success : THEME.colors.text.secondary} />
        <Text style={[styles.reqText, valid && styles.reqTextValid]}>{label}</Text>
    </View>
);

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
        padding: THEME.spacing.l,
        justifyContent: 'center',
    },
    content: {
        width: '100%',
    },
    header: {
        alignItems: 'center',
        marginBottom: 32,
    },
    title: {
        fontSize: 24,
        fontWeight: '800',
        color: THEME.colors.text.primary,
        marginTop: 16,
        marginBottom: 8,
    },
    subtitle: {
        fontSize: 16,
        color: THEME.colors.text.secondary,
        textAlign: 'center',
    },
    requirements: {
        marginBottom: 24,
        padding: 16,
        backgroundColor: THEME.colors.surface,
        borderRadius: THEME.borderRadius.m,
    },
    reqTitle: {
        fontSize: 14,
        fontWeight: '600',
        marginBottom: 12,
        color: THEME.colors.text.secondary,
    },
    reqItem: {
        flexDirection: 'row',
        alignItems: 'center',
        marginBottom: 8,
        gap: 8,
    },
    reqText: {
        fontSize: 14,
        color: THEME.colors.text.secondary,
    },
    reqTextValid: {
        color: THEME.colors.text.primary,
        fontWeight: '500',
    },
    input: {
        backgroundColor: THEME.colors.surface,
        padding: 16,
        borderRadius: THEME.borderRadius.m,
        fontSize: 16,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        marginBottom: 16,
        color: THEME.colors.text.primary,
    },
    button: {
        backgroundColor: THEME.colors.primary,
        padding: 18,
        borderRadius: THEME.borderRadius.m,
        alignItems: 'center',
        marginTop: 8,
        ...THEME.shadows.medium,
    },
    buttonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: '700',
    },
});
