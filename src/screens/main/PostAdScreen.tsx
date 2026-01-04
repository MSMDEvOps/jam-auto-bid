import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert, Image } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { THEME } from '../../constants/theme';
import { Camera, ChevronLeft, ChevronRight, Upload, Car, Gavel, ScanBarcode, CheckCircle, XCircle } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../services/supabase';
import { useAuthStore } from '../../store/authStore';

type Step = 'type' | 'details' | 'photos' | 'review';
type AdType = 'direct' | 'auction' | 'parts';

export default function PostAdScreen() {
    const navigation = useNavigation();
    const insets = useSafeAreaInsets();
    const [step, setStep] = useState<Step>('type');
    const [adType, setAdType] = useState<AdType | null>(null);
    const [images, setImages] = useState<string[]>([]);

    // Form Stats
    const [title, setTitle] = useState('');
    const [make, setMake] = useState('');
    const [model, setModel] = useState('');
    const [year, setYear] = useState('');
    const [price, setPrice] = useState('');
    const [description, setDescription] = useState('');

    // Detailed Specs
    const [color, setColor] = useState('');
    const [fuel, setFuel] = useState('');
    const [transmission, setTransmission] = useState('Automatic');
    const [engine, setEngine] = useState('');

    // New Fields
    const [drivetrain, setDrivetrain] = useState('FWD');
    const [seats, setSeats] = useState('5');
    const [bodyType, setBodyType] = useState('Sedan');
    const [steeringSide, setSteeringSide] = useState<string>('RHD');
    const [features, setFeatures] = useState<string[]>([]);

    const handleNext = () => {
        if (step === 'type') {
            if (!adType) {
                Alert.alert('Selection Required', 'Please select an ad type.');
                return;
            }
            setStep('details');
        } else if (step === 'details') {
            if (!title || !price || !description) {
                Alert.alert('Missing Info', 'Please fill in at least Title, Price, and Description.');
                return;
            }
            setStep('photos');
        } else if (step === 'photos') {
            setStep('review');
        }
    };

    const handleBack = () => {
        if (step === 'type') navigation.goBack();
        else if (step === 'details') setStep('type');
        else if (step === 'photos') setStep('details');
        else if (step === 'review') setStep('photos');
    };

    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async () => {
        if (submitting) return;
        setSubmitting(true);

        try {
            if (!user) throw new Error('You must be logged in.');

            const commonData = {
                title,
                description,
                price: parseFloat(price) || 0,
                status: 'pending', // Pending Admin Approval
                seller_id: user.id,
                images,
                created_at: new Date().toISOString(),
                ad_type: adType,
            };

            const vehicleData = {
                ...commonData,
                year: parseInt(year) || new Date().getFullYear(),
                make,
                model,
                color,
                fuel_type: fuel,
                transmission,
                category: adType === 'auction' ? 'auction' : 'used', // Basic mapping
                is_auction: adType === 'auction',
                // New Fields
                drivetrain,
                seats: parseInt(seats) || 5,
                body_type: bodyType,
                steering_side: steeringSide,
                engine_size: engine,
            };

            const partData = {
                ...commonData,
                category: 'parts', // Default category
            };

            const table = adType === 'parts' ? 'parts' : 'vehicles';
            const payload = adType === 'parts' ? partData : vehicleData;

            const { error } = await supabase.from(table).insert(payload);

            if (error) throw error;

            Alert.alert(
                'Success!',
                'Your ad has been submitted for approval. An administrator will review it shortly.',
                [{ text: 'OK', onPress: () => navigation.goBack() }]
            );

        } catch (error: any) {
            Alert.alert('Submission Failed', error.message);
        } finally {
            setSubmitting(false);
        }
    };

    const [uploading, setUploading] = useState(false);
    const { user } = useAuthStore();

    const pickImage = async () => {
        if (images.length >= 7) {
            Alert.alert('Limit Reached', 'You can upload up to 7 photos.');
            return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: [4, 3],
            quality: 0.5, // Optimize size
        });

        if (!result.canceled) {
            uploadImage(result.assets[0].uri);
        }
    };

    const uploadImage = async (uri: string) => {
        if (!user) return;
        setUploading(true);

        try {
            const ext = uri.substring(uri.lastIndexOf('.') + 1);
            const fileName = `${user.id}/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;

            // Standard method for Expo -> Supabase Storage
            const formData = new FormData();
            formData.append('file', {
                uri,
                name: fileName,
                type: `image/${ext}`
            } as any);

            // Determine bucket based on ad type
            const bucketName = adType === 'parts' ? 'parts' : 'vehicles';

            const { data, error } = await supabase.storage
                .from(bucketName) // Use dynamic bucket
                .upload(fileName, formData, {
                    contentType: `image/${ext}`,
                });

            if (error) throw error;

            // Get Public URL
            const { data: { publicUrl } } = supabase.storage
                .from(bucketName)
                .getPublicUrl(fileName);

            setImages([...images, publicUrl]);

        } catch (error: any) {
            Alert.alert('Upload Failed', error.message);
        } finally {
            setUploading(false);
        }
    };

    const removeImage = (url: string) => {
        setImages(images.filter(img => img !== url));
    };

    const renderTypeSelection = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.headerTitle}>Select Ad Type</Text>
            <Text style={styles.headerSubtitle}>What kind of listing are you creating?</Text>

            <TouchableOpacity
                style={[styles.typeCard, adType === 'direct' && styles.typeCardSelected]}
                onPress={() => setAdType('direct')}
            >
                <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
                    <Car size={32} color={THEME.colors.primary} />
                </View>
                <View>
                    <Text style={styles.typeTitle}>Direct Sale</Text>
                    <Text style={styles.typeDesc}>List a vehicle for a fixed price.</Text>
                </View>
                {adType === 'direct' && <CheckCircle size={24} color={THEME.colors.primary} style={styles.checkIcon} />}
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.typeCard, adType === 'auction' && styles.typeCardSelected]}
                onPress={() => setAdType('auction')}
            >
                <View style={[styles.iconBox, { backgroundColor: '#FFF3E0' }]}>
                    <Gavel size={32} color={THEME.colors.secondary} />
                </View>
                <View>
                    <Text style={styles.typeTitle}>Auction</Text>
                    <Text style={styles.typeDesc}>Start a bidding war for your car.</Text>
                </View>
                {adType === 'auction' && <CheckCircle size={24} color={THEME.colors.primary} style={styles.checkIcon} />}
            </TouchableOpacity>

            <TouchableOpacity
                style={[styles.typeCard, adType === 'parts' && styles.typeCardSelected]}
                onPress={() => setAdType('parts')}
            >
                <View style={[styles.iconBox, { backgroundColor: '#E8F5E9' }]}>
                    <ScanBarcode size={32} color={THEME.colors.status.success} />
                </View>
                <View>
                    <Text style={styles.typeTitle}>Parts & Accessories</Text>
                    <Text style={styles.typeDesc}>Sell spare parts or upgrades.</Text>
                </View>
                {adType === 'parts' && <CheckCircle size={24} color={THEME.colors.primary} style={styles.checkIcon} />}
            </TouchableOpacity>
        </View>
    );

    const renderDetailsForm = () => (
        <ScrollView style={styles.scrollContent}>
            <Text style={styles.headerTitle}>Details</Text>
            <Text style={styles.headerSubtitle}>Tell us about your item.</Text>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Listing Title (Short Description)*</Text>
                <TextInput
                    style={styles.input}
                    placeholder="e.g. 2018 Honda Civic EX"
                    value={title}
                    onChangeText={setTitle}
                />
            </View>

            <View style={styles.row}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.label}>Price ($)*</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="0.00"
                        keyboardType="numeric"
                        value={price}
                        onChangeText={setPrice}
                    />
                </View>
                <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.label}>Year</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="YYYY"
                        keyboardType="numeric"
                        value={year}
                        onChangeText={setYear}
                    />
                </View>
            </View>

            <View style={styles.row}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.label}>Make</Text>
                    <TextInput style={styles.input} placeholder="e.g. Toyota" value={make} onChangeText={setMake} />
                </View>
                <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.label}>Model</Text>
                    <TextInput style={styles.input} placeholder="e.g. Camry" value={model} onChangeText={setModel} />
                </View>
            </View>

            {/* Advanced Specs */}
            <Text style={styles.sectionLabel}>Vehicle Specifications</Text>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Transmission</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {['Automatic', 'Manual', 'CVT', 'Tiptronic'].map(opt => (
                        <TouchableOpacity
                            key={opt}
                            style={[styles.chip, transmission === opt && styles.chipSelected]}
                            onPress={() => setTransmission(opt)}
                        >
                            <Text style={[styles.chipText, transmission === opt && styles.chipTextSelected]}>{opt}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Drivetrain</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {['FWD', 'RWD', 'AWD', '4WD'].map(opt => (
                        <TouchableOpacity
                            key={opt}
                            style={[styles.chip, drivetrain === opt && styles.chipSelected]}
                            onPress={() => setDrivetrain(opt)}
                        >
                            <Text style={[styles.chipText, drivetrain === opt && styles.chipTextSelected]}>{opt}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Body Type</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chipRow}>
                    {['Sedan', 'Coupe', 'Hatchback', 'Wagon', 'SUV', 'Truck', 'Van', 'Motorcycle', 'Heavy Equipment', 'RV'].map(opt => (
                        <TouchableOpacity
                            key={opt}
                            style={[styles.chip, bodyType === opt && styles.chipSelected]}
                            onPress={() => setBodyType(opt)}
                        >
                            <Text style={[styles.chipText, bodyType === opt && styles.chipTextSelected]}>{opt}</Text>
                        </TouchableOpacity>
                    ))}
                </ScrollView>
            </View>

            <View style={styles.row}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.label}>Steering</Text>
                    <View style={styles.chipRow}>
                        {['RHD', 'LHD'].map(opt => (
                            <TouchableOpacity
                                key={opt}
                                style={[styles.chip, steeringSide === opt && styles.chipSelected]}
                                onPress={() => setSteeringSide(opt)}
                            >
                                <Text style={[styles.chipText, steeringSide === opt && styles.chipTextSelected]}>{opt}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>
                <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.label}>Seats</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="e.g. 5"
                        keyboardType="numeric"
                        value={seats}
                        onChangeText={setSeats}
                    />
                </View>
            </View>

            <View style={styles.row}>
                <View style={[styles.formGroup, { flex: 1, marginRight: 8 }]}>
                    <Text style={styles.label}>Color</Text>
                    <TextInput style={styles.input} placeholder="e.g. Red" value={color} onChangeText={setColor} />
                </View>
                <View style={[styles.formGroup, { flex: 1, marginLeft: 8 }]}>
                    <Text style={styles.label}>Fuel Type</Text>
                    <TextInput style={styles.input} placeholder="Gas/Diesel" value={fuel} onChangeText={setFuel} />
                </View>
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Engine Size</Text>
                <TextInput style={styles.input} placeholder="e.g. 2000cc or 2.0L" value={engine} onChangeText={setEngine} />
            </View>

            <View style={styles.formGroup}>
                <Text style={styles.label}>Description (Max 350 chars)*</Text>
                <TextInput
                    style={[styles.input, styles.textArea]}
                    placeholder="Describe the condition, features, issues..."
                    multiline
                    numberOfLines={4}
                    maxLength={350}
                    value={description}
                    onChangeText={setDescription}
                />
                <Text style={styles.charCount}>{description.length}/350</Text>
            </View>
        </ScrollView>
    );

    const renderPhotos = () => (
        <View style={styles.stepContainer}>
            <Text style={styles.headerTitle}>Upload Photos</Text>
            <Text style={styles.headerSubtitle}>Add up to 7 photos. Tap to select.</Text>

            <TouchableOpacity
                style={styles.uploadBox}
                onPress={pickImage}
                disabled={uploading}
            >
                {uploading ? (
                    <Text style={styles.uploadText}>Uploading...</Text>
                ) : (
                    <>
                        <Upload size={40} color={THEME.colors.text.secondary} />
                        <Text style={styles.uploadText}>Tap to Upload</Text>
                    </>
                )}
            </TouchableOpacity>

            <View style={styles.photoGrid}>
                {images.map((url, index) => (
                    <TouchableOpacity
                        key={index}
                        style={styles.photoPlaceholder}
                        onPress={() => removeImage(url)}
                    >
                        <Image source={{ uri: url }} style={styles.fakeImage} />
                    </TouchableOpacity>
                ))}
            </View>
            <Text style={{ textAlign: 'center', marginTop: 12, color: THEME.colors.text.secondary }}>
                {images.length} / 7 selected
            </Text>
        </View>
    );

    const renderReview = () => (
        <ScrollView style={styles.scrollContent}>
            <Text style={styles.headerTitle}>Review Ad</Text>
            <Text style={styles.headerSubtitle}>Please confirm details before posting.</Text>

            <View style={styles.reviewCard}>
                <Text style={styles.reviewLabel}>Type</Text>
                <Text style={styles.reviewValue}>{adType?.toUpperCase()}</Text>

                <View style={styles.divider} />

                <Text style={styles.reviewLabel}>Title</Text>
                <Text style={styles.reviewValue}>{title}</Text>

                <View style={styles.divider} />

                <Text style={styles.reviewLabel}>Price</Text>
                <Text style={[styles.reviewValue, { color: THEME.colors.primary, fontWeight: 'bold' }]}>${price}</Text>

                <View style={styles.divider} />

                <Text style={styles.reviewLabel}>Specs</Text>
                <Text style={styles.reviewValue}>{year} {make} {model}</Text>
                <Text style={styles.reviewValue}>{color} • {fuel} • {transmission}</Text>

                <View style={styles.divider} />

                <Text style={styles.reviewLabel}>Description</Text>
                <Text style={styles.reviewBody}>{description}</Text>

                <View style={styles.divider} />

                <Text style={styles.reviewLabel}>Images</Text>
                <Text style={styles.reviewValue}>{images.length} photos attached</Text>
            </View>

            <View style={styles.noticeBox}>
                <CheckCircle size={20} color={THEME.colors.secondary} />
                <Text style={styles.noticeText}>
                    This ad will be pending approval by an administrator before appearing publicly.
                </Text>
            </View>
        </ScrollView>
    );

    return (
        <View style={[styles.container, { paddingTop: insets.top }]}>
            {/* Nav Header */}
            <View style={styles.navHeader}>
                <TouchableOpacity onPress={handleBack} style={styles.navButton}>
                    <ChevronLeft size={24} color={THEME.colors.text.primary} />
                </TouchableOpacity>
                <Text style={styles.navTitle}>Post Ad</Text>
                <View style={{ width: 24 }} />
            </View>

            {/* Step Content */}
            <View style={styles.content}>
                {step === 'type' && renderTypeSelection()}
                {step === 'details' && renderDetailsForm()}
                {step === 'photos' && renderPhotos()}
                {step === 'review' && renderReview()}
            </View>

            {/* Footer Buttons */}
            <View style={[styles.footer, { paddingBottom: Math.max(insets.bottom, 20) }]}>
                <TouchableOpacity style={styles.nextButton} onPress={step === 'review' ? handleSubmit : handleNext}>
                    <Text style={styles.nextButtonText}>
                        {step === 'review' ? 'Submit for Approval' : 'Next'}
                    </Text>
                    {step !== 'review' && <ChevronRight size={20} color="#fff" />}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: THEME.colors.background,
    },
    navHeader: {
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        paddingHorizontal: 16,
        paddingVertical: 12,
        backgroundColor: THEME.colors.surface,
        borderBottomWidth: 1,
        borderColor: THEME.colors.border,
    },
    navButton: {
        padding: 8,
    },
    navTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: THEME.colors.text.primary,
    },
    content: {
        flex: 1,
    },
    stepContainer: {
        padding: 24,
    },
    scrollContent: {
        flex: 1,
        padding: 24,
    },
    headerTitle: {
        fontSize: 28,
        fontWeight: '800',
        color: THEME.colors.text.primary,
        marginBottom: 8,
    },
    headerSubtitle: {
        fontSize: 16,
        color: THEME.colors.text.secondary,
        marginBottom: 32,
    },
    // Type Cards
    typeCard: {
        flexDirection: 'row',
        alignItems: 'center',
        padding: 16,
        backgroundColor: THEME.colors.surface,
        borderRadius: 16,
        marginBottom: 16,
        borderWidth: 2,
        borderColor: 'transparent',
        ...THEME.shadows.small,
    },
    typeCardSelected: {
        borderColor: THEME.colors.primary,
        backgroundColor: '#E8F5E9',
    },
    iconBox: {
        width: 56,
        height: 56,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        marginRight: 16,
    },
    typeTitle: {
        fontSize: 18,
        fontWeight: '700',
        color: THEME.colors.text.primary,
        marginBottom: 4,
    },
    typeDesc: {
        fontSize: 14,
        color: THEME.colors.text.secondary,
    },
    checkIcon: {
        marginLeft: 'auto',
    },
    // Form Inputs
    formGroup: {
        marginBottom: 20,
    },
    row: {
        flexDirection: 'row',
        justifyContent: 'space-between',
    },
    label: {
        fontSize: 14,
        fontWeight: '600',
        color: THEME.colors.text.primary,
        marginBottom: 8,
    },
    input: {
        backgroundColor: THEME.colors.surface,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        borderRadius: 12,
        padding: 14,
        fontSize: 16,
        color: THEME.colors.text.primary,
    },
    textArea: {
        height: 100,
        textAlignVertical: 'top',
    },
    charCount: {
        textAlign: 'right',
        marginTop: 4,
        fontSize: 12,
        color: THEME.colors.text.secondary || '#999',
    },
    sectionLabel: {
        fontSize: 16,
        fontWeight: '700',
        color: THEME.colors.text.secondary,
        marginBottom: 16,
        marginTop: 8,
    },
    // Photos
    uploadBox: {
        height: 120,
        borderWidth: 2,
        borderColor: THEME.colors.border,
        borderStyle: 'dashed',
        borderRadius: 16,
        justifyContent: 'center',
        alignItems: 'center',
        marginBottom: 24,
        backgroundColor: '#FAFAFA',
    },
    uploadText: {
        marginTop: 8,
        color: THEME.colors.text.secondary,
        fontWeight: '600',
    },
    photoGrid: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 12,
    },
    photoPlaceholder: {
        width: 80,
        height: 80,
        backgroundColor: THEME.colors.surface,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    photoSelected: {
        borderColor: THEME.colors.primary,
        borderWidth: 2,
    },
    fakeImage: {
        width: '100%',
        height: '100%',
        backgroundColor: THEME.colors.text.secondary,
        borderRadius: 10,
        justifyContent: 'center',
        alignItems: 'center',
    },
    // Footer
    footer: {
        padding: 16,
        backgroundColor: THEME.colors.surface,
        borderTopWidth: 1,
        borderColor: THEME.colors.border,
    },
    nextButton: {
        backgroundColor: THEME.colors.primary,
        paddingVertical: 16,
        borderRadius: 12,
        flexDirection: 'row',
        justifyContent: 'center',
        alignItems: 'center',
        gap: 8,
    },
    nextButtonText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: '700',
    },
    // Review
    reviewCard: {
        backgroundColor: THEME.colors.surface,
        borderRadius: 16,
        padding: 20,
        marginBottom: 24,
        ...THEME.shadows.small,
    },
    reviewLabel: {
        fontSize: 12,
        color: THEME.colors.text.secondary,
        textTransform: 'uppercase',
        letterSpacing: 1,
        marginBottom: 4,
    },
    reviewValue: {
        fontSize: 16,
        color: THEME.colors.text.primary,
        fontWeight: '500',
    },
    reviewBody: {
        fontSize: 15,
        color: THEME.colors.text.secondary,
        lineHeight: 22,
    },
    divider: {
        height: 1,
        backgroundColor: THEME.colors.border,
        marginVertical: 16,
    },
    noticeBox: {
        flexDirection: 'row',
        backgroundColor: '#FFF8E1',
        padding: 16,
        borderRadius: 12,
        gap: 12,
        alignItems: 'flex-start',
    },
    noticeText: {
        flex: 1,
        fontSize: 14,
        color: '#665C20',
        lineHeight: 20,
    },
    chipRow: {
        flexDirection: 'row',
        gap: 8,
        paddingVertical: 2,
    },
    chip: {
        paddingHorizontal: 16,
        paddingVertical: 10,
        borderRadius: 20,
        backgroundColor: '#F5F5F5',
        borderWidth: 1,
        borderColor: '#E0E0E0',
    },
    chipSelected: {
        backgroundColor: THEME.colors.primary,
        borderColor: THEME.colors.primary,
    },
    chipText: {
        fontSize: 14,
        color: THEME.colors.text.secondary,
        fontWeight: '500',
    },
    chipTextSelected: {
        color: '#fff',
        fontWeight: 'bold',
    },
});
