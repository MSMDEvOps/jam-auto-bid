import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TextInput, TouchableOpacity, KeyboardAvoidingView, Platform, Alert, Image, ActivityIndicator } from 'react-native';
import { Send, Image as ImageIcon, X } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import * as ImagePicker from 'expo-image-picker';
import { decode } from 'base64-arraybuffer';
import { useRoute, useNavigation, RouteProp } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { supabase } from '../../services/supabase';
import { useAuthStore } from '../../store/authStore';

interface Message {
    id: string;
    conversation_id: string;
    sender_id: string;
    content: string;
    attachment_url?: string;
    attachment_type?: string;
    created_at: string;
}

export default function NegotiationScreen() {
    const route = useRoute<RouteProp<RootStackParamList, 'Negotiation'>>();
    const navigation = useNavigation();
    const { user } = useAuthStore();
    const { conversationId: paramId, otherUserName, vehicle, subjectType } = route.params || {};
    const [conversationId, setConversationId] = useState(paramId);
    const [messages, setMessages] = useState<Message[]>([]);
    const [inputText, setInputText] = useState('');
    const [uploading, setUploading] = useState(false);
    const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
    const flatListRef = React.useRef<FlatList>(null);

    const pickImage = async () => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.8,
            base64: true,
        });

        if (!result.canceled) {
            setSelectedImage(result.assets[0]);
        }
    };

    const uploadAttachment = async () => {
        if (!selectedImage || !selectedImage.base64) return null;

        const fileExt = selectedImage.uri.split('.').pop();
        const fileName = `${Date.now()}.${fileExt}`;
        const filePath = `${conversationId}/${fileName}`;

        const { error: uploadError } = await supabase.storage
            .from('chat-attachments')
            .upload(filePath, decode(selectedImage.base64), {
                contentType: 'image/jpeg',
                upsert: false
            });

        if (uploadError) {
            Alert.alert('Upload Error', uploadError.message);
            return null;
        }

        const { data } = supabase.storage.from('chat-attachments').getPublicUrl(filePath);
        return data.publicUrl;
    };

    // Lookup conversation/fetch messages effects...
    useEffect(() => {
        const findConversation = async () => {
            if (!conversationId && vehicle?.id && user) {
                // Pseudo-code for conversation lookup
                const { data } = await supabase.from('conversations')
                    .select('id')
                    .eq('subject_id', vehicle.id)
                    .or(`participant_a.eq.${user.id},participant_b.eq.${user.id}`) // My chats
                    .single();

                if (data) setConversationId(data.id);
                else {
                    // Logic to create new conversation would go here or on "first message"
                    // For now, we wait for first message to create?
                    // Better: Create on mount if not exists
                }
            }
        };
        findConversation();
    }, [conversationId, vehicle, user]);

    useEffect(() => {
        if (conversationId) {
            fetchMessages();
            subscribeToMessages();
        }
    }, [conversationId]);

    const fetchMessages = async () => {
        const { data, error } = await supabase
            .from('messages')
            .select('*')
            .eq('conversation_id', conversationId)
            .order('created_at', { ascending: true });

        if (data) setMessages(data);
    };

    const subscribeToMessages = () => {
        const channel = supabase
            .channel(`public:messages:${conversationId}`)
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
                    setMessages((prev) => [...prev, newMessage]);
                    // Mark as read if not me (simple version)
                }
            )
            .subscribe();

        return () => supabase.removeChannel(channel);
    };

    const sendMessage = async () => {
        if ((!inputText.trim() && !selectedImage) || !user || !conversationId) return;

        setUploading(true);
        let attachmentUrl = null;

        try {
            if (selectedImage) {
                attachmentUrl = await uploadAttachment();
                if (!attachmentUrl && !inputText.trim()) {
                    setUploading(false);
                    return;
                }
            }

            const content = inputText.trim();
            setInputText('');
            setSelectedImage(null);

            const { error } = await supabase.from('messages').insert({
                conversation_id: conversationId,
                sender_id: user.id,
                content: content,
                attachment_url: attachmentUrl,
                attachment_type: attachmentUrl ? 'image' : null
            });

            if (error) {
                Alert.alert('Error', 'Failed to send message');
                setInputText(content);
                if (attachmentUrl) setSelectedImage(selectedImage);
            }
        } catch (e) {
            Alert.alert('Error', 'Unexpected error sending message');
        } finally {
            setUploading(false);
        }
    };

    const renderMessage = ({ item }: { item: Message }) => {
        const isUser = item.sender_id === user?.id;
        return (
            <View style={[styles.messageBubble, isUser ? styles.userBubble : styles.sellerBubble]}>
                {item.attachment_url && (
                    <Image source={{ uri: item.attachment_url }} style={styles.messageImage} />
                )}
                {item.content ? (
                    <Text style={[styles.messageText, isUser ? styles.userText : styles.sellerText]}>
                        {item.content}
                    </Text>
                ) : null}
                <Text style={styles.timeText}>
                    {new Date(item.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </Text>
            </View>
        );
    };

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
            style={styles.container}
            keyboardVerticalOffset={90}
        >
            <View style={styles.header}>
                <Text style={styles.title}>
                    {otherUserName || 'Chat'}
                </Text>
                {subjectType && <Text style={styles.subtitle}>Regarding {subjectType}</Text>}
            </View>

            <FlatList
                ref={flatListRef}
                data={messages}
                renderItem={renderMessage}
                keyExtractor={item => item.id}
                contentContainerStyle={styles.listContent}
                onContentSizeChange={() => flatListRef.current?.scrollToEnd({ animated: true })}
            />

            {selectedImage && (
                <View style={styles.imagePreviewContainer}>
                    <Image source={{ uri: selectedImage.uri }} style={styles.imagePreview} />
                    <TouchableOpacity style={styles.removeImage} onPress={() => setSelectedImage(null)}>
                        <X size={16} color="#fff" />
                    </TouchableOpacity>
                </View>
            )}

            <View style={styles.inputContainer}>
                <TouchableOpacity onPress={pickImage} style={styles.attachButton}>
                    <ImageIcon size={24} color="#666" />
                </TouchableOpacity>

                <TextInput
                    style={styles.input}
                    placeholder="Type a message..."
                    value={inputText}
                    onChangeText={setInputText}
                    onSubmitEditing={sendMessage}
                />
                <TouchableOpacity style={styles.sendButton} onPress={sendMessage} disabled={uploading}>
                    {uploading ? <ActivityIndicator size="small" color="#fff" /> : <Send size={24} color="#fff" />}
                </TouchableOpacity>
            </View>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    header: {
        padding: 20,
        borderBottomWidth: 1,
        borderBottomColor: '#eee',
        backgroundColor: '#f8f9fa',
    },
    title: {
        fontSize: 20,
        fontWeight: 'bold',
    },
    subtitle: {
        fontSize: 14,
        color: '#666',
    },
    listContent: {
        padding: 20,
    },
    messageBubble: {
        maxWidth: '80%',
        padding: 12,
        borderRadius: 16,
        marginBottom: 10,
    },
    userBubble: {
        alignSelf: 'flex-end',
        backgroundColor: THEME.colors.primary,
        borderBottomRightRadius: 4,
    },
    sellerBubble: {
        alignSelf: 'flex-start',
        backgroundColor: '#f0f0f0',
        borderBottomLeftRadius: 4,
    },
    messageText: {
        fontSize: 16,
    },
    userText: {
        color: '#fff',
    },
    sellerText: {
        color: '#333',
    },
    timeText: {
        fontSize: 10,
        marginTop: 4,
        color: 'rgba(0,0,0,0.5)',
        alignSelf: 'flex-end',
    },
    inputContainer: {
        padding: 15,
        borderTopWidth: 1,
        borderTopColor: '#eee',
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
    },
    input: {
        flex: 1,
        backgroundColor: '#f5f5f5',
        padding: 10,
        borderRadius: 20,
        fontSize: 16,
        height: 44,
    },
    sendButton: {
        backgroundColor: THEME.colors.primary,
        width: 44,
        height: 44,
        borderRadius: 22,
        justifyContent: 'center',
        alignItems: 'center',
    },
    messageImage: {
        width: 200,
        height: 150,
        borderRadius: 8,
        marginBottom: 5,
        resizeMode: 'cover',
    },
    attachButton: {
        marginRight: 10,
    },
    imagePreviewContainer: {
        flexDirection: 'row',
        padding: 10,
        backgroundColor: '#f0f0f0',
        alignItems: 'center',
    },
    imagePreview: {
        width: 60,
        height: 60,
        borderRadius: 8,
        marginRight: 10,
    },
    removeImage: {
        position: 'absolute',
        top: 5,
        left: 60,
        backgroundColor: 'rgba(0,0,0,0.5)',
        borderRadius: 10,
        width: 20,
        height: 20,
        justifyContent: 'center',
        alignItems: 'center',
    },
});
