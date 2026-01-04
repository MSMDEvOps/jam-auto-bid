import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity, Dimensions, Alert, Linking, StatusBar } from 'react-native';
import { RouteProp, useRoute, useNavigation } from '@react-navigation/native';
import { RootStackParamList } from '../../navigation/types';
import { ArrowLeft, MessageSquare, Phone, Share2, Heart, Tag, Wrench, Car, MapPin, Edit } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { THEME } from '../../constants/theme';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../services/supabase';

type RouteProps = RouteProp<RootStackParamList, 'PartDetail'>;

const { width } = Dimensions.get('window');

import { getDisplayName } from '../../utils/userUtils';

// ...

export default function PartDetailScreen() {
    const route = useRoute<RouteProps>();
    const navigation = useNavigation<any>();
    const insets = useSafeAreaInsets();
    const { part: initialPart } = route.params;
    const { user } = useAuthStore();

    // State to hold the full part data (starts with params, updates with fetch)
    const [part, setPart] = useState<any>(initialPart);
    const [activeImageIndex, setActiveImageIndex] = useState(0);

    // Fetch fresh data including seller profile
    React.useEffect(() => {
        const fetchPartDetails = async () => {
            try {
                const { data, error } = await supabase
                    .from('parts')
                    .select('*, profiles(full_name, account_type, business_name)')
                    .eq('id', initialPart.id)
                    .single();

                if (error) throw error;
                if (data) {
                    setPart(data);
                }
            } catch (error) {
                console.error('Error fetching part details:', error);
            }
        };
        fetchPartDetails();
    }, [initialPart.id]);

    const sellerName = getDisplayName(part.profiles) || (part as any).seller_name || 'Part Seller';

    const handleMessageSeller = async () => {
        if (!user) {
            Alert.alert('Sign In Required', 'You must be signed in to message the seller.', [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Sign In', onPress: () => navigation.navigate('Auth') }
            ]);
            return;
        }

        if (user.id === part.seller_id) {
            Alert.alert('Owner', 'You cannot message yourself.');
            return;
        }

        // Navigate to Negotiation Screen
        navigation.navigate('Negotiation', {
            otherUserName: sellerName,
            subjectId: part.id,
            subjectType: 'part',
        });
    };

    const handleCallSeller = () => {
        Linking.openURL(`tel:1234567890`); // Mock or use part.seller_phone
    };

    const formatCurrency = (amount: number) => {
        return new Intl.NumberFormat('en-JM', { style: 'currency', currency: 'JMD', minimumFractionDigits: 0 }).format(amount);
    };

    // Images array
    const images = part.images && part.images.length > 0
        ? part.images
        : [part.image_url || 'https://via.placeholder.com/400'];

    return (
        <View style={styles.container}>
            <StatusBar barStyle="light-content" backgroundColor="#000" />

            <ScrollView contentContainerStyle={{ paddingBottom: 100 }}>
                {/* Image Carousel */}
                <View style={styles.carouselContainer}>
                    <ScrollView
                        horizontal
                        pagingEnabled
                        showsHorizontalScrollIndicator={false}
                        onScroll={(e) => {
                            const slide = Math.ceil(e.nativeEvent.contentOffset.x / e.nativeEvent.layoutMeasurement.width);
                            if (slide !== activeImageIndex) setActiveImageIndex(slide);
                        }}
                        scrollEventThrottle={16}
                    >
                        {images.map((img: string, index: number) => (
                            <Image key={index} source={{ uri: img }} style={styles.image} />
                        ))}
                    </ScrollView>

                    {/* Back Button */}
                    <TouchableOpacity style={styles.backButton} onPress={() => navigation.goBack()}>
                        <ArrowLeft size={24} color="#fff" />
                    </TouchableOpacity>

                    {/* Pagination Dots */}
                    {images.length > 1 && (
                        <View style={styles.pagination}>
                            {images.map((_, i) => (
                                <View key={i} style={[styles.dot, i === activeImageIndex && styles.activeDot]} />
                            ))}
                        </View>
                    )}
                </View>

                <View style={styles.content}>
                    {/* Header Info */}
                    <View style={styles.headerRow}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.title}>{part.title}</Text>
                            <View style={styles.categoryBadge}>
                                <Text style={styles.categoryText}>{part.category}</Text>
                            </View>
                        </View>
                        <Text style={styles.price}>{formatCurrency(part.price)}</Text>
                    </View>

                    <View style={styles.divider} />

                    {/* Quick Specs */}
                    <View style={styles.specsGrid}>
                        <View style={styles.specItem}>
                            <Tag size={20} color={THEME.colors.text.secondary} />
                            <Text style={styles.specLabel}>Condition</Text>
                            <Text style={styles.specValue}>{part.condition || 'N/A'}</Text>
                        </View>
                        <View style={styles.specItem}>
                            <Wrench size={20} color={THEME.colors.text.secondary} />
                            <Text style={styles.specLabel}>Part No.</Text>
                            <Text style={[styles.specValue, { fontSize: 12 }]}>{part.part_number || 'N/A'}</Text>
                        </View>
                        <View style={styles.specItem}>
                            <Car size={20} color={THEME.colors.text.secondary} />
                            <Text style={styles.specLabel}>Stock</Text>
                            <Text style={styles.specValue}>{part.stock_quantity || 1}</Text>
                        </View>
                        <View style={styles.specItem}>
                            <MapPin size={20} color={THEME.colors.text.secondary} />
                            <Text style={styles.specLabel}>Location</Text>
                            <Text style={styles.specValue}>Kingston</Text>
                        </View>
                    </View>

                    {/* Seller Info */}
                    <View style={{ marginTop: 20, marginBottom: 10, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                        <Text style={{ ...THEME.typography.caption, color: THEME.colors.text.secondary }}>Sold by:</Text>
                        <Text style={{ ...THEME.typography.body, fontWeight: 'bold', color: THEME.colors.text.primary }}>
                            {sellerName}
                        </Text>
                    </View>

                    <View style={styles.divider} />

                    {/* Description */}
                    <Text style={styles.sectionTitle}>Description</Text>
                    <Text style={styles.description}>
                        {part.description || 'No description provided.'}
                    </Text>

                    <View style={styles.divider} />

                    {/* Compatibility */}
                    {part.compatibility && (
                        <>
                            <Text style={styles.sectionTitle}>Fits Vehicles</Text>
                            <View style={styles.compatContainer}>
                                {/* Handling compat if array or object. Assuming array of objects based on dummy/schema */}
                                {Array.isArray(part.compatibility) ? (
                                    part.compatibility.map((c: any, index: number) => (
                                        <View key={index} style={styles.compatItem}>
                                            <Car size={16} color={THEME.colors.primary} />
                                            <Text style={styles.compatText}>
                                                {c.make} {c.model} ({c.yearStart}-{c.yearEnd})
                                            </Text>
                                        </View>
                                    ))
                                ) : (
                                    <Text style={styles.description}>Universal Fit / Check description</Text>
                                )}
                            </View>
                        </>
                    )}
                </View>
            </ScrollView>

            {/* Sticky Action Footer */}
            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                {user?.id === part.seller_id ? (
                    <TouchableOpacity
                        style={[styles.messageButton, { backgroundColor: THEME.colors.text.secondary }]}
                        onPress={() => Alert.alert('Manage Listing', 'Edit/Delete functionality coming soon.')}
                    >
                        <Edit size={20} color="#fff" style={{ marginRight: 8 }} />
                        <Text style={styles.messageButtonText}>Manage Listing</Text>
                    </TouchableOpacity>
                ) : (
                    <>
                        <TouchableOpacity style={styles.callButton} onPress={handleCallSeller}>
                            <Phone size={24} color={THEME.colors.primary} />
                        </TouchableOpacity>
                        <TouchableOpacity style={styles.messageButton} onPress={handleMessageSeller}>
                            <MessageSquare size={20} color="#fff" style={{ marginRight: 8 }} />
                            <Text style={styles.messageButtonText}>Message Seller</Text>
                        </TouchableOpacity>
                    </>
                )}
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    carouselContainer: {
        height: 300,
        width: width,
        position: 'relative',
    },
    image: {
        width: width,
        height: 300,
        resizeMode: 'cover',
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'center',
        alignItems: 'center',
    },
    pagination: {
        position: 'absolute',
        bottom: 20,
        flexDirection: 'row',
        width: '100%',
        justifyContent: 'center',
        gap: 8,
    },
    dot: {
        width: 8,
        height: 8,
        borderRadius: 4,
        backgroundColor: 'rgba(255,255,255,0.5)',
    },
    activeDot: {
        backgroundColor: '#fff',
        width: 20,
    },
    content: {
        padding: 20,
    },
    headerRow: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 20,
    },
    title: {
        fontSize: 22,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
        marginBottom: 8,
    },
    categoryBadge: {
        backgroundColor: '#eee',
        paddingHorizontal: 8,
        paddingVertical: 4,
        borderRadius: 4,
        alignSelf: 'flex-start',
    },
    categoryText: {
        fontSize: 12,
        color: '#666',
        fontWeight: '600',
    },
    price: {
        fontSize: 24,
        fontWeight: 'bold',
        color: THEME.colors.primary,
    },
    divider: {
        height: 1,
        backgroundColor: '#eee',
        marginVertical: 20,
    },
    specsGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 20,
    },
    specItem: {
        width: '45%',
        padding: 12,
        backgroundColor: '#f9f9f9',
        borderRadius: 12,
        gap: 4,
    },
    specLabel: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
        marginTop: 4,
    },
    specValue: {
        fontSize: 16,
        fontWeight: '600',
        color: THEME.colors.text.primary,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        marginBottom: 10,
        color: THEME.colors.text.primary,
    },
    description: {
        fontSize: 16,
        lineHeight: 24,
        color: THEME.colors.text.secondary,
    },
    compatContainer: {
        gap: 10,
    },
    compatItem: {
        flexDirection: 'row',
        alignItems: 'center',
        gap: 10,
        backgroundColor: '#E3F2FD',
        padding: 12,
        borderRadius: 8,
    },
    compatText: {
        fontSize: 14,
        color: THEME.colors.text.primary,
        fontWeight: '500',
    },
    footer: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        padding: 20,
        backgroundColor: '#fff',
        borderTopWidth: 1,
        borderTopColor: '#eee',
        flexDirection: 'row',
        gap: 15,
        ...THEME.shadows.medium,
    },
    callButton: {
        width: 56,
        height: 56,
        borderRadius: 16,
        backgroundColor: '#f0f0f0', // or secondary
        justifyContent: 'center',
        alignItems: 'center',
    },
    messageButton: {
        flex: 1,
        height: 56,
        borderRadius: 16,
        backgroundColor: THEME.colors.primary,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
    },
    messageButtonText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
    },
});
