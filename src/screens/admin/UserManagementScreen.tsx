import React, { useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { User, Shield, ShieldOff, Search } from 'lucide-react-native';

// Mock User Data
const MOCK_USERS = [
    { id: '1', email: 'john.doe@example.com', role: 'user', status: 'active', joined: '2023-01-15' },
    { id: '2', email: 'jane.smith@example.com', role: 'user', status: 'active', joined: '2023-02-20' },
    { id: '3', email: 'bad.actor@example.com', role: 'user', status: 'blocked', joined: '2023-03-10' },
    { id: '4', email: 'admin@jamautobid.com', role: 'admin', status: 'active', joined: '2022-11-01' },
];

export default function UserManagementScreen() {
    const [users, setUsers] = useState(MOCK_USERS);

    const toggleUserStatus = (userId: string, currentStatus: string) => {
        const newStatus = currentStatus === 'active' ? 'blocked' : 'active';

        Alert.alert(
            `Confirm ${newStatus === 'blocked' ? 'Block' : 'Unblock'}`,
            `Are you sure you want to ${newStatus} this user?`,
            [
                { text: 'Cancel', style: 'cancel' },
                {
                    text: 'Confirm',
                    style: newStatus === 'blocked' ? 'destructive' : 'default',
                    onPress: () => {
                        setUsers(users.map(u => u.id === userId ? { ...u, status: newStatus } : u));
                    }
                }
            ]
        );
    };

    const renderItem = ({ item }: { item: typeof MOCK_USERS[0] }) => (
        <View style={styles.userCard}>
            <View style={styles.userInfo}>
                <View style={styles.avatar}>
                    <User size={20} color="#666" />
                </View>
                <View>
                    <Text style={styles.email}>{item.email}</Text>
                    <Text style={styles.meta}>Joined: {item.joined} • Role: {item.role}</Text>
                </View>
            </View>

            {item.role !== 'admin' && (
                <TouchableOpacity
                    style={[styles.actionBtn, item.status === 'blocked' ? styles.unblockBtn : styles.blockBtn]}
                    onPress={() => toggleUserStatus(item.id, item.status)}
                >
                    {item.status === 'blocked' ? (
                        <Shield size={18} color="#4CD964" />
                    ) : (
                        <ShieldOff size={18} color="#FF3B30" />
                    )}
                </TouchableOpacity>
            )}
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>User Management</Text>
                <Text style={styles.subtitle}>{users.length} registered users</Text>
            </View>

            <FlatList
                data={users}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    header: {
        padding: 20,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    title: {
        fontSize: 24,
        fontWeight: 'bold',
        color: '#333',
    },
    subtitle: {
        color: '#666',
        marginTop: 4,
    },
    list: {
        padding: 16,
    },
    userCard: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        backgroundColor: '#fff',
        padding: 16,
        borderRadius: 12,
        marginBottom: 12,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    userInfo: {
        flexDirection: 'row',
        alignItems: 'center',
        flex: 1,
    },
    avatar: {
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: '#f0f0f0',
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 12,
    },
    email: {
        fontSize: 16,
        fontWeight: '600',
        color: '#333',
    },
    meta: {
        fontSize: 12,
        color: '#999',
        marginTop: 2,
    },
    actionBtn: {
        padding: 8,
        borderRadius: 20,
        backgroundColor: '#f5f5f5',
        marginLeft: 10,
    },
    blockBtn: {
        backgroundColor: '#FFF5F5',
    },
    unblockBtn: {
        backgroundColor: '#F0FFF4',
    },
});
