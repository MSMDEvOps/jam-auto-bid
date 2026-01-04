import React, { useState, useCallback } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, RefreshControl } from 'react-native';
import { useNavigation, useFocusEffect } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { RootStackParamList } from '../../navigation/types';
import { MessageSquare } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import { useTheme } from '../../hooks/useTheme';
import { supabase } from '../../services/supabase';
import { useAuthStore } from '../../store/authStore';
import { useChatStore } from '../../store/chatStore';

type NavProp = StackNavigationProp<RootStackParamList>;

export default function InboxScreen() {
    const navigation = useNavigation<NavProp>();
    const { colors } = useTheme();
    const { user } = useAuthStore();
    const { resetUnread } = useChatStore();

    const [conversations, setConversations] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [refreshing, setRefreshing] = useState(false);

    const fetchConversations = useCallback(async () => {
        if (!user) return;

        try {
            // Fetch conversations
            const { data, error } = await supabase
                .from('conversations')
                .select(`*`)
                .or(`participant_a.eq.${user.id},participant_b.eq.${user.id}`)
                .order('updated_at', { ascending: false });

            if (error) throw error;

            // Enrich
            const enriched = await Promise.all(data.map(async (conv) => {
                const otherUserId = conv.participant_a === user.id ? conv.participant_b : conv.participant_a;
                const { data: profile } = await supabase.from('profiles').select('full_name, avatar_url').eq('id', otherUserId).single();
                return {
                    ...conv,
                    otherUser: profile || { full_name: 'Unknown User' }
                };
            }));

            setConversations(enriched);
        } catch (error) {
            console.error('Error fetching conversations:', error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useFocusEffect(
        useCallback(() => {
            resetUnread(); // Clear badge when viewing inbox
            fetchConversations();
            const channel = supabase.channel('inbox_updates')
                .on('postgres_changes', { event: '*', schema: 'public', table: 'conversations' }, () => fetchConversations())
                .subscribe();
            return () => { supabase.removeChannel(channel); };
        }, [fetchConversations, resetUnread])
    );

    const onRefresh = async () => {
        setRefreshing(true);
        await fetchConversations();
        setRefreshing(false);
    };

    const handlePress = (conv: any) => {
        navigation.navigate('Chat', {
            conversationId: conv.id,
            recipientId: conv.participant_a === user?.id ? conv.participant_b : conv.participant_a,
            subject: conv.otherUser.full_name
        });
    };

    const renderItem = ({ item }: { item: any }) => (
        <TouchableOpacity
            style={[styles.item, { backgroundColor: colors.surface, borderColor: colors.border }]}
            onPress={() => handlePress(item)}
        >
            <Image
                source={{ uri: item.otherUser?.avatar_url || 'https://via.placeholder.com/50' }}
                style={styles.avatar}
            />
            <View style={styles.content}>
                <View style={styles.topRow}>
                    <Text style={[styles.name, { color: colors.text.primary }]}>{item.otherUser?.full_name}</Text>
                    <Text style={[styles.time, { color: colors.text.secondary }]}>
                        {new Date(item.updated_at).toLocaleDateString()}
                    </Text>
                </View>
                <View style={styles.bottomRow}>
                    <Text style={[styles.message, { color: colors.text.secondary }]} numberOfLines={1}>
                        {item.last_message || 'Start chatting...'}
                    </Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    return (
        <View style={[styles.container, { backgroundColor: colors.background }]}>
            <View style={[styles.header, { backgroundColor: colors.surface }]}>
                <Text style={[styles.headerTitle, { color: colors.text.primary }]}>Messages</Text>
            </View>

            <FlatList
                data={conversations}
                renderItem={renderItem}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.list}
                refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.primary} />}
                ListEmptyComponent={
                    !loading ? (
                        <View style={styles.emptyContainer}>
                            <MessageSquare size={48} color={colors.text.secondary} />
                            <Text style={[styles.emptyText, { color: colors.text.secondary }]}>No messages yet</Text>
                        </View>
                    ) : null
                }
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1 },
    header: { padding: THEME.spacing.m, ...THEME.shadows.small, zIndex: 1 },
    headerTitle: { ...THEME.typography.h2 },
    list: { padding: THEME.spacing.m },
    item: { flexDirection: 'row', padding: 12, borderRadius: 12, marginBottom: 10, borderWidth: 1, alignItems: 'center' },
    avatar: { width: 50, height: 50, borderRadius: 25, marginRight: 12, backgroundColor: '#eee' },
    content: { flex: 1 },
    topRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 4 },
    name: { fontSize: 16, fontWeight: '700' },
    time: { fontSize: 12 },
    bottomRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
    message: { fontSize: 14, flex: 1 },
    emptyContainer: { alignItems: 'center', marginTop: 60, opacity: 0.7 },
    emptyText: { marginTop: 16, fontSize: 18, fontWeight: 'bold' },
});
