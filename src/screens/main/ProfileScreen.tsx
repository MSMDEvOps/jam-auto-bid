import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { THEME } from '../../constants/theme';

export default function ProfileScreen() {
    const { signOut, user, profile } = useAuthStore();
    const navigation = useNavigation();

    return (
        <View style={styles.container}>
            <Text style={styles.title}>Profile</Text>
            <Text style={styles.info}>Email: {user?.email}</Text>
            {profile?.role && <Text style={styles.info}>Role: {profile.role}</Text>}

            {/* Show Admin Dashboard only for admin users */}
            {(user?.email === 'admin@jamautobid.com' || profile?.role === 'admin') && (
                <TouchableOpacity
                    style={[styles.button, { marginBottom: 15, backgroundColor: THEME.colors.primary }]}
                    onPress={() => (navigation as any).navigate('AdminDashboard')}
                >
                    <Text style={styles.buttonText}>Admin Dashboard</Text>
                </TouchableOpacity>
            )}

            <TouchableOpacity style={styles.button} onPress={signOut}>
                <Text style={styles.buttonText}>Sign Out</Text>
            </TouchableOpacity>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        padding: 20,
        alignItems: 'center',
        backgroundColor: '#fff',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        marginVertical: 20,
    },
    info: {
        fontSize: 16,
        marginBottom: 40,
    },
    button: {
        backgroundColor: '#ff3b30',
        paddingHorizontal: 20,
        paddingVertical: 10,
        borderRadius: 8,
    },
    buttonText: {
        color: '#fff',
        fontWeight: 'bold',
    },
});
