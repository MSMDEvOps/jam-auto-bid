import React from 'react';
import { View, Text, Image, ScrollView, StyleSheet, TouchableOpacity, Dimensions } from 'react-native';
import { RouteProp, useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { RootStackParamList } from '../../navigation/types';
import { MapPin, Calendar, Gauge, ArrowLeft, Heart, ShieldAlert, Edit } from 'lucide-react-native';
import { Vehicle } from '../../data/dummyVehicles';
import { THEME } from '../../constants/theme';
import AnimatedButton from '../../components/common/AnimatedButton';

type DetailScreenRouteProp = RouteProp<{ params: { vehicle: Vehicle } }, 'params'>;

import { useTheme } from '../../hooks/useTheme';
import { useAuthStore } from '../../store/authStore';
import { supabase } from '../../services/supabase';

const { width } = Dimensions.get('window');

export default function VehicleDetailScreen() {
    const navigation = useNavigation();
    const route = useRoute<DetailScreenRouteProp>();
    const insets = useSafeAreaInsets();
    const { vehicle } = route.params;
    const { colors } = useTheme();
    const { user } = useAuthStore();
    const styles = React.useMemo(() => createStyles(colors), [colors]);
    const [activeImageIndex, setActiveImageIndex] = React.useState(0);

    // Resolve images: check array, then single url, then legacy image, then placeholder
    const images = (vehicle as any).images && (vehicle as any).images.length > 0
        ? (vehicle as any).images
        : [(vehicle as any).image_url || vehicle.image || 'https://via.placeholder.com/400'];

    const formatCurrency = (amount: number) => {
        return '$' + amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    };

    const handleMessageSeller = async () => {
        if (!user) {
            // Alert.alert('Sign In Required', 'Please sign in to message the seller.');
            // Or navigate to Auth
            (navigation as any).navigate('Auth');
            return;
        }

        if (!vehicle.seller_id) {
            // Fallback if missing
            console.warn('Seller ID missing');
            return;
        }

        try {
            // 1. Check if conversation exists
            const { data: existingConv } = await supabase
                .from('conversations')
                .select('id')
                .or(`participant_a.eq.${user.id},participant_b.eq.${user.id}`)
                .eq('subject_id', vehicle.id)
                .single();

            if (existingConv) {
                (navigation as any).navigate('Chat', {
                    conversationId: existingConv.id,
                    subject: vehicle.title
                });
                return;
            }

            // 2. Create new conversation
            if (vehicle.seller_id === user.id) return; // Can't msg self

            const { data: newConv, error: createError } = await supabase
                .from('conversations')
                .insert({
                    participant_a: user.id,
                    participant_b: vehicle.seller_id,
                    subject_id: vehicle.id,
                    subject_type: 'vehicle',
                    last_message: 'Started a new inquiry'
                })
                .select()
                .single();

            if (createError) throw createError;

            if (newConv) {
                (navigation as any).navigate('Chat', {
                    conversationId: newConv.id,
                    subject: vehicle.title
                });
            }

        } catch (error: any) {
            console.error('Error starting conversation:', error);
        }
    };

    return (
        <View style={styles.container}>
            <ScrollView bounces={false} showsVerticalScrollIndicator={false}>
                {/* Image Header */}
                {/* Image Carousel */}
                <View style={styles.imageContainer}>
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

                    <TouchableOpacity
                        style={styles.backButton}
                        onPress={() => navigation.goBack()}
                    >
                        <ArrowLeft size={24} color="#000" />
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

                {/* Content */}
                <View style={styles.content}>
                    <View style={styles.header}>
                        <View style={{ flex: 1 }}>
                            <Text style={styles.condition}>{vehicle.condition}</Text>
                            <Text style={styles.title}>{vehicle.title}</Text>
                        </View>
                        <TouchableOpacity style={styles.favButton}>
                            <Heart size={24} color={colors.text.primary} />
                        </TouchableOpacity>
                    </View>

                    <Text style={styles.price}>{formatCurrency(vehicle.price)}</Text>

                    {/* Quick Specs */}
                    <View style={styles.specsContainer}>
                        <View style={styles.specItem}>
                            <Calendar size={20} color={colors.text.secondary} />
                            <Text style={styles.specLabel}>{vehicle.year}</Text>
                        </View>
                        <View style={styles.specLine} />
                        <View style={styles.specItem}>
                            <Gauge size={20} color={colors.text.secondary} />
                            <Text style={styles.specLabel}>{vehicle.mileage ? vehicle.mileage.toLocaleString() : 'N/A'} km</Text>
                        </View>
                        <View style={styles.specLine} />
                        <View style={styles.specItem}>
                            <MapPin size={20} color={colors.text.secondary} />
                            <Text style={styles.specLabel}>{vehicle.location}</Text>
                        </View>
                    </View>

                    {/* Description Section */}
                    <Text style={styles.sectionTitle}>Description</Text>
                    <Text style={styles.description}>
                        This {vehicle.year} {vehicle.make} {vehicle.model} is in {(vehicle.condition || '').toLowerCase()} condition.
                        Located in {vehicle.location}. Great opportunity for buyers looking for a reliable vehicle at a competitive price.
                    </Text>

                    {/* Seller Info */}
                    {(vehicle as any).seller_name && (
                        <View style={{ marginBottom: 20, flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                            <Text style={{ ...THEME.typography.caption, color: colors.text.secondary }}>Sold by:</Text>
                            <Text style={{ ...THEME.typography.body, fontWeight: 'bold', color: colors.text.primary }}>
                                {(vehicle as any).seller_name}
                            </Text>
                        </View>
                    )}

                    {vehicle.condition === 'Damaged' && (
                        <View style={styles.warningBox}>
                            <ShieldAlert size={24} color={colors.status.error} />
                            <Text style={styles.warningText}>
                                This vehicle is sold as damaged/wrecked. Please inspect carefully before bidding.
                            </Text>
                        </View>
                    )}

                </View>
            </ScrollView>

            {/* Action Bar */}
            <View style={[styles.bottomBar, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                {user?.id === vehicle.seller_id ? (
                    <View style={styles.actionButtons}>
                        <AnimatedButton
                            title="Manage Listing"
                            onPress={() => console.log('Manage')}
                            variant="primary"
                            style={{ flex: 1, backgroundColor: colors.text.secondary }}
                            icon={<Edit size={20} color="#fff" />}
                        />
                    </View>
                ) : (
                    <View style={styles.actionButtons}>
                        <AnimatedButton
                            title="Message Seller"
                            onPress={handleMessageSeller}
                            variant="secondary"
                            style={{ flex: 1 }}
                            textStyle={{ color: colors.text.primary }}
                            icon={<Edit size={20} color={colors.text.primary} />}
                        />
                        <AnimatedButton
                            title="Buy Now"
                            onPress={() => console.log('Buy Now')}
                            variant="primary"
                            style={{ flex: 1 }}
                        />
                    </View>
                )}
            </View>
        </View>
    );
}

const createStyles = (colors: typeof THEME.colors) => StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: colors.background,
    },
    imageContainer: {
        height: 350,
        width: '100%',
        position: 'relative',
    },
    image: {
        width: width,
        height: '100%',
        resizeMode: 'cover',
    },
    backButton: {
        position: 'absolute',
        top: 50,
        left: 20,
        width: 40,
        height: 40,
        borderRadius: 20,
        backgroundColor: 'rgba(255,255,255,0.9)', // Keep white for contrast on image
        justifyContent: 'center',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    content: {
        padding: THEME.spacing.l,
        paddingBottom: 100,
        borderTopLeftRadius: THEME.borderRadius.xl,
        borderTopRightRadius: THEME.borderRadius.xl,
        marginTop: -30,
        backgroundColor: colors.background,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: 10,
    },
    condition: {
        ...THEME.typography.caption,
        color: colors.text.secondary,
        textTransform: 'uppercase',
        fontWeight: '700',
        marginBottom: 4,
    },
    title: {
        ...THEME.typography.h2,
        color: colors.text.primary,
        lineHeight: 30,
    },
    favButton: {
        width: 44,
        height: 44,
        borderRadius: 22,
        backgroundColor: colors.surface,
        justifyContent: 'center',
        alignItems: 'center',
        ...THEME.shadows.small,
    },
    price: {
        ...THEME.typography.h1,
        color: colors.primary,
        marginBottom: 24,
    },
    specsContainer: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        backgroundColor: colors.surface,
        padding: 16,
        borderRadius: 12,
        marginBottom: 24,
        ...THEME.shadows.small,
    },
    specItem: {
        alignItems: 'center',
        flex: 1,
    },
    specLabel: {
        marginTop: 6,
        fontWeight: '600',
        color: colors.text.secondary,
        fontSize: 12,
    },
    specLine: {
        width: 1,
        backgroundColor: colors.border,
        height: '80%',
        alignSelf: 'center',
    },
    sectionTitle: {
        ...THEME.typography.h3,
        marginBottom: 10,
        color: colors.text.primary,
    },
    description: {
        ...THEME.typography.body,
        color: colors.text.secondary,
        marginBottom: 20,
    },
    warningBox: {
        backgroundColor: colors.background === '#000000' ? '#3E1010' : '#FFF5F5', // Darker red for dark mode
        padding: 16,
        borderRadius: 10,
        borderWidth: 1,
        borderColor: colors.status.error,
        flexDirection: 'row',
        alignItems: 'center',
    },
    warningText: {
        marginLeft: 10,
        color: colors.status.error,
        flex: 1,
        fontSize: 14,
        fontWeight: '500',
    },
    bottomBar: {
        position: 'absolute',
        bottom: 0,
        left: 0,
        right: 0,
        backgroundColor: colors.surface,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        padding: 20,
        ...THEME.shadows.large,
    },
    actionButtons: {
        flexDirection: 'row',
        gap: 12,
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
});
