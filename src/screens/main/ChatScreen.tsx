import React, { useState, useEffect, useRef } from 'react';
import {
    View, Text, StyleSheet, SafeAreaView, FlatList, TextInput,
    TouchableOpacity, KeyboardAvoidingView, Platform, Image,
    ActivityIndicator, Alert
} from 'react-native';
import { Audio } from 'expo-av';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useRoute, useNavigation } from '@react-navigation/native';
import { ChevronLeft, Send, Paperclip, Image as ImageIcon } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../services/supabase';
import { THEME } from '../../constants/theme';
import { useAuthStore } from '../../store/authStore';

// Type definitions
type Message = {
    id: string;
    content: string;
    sender_id: string;
    created_at: string;
    attachment_url?: string;
    attachment_type?: string;
};

export default function ChatScreen() {
    const route = useRoute();
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const { conversationId, recipientRange, subject } = route.params as any; // Passed from navigation
    const { user } = useAuthStore();

    // Sound effect URL (using a standard notification sound)
    const NOTIFICATION_SOUND = 'https://assets.mixkit.co/active_storage/sfx/2869/2869-preview.mp3';

    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [loading, setLoading] = useState(true);
    const [uploading, setUploading] = useState(false);
    const [sound, setSound] = useState<Audio.Sound>();

    const flatListRef = useRef<FlatList>(null);

    // Clean up sound on unmount
    useEffect(() => {
        return () => {
            if (sound) {
                sound.unloadAsync();
            }
        };
    }, [sound]);

    const playNotificationSound = async () => {
        try {
            const { sound } = await Audio.Sound.createAsync(
                { uri: NOTIFICATION_SOUND }
            );
            setSound(sound);
            await sound.playAsync();
        } catch (error) {
            console.log('Error playing sound', error);
        }
    };

    // Fetch Messages
    useEffect(() => {
        if (!conversationId) return;
        if (!user) return; // Wait for user to be loaded to ensure RLS passes

        const fetchMessages = async () => {
            const { data, error } = await supabase
                .from('messages')
                .select('*')
                .eq('conversation_id', conversationId)
                .order('created_at', { ascending: true });

            if (error) {
                console.error('Error fetching messages:', error);
            } else {
                setMessages(data || []);
            }
            setLoading(false);
        };

        fetchMessages();

        // Subscribe to new messages
        const channel = supabase.channel(`chat_${conversationId}`)
            .on(
                'postgres_changes',
                {
                    event: 'INSERT',
                    schema: 'public',
                    table: 'messages',
                    filter: `conversation_id=eq.${conversationId}`
                },
                (payload) => {
                    const newMessage = payload.new as Message;

                    // Play sound if message is not from me
                    if (user && newMessage.sender_id !== user.id) {
                        playNotificationSound();
                    }

                    setMessages((prev) => {
                        // Check if we already have this message (dedup logic for optimistic updates)
                        // identifying via ID or temporary ID assumption? 
                        // Real messages have UUIDs. Optimistic have 'temp-' IDs.
                        // We replace the optimistic one if it matches content/timestamp, or just append distinct ones.
                        // Ideally, we filter out our optimistic, but matching is hard without a client ID.
                        // Simple strategy:
                        // If it's my message (sender_id == user.id), remove the optimistic version (if any) and add the real one.

                        if (user && newMessage.sender_id === user.id) {
                            // Filter out any optimistic messages that match the content (heuristic)
                            const cleaned = prev.filter(m => !m.id.startsWith('temp-') || m.content !== newMessage.content);
                            return [...cleaned, newMessage];
                        }

                        // If it's already there (rare race condition), don't add
                        if (prev.some(m => m.id === newMessage.id)) return prev;

                        return [...prev, newMessage];
                    });
                }
            )
            .subscribe();

        return () => {
            supabase.removeChannel(channel);
        };
    }, [conversationId, user]); // Added user dependency to ensure sender_id check works

    // ...

    const handleSend = async () => {
        if (!inputText.trim() || !user || !conversationId) return;

        const content = inputText.trim();
        setInputText(''); // Optimistic clear

        // Create Optimistic Message
        const tempId = `temp-${Date.now()}`;
        const optimisticMsg: Message = {
            id: tempId,
            content: content,
            sender_id: user.id,
            created_at: new Date().toISOString(),
        };

        // Add to UI immediately
        setMessages(prev => [...prev, optimisticMsg]);
        // Scroll to bottom immediately
        setTimeout(() => flatListRef.current?.scrollToEnd({ animated: true }), 100);

        try {
            const { error } = await supabase
                .from('messages')
                .insert({
                    conversation_id: conversationId,
                    sender_id: user.id,
                    content: content,
                });

            if (error) {
                // Remove optimistic message on error
                setMessages(prev => prev.filter(m => m.id !== tempId));
                throw error;
            }
            // On success, the real message will come via subscription and replace this one logic in subscription
        } catch (error) {
            console.error('Error sending message:', error);
            Alert.alert('Error', 'Failed to send message.');
        }
    };
    const handlePickImage = async () => {
        // PERMISSION REQUEST
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
            Alert.alert('Permission needed', 'Please allow access to your photos to send images.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            quality: 0.8,
        });

        if (!result.canceled && result.assets[0]) {
            uploadAndSendImage(result.assets[0].uri);
        }
    };

    const uploadAndSendImage = async (uri: string) => {
        if (!user || !conversationId) return;
        setUploading(true);

        try {
            // 1. Upload to Supabase
            const filename = `chat/${conversationId}/${Date.now()}.jpg`;
            const formData = new FormData();

            // React Native specific File object construction for FormData
            const photo = {
                uri: uri,
                name: filename,
                type: 'image/jpeg',
            } as any;

            formData.append('file', photo);

            // Note: Supabase JS Client 'upload' works differently in React Native usually requiring ArrayBuffer or Blob
            // But we'll try the standard way first. If it fails, we use base64 or fetch(uri).blob()

            const response = await fetch(uri);
            const blob = await response.blob();

            const { data, error: uploadError } = await supabase.storage
                .from('chat-attachments')
                .upload(filename, blob, {
                    contentType: 'image/jpeg',
                    upsert: false
                });

            if (uploadError) throw uploadError;

            // 2. Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from('chat-attachments')
                .getPublicUrl(filename);

            // 3. Create Message
            const { error: msgError } = await supabase
                .from('messages')
                .insert({
                    conversation_id: conversationId,
                    sender_id: user.id,
                    content: '[Image]',
                    attachment_url: publicUrl,
                    attachment_type: 'image'
                });

            if (msgError) throw msgError;

        } catch (error: any) {
            console.error('Upload failed:', error);
            Alert.alert('Upload Failed', error.message);
        } finally {
            setUploading(false);
        }
    };

    const renderMessage = ({ item }: { item: Message }) => {
        const isMe = user ? item.sender_id === user.id : false;

        return (
            <View style={[
                styles.messageBubble,
                isMe ? styles.myMessage : styles.theirMessage
            ]}>
                {item.attachment_url ? (
                    <TouchableOpacity onPress={() => {/* Maybe open full screen? */ }}>
                        <Image
                            source={{ uri: item.attachment_url }}
                            style={styles.attachmentImage}
                            resizeMode="cover"
                        />
                    </TouchableOpacity>
                ) : (
                    <Text style={[styles.messageText, isMe ? styles.myText : styles.theirText]}>
                        {item.content}
                    </Text>
                )}
                <Text style={[styles.timestamp, isMe ? styles.myTimestamp : styles.theirTimestamp]}>
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
            </View>
        );
    };

    return (
        <View style={styles.container}>
            {/* Header */}
            <View style={[styles.header, { paddingTop: insets.top }]}>
                <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
                    <ChevronLeft size={24} color={THEME.colors.text.primary} />
                </TouchableOpacity>
                <View style={styles.headerInfo}>
                    <Text style={styles.headerTitle}>Conversation</Text>
                    {subject && <Text style={styles.headerSubtitle}>{subject}</Text>}
                </View>
            </View>

            {/* Messages List */}
            {loading ? (
                <View style={styles.center}>
                    <ActivityIndicator size="large" color={THEME.colors.primary} />
                </View>
            ) : (
                <FlatList
                    ref={flatListRef}
                    data={messages}
                    keyExtractor={item => item.id}
                    renderItem={renderMessage}
                    contentContainerStyle={[styles.listContent]}
                    onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
                    onLayout={() => flatListRef.current?.scrollToEnd({ animated: true })}
                />
            )}

            {/* Input Area */}
            <KeyboardAvoidingView
                behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
                style={{ flexShrink: 0 }}
            >
                <View style={[styles.inputContainer, { paddingBottom: Math.max(insets.bottom, 10) }]}>
                    <TouchableOpacity onPress={handlePickImage} style={styles.attachBtn} disabled={uploading}>
                        {uploading ? <ActivityIndicator size="small" color="#999" /> : <Paperclip size={24} color="#999" />}
                    </TouchableOpacity>

                    <TextInput
                        style={styles.input}
                        placeholder="Type a message..."
                        value={inputText}
                        onChangeText={setInputText}
                        multiline
                    />

                    <TouchableOpacity
                        onPress={handleSend}
                        style={[styles.sendBtn, !inputText.trim() && { backgroundColor: '#ccc' }]}
                        disabled={!inputText.trim()}
                    >
                        <Send size={20} color="#fff" />
                    </TouchableOpacity>
                </View>
            </KeyboardAvoidingView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#F5F5F5',
    },
    header: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: '#fff',
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
    },
    backBtn: {
        marginRight: 16,
    },
    headerInfo: {
        flex: 1,
    },
    headerTitle: {
        fontSize: 16,
        fontWeight: 'bold',
        color: '#333',
    },
    headerSubtitle: {
        fontSize: 12,
        color: '#666',
    },
    center: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    listContent: {
        padding: 16,
        paddingBottom: 20,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 10,
    },
    myMessage: {
        alignSelf: 'flex-end',
        backgroundColor: THEME.colors.primary,
        borderBottomRightRadius: 4,
    },
    theirMessage: {
        alignSelf: 'flex-start',
        backgroundColor: '#fff',
        borderBottomLeftRadius: 4,
        ...THEME.shadows.small,
    },
    messageText: {
        fontSize: 15,
        lineHeight: 20,
    },
    myText: {
        color: '#fff',
    },
    theirText: {
        color: '#333',
    },
    timestamp: {
        fontSize: 10,
        marginTop: 4,
        alignSelf: 'flex-end',
    },
    myTimestamp: {
        color: 'rgba(255,255,255,0.7)',
    },
    theirTimestamp: {
        color: '#999',
    },
    attachmentImage: {
        width: 200,
        height: 150,
        borderRadius: 8,
    },
    inputContainer: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 10,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#eee',
    },
    attachBtn: {
        padding: 10,
        marginRight: 8,
    },
    input: {
        flex: 1,
        backgroundColor: '#f0f0f0',
        borderRadius: 20,
        paddingHorizontal: 16,
        paddingVertical: 10,
        maxHeight: 100,
        fontSize: 15,
    },
    sendBtn: {
        backgroundColor: THEME.colors.primary,
        width: 40,
        height: 40,
        borderRadius: 20,
        justifyContent: 'center',
        alignItems: 'center',
        marginLeft: 8,
    },
});
