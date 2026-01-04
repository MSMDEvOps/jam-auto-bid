import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert, Modal, ScrollView, Image, Linking, ActivityIndicator } from 'react-native';
import { User, Shield, ShieldOff, Search, Building2, X, FileText, CheckCircle } from 'lucide-react-native';
import { supabase } from '../../services/supabase';
import { THEME } from '../../constants/theme';

export default function UserManagementScreen() {
    const [users, setUsers] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [selectedUser, setSelectedUser] = useState<any>(null);
    const [modalVisible, setModalVisible] = useState(false);
    const [docLinks, setDocLinks] = useState<{ reg?: string, id?: string }>({});

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('*')
                .order('created_at', { ascending: false });

            if (error) throw error;
            setUsers(data || []);
        } catch (error) {
            console.error('Error fetching users:', error);
            Alert.alert('Error', 'Failed to load users');
        } finally {
            setLoading(false);
        }
    };

    const handleUserPress = async (user: any) => {
        setSelectedUser(user);

        // If business, generate signed URLs for docs
        if (user.account_type === 'business' && user.documents) {
            const docs = user.documents;
            const links: any = {};

            if (docs.registration_path) {
                const { data } = await supabase.storage.from('private_documents').createSignedUrl(docs.registration_path, 3600);
                if (data) links.reg = data.signedUrl;
            }
            if (docs.officer_id_path) {
                const { data } = await supabase.storage.from('private_documents').createSignedUrl(docs.officer_id_path, 3600);
                if (data) links.id = data.signedUrl;
            }
            setDocLinks(links);
        } else {
            setDocLinks({});
        }

        setModalVisible(true);
    };

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity style={styles.userCard} onPress={() => handleUserPress(item)}>
            <View style={styles.userInfo}>
                <View style={[styles.avatar, item.account_type === 'business' && { backgroundColor: '#E3F2FD' }]}>
                    {item.account_type === 'business' ? (
                        <Building2 size={20} color={THEME.colors.primary} />
                    ) : (
                        <User size={20} color="#666" />
                    )}
                </View>
                <View style={{ flex: 1 }}>
                    <Text style={styles.email} numberOfLines={1}>
                        {item.account_type === 'business' ? item.business_name : item.email}
                    </Text>
                    <Text style={styles.meta}>
                        {item.full_name || 'No Name'} • {item.account_type?.toUpperCase()}
                    </Text>
                </View>
                {item.account_type === 'business' && (
                    <View style={styles.badge}>
                        <Text style={styles.badgeText}>BIZ</Text>
                    </View>
                )}
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                <Text style={styles.title}>User Management</Text>
                <Text style={styles.subtitle}>{users.length} registered users</Text>
            </View>

            {loading ? (
                <ActivityIndicator style={{ marginTop: 50 }} color={THEME.colors.primary} />
            ) : (
                <FlatList
                    data={users}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.list}
                />
            )}

            {/* Detail Modal */}
            <Modal
                animationType="slide"
                transparent={true}
                visible={modalVisible}
                onRequestClose={() => setModalVisible(false)}
            >
                <View style={styles.modalOverlay}>
                    <View style={styles.modalContent}>
                        <View style={styles.modalHeader}>
                            <Text style={styles.modalTitle}>User Details</Text>
                            <TouchableOpacity onPress={() => setModalVisible(false)}>
                                <X size={24} color="#333" />
                            </TouchableOpacity>
                        </View>

                        {selectedUser && (
                            <ScrollView showsVerticalScrollIndicator={false}>
                                <View style={styles.section}>
                                    <Text style={styles.label}>Account ID</Text>
                                    <Text style={styles.value}>{selectedUser.id}</Text>
                                </View>

                                <View style={styles.section}>
                                    <Text style={styles.label}>Full Name / Contact</Text>
                                    <Text style={styles.value}>{selectedUser.full_name}</Text>
                                    <Text style={styles.value}>{selectedUser.email}</Text>
                                </View>

                                <View style={styles.section}>
                                    <Text style={styles.label}>Account Type</Text>
                                    <View style={styles.typeTag}>
                                        <Text style={styles.typeTagText}>{selectedUser.account_type?.toUpperCase()}</Text>
                                    </View>
                                </View>

                                {selectedUser.account_type === 'business' && (
                                    <View style={styles.bizSection}>
                                        <Text style={styles.sectionHeader}>Business Verification</Text>

                                        <View style={styles.row}>
                                            <Text style={styles.label}>Business Name:</Text>
                                            <Text style={styles.value}>{selectedUser.business_name}</Text>
                                        </View>

                                        <View style={styles.row}>
                                            <Text style={styles.label}>Reg Type:</Text>
                                            <Text style={styles.value}>{selectedUser.business_reg_type}</Text>
                                        </View>

                                        <Text style={[styles.label, { marginTop: 15, marginBottom: 10 }]}>Submitted Documents</Text>

                                        {docLinks.reg ? (
                                            <TouchableOpacity style={styles.docBtn} onPress={() => Linking.openURL(docLinks.reg!)}>
                                                <FileText size={20} color={THEME.colors.primary} />
                                                <Text style={styles.docText}>View Registration Certificate</Text>
                                            </TouchableOpacity>
                                        ) : (
                                            <Text style={styles.missing}>Missing Registration Doc</Text>
                                        )}

                                        {docLinks.id ? (
                                            <TouchableOpacity style={styles.docBtn} onPress={() => Linking.openURL(docLinks.id!)}>
                                                <Shield size={20} color={THEME.colors.primary} />
                                                <Text style={styles.docText}>View Officer ID</Text>
                                            </TouchableOpacity>
                                        ) : (
                                            <Text style={styles.missing}>Missing ID Doc</Text>
                                        )}
                                    </View>
                                )}
                            </ScrollView>
                        )}
                    </View>
                </View>
            </Modal>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#f8f9fa' },
    header: { padding: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee', paddingTop: 60 },
    title: { fontSize: 24, fontWeight: 'bold', color: '#333' },
    subtitle: { color: '#666', marginTop: 4 },
    list: { padding: 16 },

    userCard: {
        flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff',
        padding: 16, borderRadius: 12, marginBottom: 12,
        shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, elevation: 2
    },
    avatar: {
        width: 40, height: 40, borderRadius: 20, backgroundColor: '#f0f0f0',
        justifyContent: 'center', alignItems: 'center', marginRight: 12
    },
    email: { fontSize: 16, fontWeight: '600', color: '#333' },
    meta: { fontSize: 12, color: '#999', marginTop: 2 },
    badge: { backgroundColor: '#E3F2FD', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 4 },
    badgeText: { fontSize: 10, fontWeight: 'bold', color: THEME.colors.primary },

    modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'flex-end' },
    modalContent: { backgroundColor: '#fff', height: '85%', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20 },
    modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
    modalTitle: { fontSize: 20, fontWeight: 'bold' },

    section: { marginBottom: 20 },
    label: { fontSize: 13, color: '#888', marginBottom: 4, fontWeight: '600' },
    value: { fontSize: 16, color: '#333', fontWeight: '500' },

    typeTag: { backgroundColor: '#eee', alignSelf: 'flex-start', paddingHorizontal: 10, paddingVertical: 4, borderRadius: 4 },
    typeTagText: { fontSize: 12, fontWeight: 'bold', color: '#555' },

    bizSection: { backgroundColor: '#FAFAFA', padding: 16, borderRadius: 12, marginTop: 10 },
    sectionHeader: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, color: '#333' },
    row: { marginBottom: 10 },

    docBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 10,
        padding: 15, backgroundColor: '#fff', borderRadius: 8,
        borderWidth: 1, borderColor: '#ddd', marginBottom: 10
    },
    docText: { color: THEME.colors.primary, fontWeight: '600' },
    missing: { color: 'red', fontSize: 12, fontStyle: 'italic', marginBottom: 10 }
});
