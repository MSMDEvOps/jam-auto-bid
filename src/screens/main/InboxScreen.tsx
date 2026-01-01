import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Image, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../services/supabase';
import { THEME } from '../../constants/theme';
import { MessageSquare } from 'lucide-react-native';

interface Conversation {
    id: string;
    participant_a: string;
    participant_b: string;
    last_message: string;
    updated_at: string;
    subject_type: 'vehicle' | 'part';
    other_user?: {
        full_name: string;
        avatar_url: string;
    };
}

export default function InboxScreen() {
    const navigation = useNavigation();
    const { user } = useAuthStore();
    const [conversations, setConversations] = useState<Conversation[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        fetchConversations();

        // Subscribe to realtime updates
        const channel = supabase
            .channel('public:conversations')
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: 'conversations' },
                () => fetchConversations()
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, []);

    const fetchConversations = async () => {
        try {
            if (!user) return;

            // Fetch conversations where I am participant A or B
            const { data, error } = await supabase
                .from('conversations')
                .select('*')
                .or(`participant_a.eq.${user.id},participant_b.eq.${user.id}`)
                .order('updated_at', { ascending: false });

            if (error) throw error;

            // Enrich with other user's profile
            const enriched = await Promise.all(data.map(async (conv) => {
                const otherUserId = conv.participant_a === user.id ? conv.participant_b : conv.participant_a;
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('full_name, avatar_url')
                    .eq('id', otherUserId)
                    .single();

                return { ...conv, other_user: profile };
            }));

            setConversations(enriched);
        } catch (error) {
            console.error('Error fetching inbox:', error);
        } finally {
            setLoading(false);
        }
    };

    const renderItem = ({ item }: { item: Conversation }) => (
        <TouchableOpacity
            style={styles.card}
            onPress={() => (navigation as any).navigate('Negotiation', {
                conversationId: item.id,
                otherUserName: item.other_user?.full_name
            })}
        >
            <Image
                source={{ uri: item.other_user?.avatar_url || 'https://via.placeholder.com/50' }}
                style={styles.avatar}
            />
            <View style={styles.content}>
                <View style={styles.header}>
                    <Text style={styles.name}>{item.other_user?.full_name || 'Unknown User'}</Text>
                    <Text style={styles.time}>
                        {new Date(item.updated_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </Text>
                </View>
                <View style={styles.subtextContainer}>
                    {item.subject_type && (
                        <View style={styles.badge}>
                            <Text style={styles.badgeText}>{item.subject_type.toUpperCase()}</Text>
                        </View>
                    )}
                    <Text style={styles.message} numberOfLines={1}>{item.last_message || 'Start chatting...'}</Text>
                </View>
            </View>
        </TouchableOpacity>
    );

    if (loading) {
        return (
            <View style={styles.center}>
                <ActivityIndicator color={THEME.colors.primary} size="large" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <View style={styles.screenHeader}>
                <Text style={styles.title}>Inbox</Text>
            </View>

            {conversations.length === 0 ? (
                <View style={styles.emptyState}>
                    <MessageSquare size={48} color="#ccc" />
                    <Text style={styles.emptyText}>No messages yet</Text>
                    <Text style={styles.emptySubtext}>Contact a seller to start negotiating!</Text>
                </View>
            ) : (
                <FlatList
                    data={conversations}
                    renderItem={renderItem}
                    keyExtractor={item => item.id}
                    contentContainerStyle={styles.list}
                />
            )}
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f8f9fa',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    screenHeader: {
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
    list: {
        padding: 15,
    },
    card: {
        flexDirection: 'row',
        backgroundColor: '#fff',
        padding: 15,
        borderRadius: 12,
        marginBottom: 10,
        alignItems: 'center',
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 1 },
        shadowOpacity: 0.05,
        shadowRadius: 2,
        elevation: 2,
    },
    avatar: {
        width: 50,
        height: 50,
        borderRadius: 25,
        backgroundColor: '#eee',
    },
    content: {
        flex: 1,
        marginLeft: 15,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        marginBottom: 4,
    },
    name: {
        fontWeight: '600',
        fontSize: 16,
        color: '#333',
    },
    time: {
        fontSize: 12,
        color: '#999',
    },
    subtextContainer: {
        flexDirection: 'row',
        alignItems: 'center',
    },
    badge: {
        backgroundColor: '#f0f0f0',
        paddingHorizontal: 6,
        paddingVertical: 2,
        borderRadius: 4,
        marginRight: 6,
    },
    badgeText: {
        fontSize: 10,
        fontWeight: 'bold',
        color: '#666',
    },
    message: {
        color: '#666',
        flex: 1,
    },
    emptyState: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        padding: 40,
    },
    emptyText: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginTop: 15,
    },
    emptySubtext: {
        color: '#666',
        textAlign: 'center',
        marginTop: 5,
    },
});
