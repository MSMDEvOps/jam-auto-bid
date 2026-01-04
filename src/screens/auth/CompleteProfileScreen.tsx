import React, { useState, useEffect } from 'react';
import { View, Text, TextInput, TouchableOpacity, StyleSheet, Alert, ActivityIndicator, ScrollView, Image } from 'react-native';
import { useAuthStore } from '../../store/authStore';
import { THEME } from '../../constants/theme';
import { CircleCheck, Lock, Building2, User, Camera, Upload, CheckCircle, ArrowLeft } from 'lucide-react-native';
import * as ImagePicker from 'expo-image-picker';
import { supabase } from '../../services/supabase';
import { useNavigation, useRoute } from '@react-navigation/native';

export default function CompleteProfileScreen() {
    const { completeSignup, user, profile, refreshProfile } = useAuthStore();
    const navigation = useNavigation();
    const route = useRoute();
    const isEditing = (route.params as any)?.isEditing || false;

    // Steps: 0 = Type/Avatar, 1 = Details/Docs, 2 = Password/Finish
    const [step, setStep] = useState(0);

    // Form State
    const [accountType, setAccountType] = useState<'personal' | 'business'>('personal');
    const [avatar, setAvatar] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    // Business Fields
    const [businessName, setBusinessName] = useState('');
    const [regType, setRegType] = useState('Registered Business'); // Default
    const [regDoc, setRegDoc] = useState<string | null>(null);
    const [idDoc, setIdDoc] = useState<string | null>(null);

    // Password
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');

    const REG_TYPES = ['Registered Business', 'Limited Liability Company (LLC)', 'Sole Trader', 'Partnership'];

    useEffect(() => {
        if (isEditing && profile) {
            setAccountType(profile.account_type || 'personal');
            setAvatar(profile.avatar_url);
            if (profile.account_type === 'business') {
                setBusinessName(profile.business_name || '');
                setRegType(profile.business_reg_type || 'Registered Business');
                // We can't easily pre-fill the local file URI for docs, but we can show "Existing"
                // Ideally, we'd fetch the signed URL to show a preview, but for now we skip re-upload validation if editing.
            }
        }
    }, [isEditing, profile]);

    // --- Helpers ---
    const pickImage = async (type: 'avatar' | 'reg' | 'id') => {
        const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ImagePicker.MediaTypeOptions.Images,
            allowsEditing: true,
            aspect: type === 'avatar' ? [1, 1] : [4, 3],
            quality: 0.5,
        });

        if (!result.canceled) {
            const uri = result.assets[0].uri;
            if (type === 'avatar') setAvatar(uri);
            else if (type === 'reg') setRegDoc(uri);
            else if (type === 'id') setIdDoc(uri);
        }
    };

    const uploadFile = async (uri: string, bucket: string, folder: string) => {
        if (!uri) return null;
        const ext = uri.substring(uri.lastIndexOf('.') + 1);
        const fileName = `${folder}/${Date.now()}_${Math.random().toString(36).substring(7)}.${ext}`;

        const formData = new FormData();
        formData.append('file', {
            uri,
            name: fileName,
            type: `image/${ext}`
        } as any);

        const { error } = await supabase.storage.from(bucket).upload(fileName, formData, { contentType: `image/${ext}` });
        if (error) {
            console.error('Upload error:', error);
            throw error;
        }

        if (bucket === 'private_documents') {
            return fileName; // Return path for private access
        } else {
            const { data } = supabase.storage.from(bucket).getPublicUrl(fileName);
            return data.publicUrl;
        }
    };

    const handleNext = () => {
        if (step === 0) {
            setStep(1);
        } else if (step === 1) {
            if (accountType === 'business') {
                // If editing and we already have docs (implied by existing profile), we don't strictly require new upload unless changing
                // But simplifying: Require uploads if switching to business newly.
                // If isEditing && personal -> business, require docs.
                const hasExistingDocs = isEditing && profile?.account_type === 'business';
                if (!hasExistingDocs && (!businessName || !regDoc || !idDoc)) {
                    Alert.alert('Missing Info', 'Please fill in Business Name and upload all required documents.');
                    return;
                }
            }
            // If Editing, we can save right here instead of going to Password step
            if (isEditing) {
                handleComplete();
            } else {
                setStep(2);
            }
        }
    };

    const handleComplete = async () => {
        if (!isEditing) {
            if (password !== confirmPassword) {
                Alert.alert('Mismatch', 'Passwords do not match.');
                return;
            }
            if (password.length < 6) {
                Alert.alert('Weak Password', 'Password must be 6+ chars.');
                return;
            }
        }

        setLoading(true);
        try {
            // 1. Upload Avatar (Only if new one selected)
            let avatarUrl = profile?.avatar_url;
            if (avatar && avatar !== profile?.avatar_url) {
                avatarUrl = await uploadFile(avatar, 'avatars', user?.id || 'temp');
            }

            // 2. Upload Docs (If Business and new docs selected)
            let docsJson: any = profile?.documents || {};
            if (accountType === 'business') {
                if (regDoc) {
                    const regPath = await uploadFile(regDoc, 'private_documents', user?.id || 'temp');
                    docsJson.registration_path = regPath;
                }
                if (idDoc) {
                    const idPath = await uploadFile(idDoc, 'private_documents', user?.id || 'temp');
                    docsJson.officer_id_path = idPath;
                }
            }

            // 3. Update Profile
            if (user) {
                const { error } = await supabase.from('profiles').update({
                    avatar_url: avatarUrl,
                    account_type: accountType,
                    business_name: accountType === 'business' ? businessName : null,
                    business_reg_type: accountType === 'business' ? regType : null,
                    documents: docsJson
                }).eq('id', user.id);

                if (error) throw error;
            }

            // 4. Set Password (Only if NOT editing)
            if (!isEditing) {
                await completeSignup(password);
                // completeSignup already refreshes profile partially, but let's be safe
                await refreshProfile();
            } else {
                await refreshProfile();
                Alert.alert('Success', 'Profile updated successfully.');
                navigation.goBack();
            }

        } catch (error: any) {
            Alert.alert('Error', error.message);
        } finally {
            setLoading(false);
        }
    };

    const renderStep0 = () => (
        <View>
            <Text style={styles.stepTitle}>Who are you?</Text>

            {/* Avatar Picker */}
            <View style={{ alignItems: 'center', marginBottom: 24 }}>
                <TouchableOpacity style={styles.avatarPlaceholder} onPress={() => pickImage('avatar')}>
                    {avatar ? (
                        <Image source={{ uri: avatar }} style={styles.avatarImage} />
                    ) : (
                        <Camera size={32} color={THEME.colors.text.secondary} />
                    )}
                    <View style={styles.greenBadge}>
                        <Upload size={12} color="#fff" />
                    </View>
                </TouchableOpacity>
                <Text style={styles.label}>Upload Profile Photo</Text>
            </View>

            {/* Account Type */}
            <View style={styles.typeRow}>
                <TouchableOpacity
                    style={[styles.typeCard, accountType === 'personal' && styles.typeSelected]}
                    onPress={() => setAccountType('personal')}
                >
                    <User size={32} color={accountType === 'personal' ? THEME.colors.primary : '#999'} />
                    <Text style={[styles.typeText, accountType === 'personal' && styles.typeTextSelected]}>Personal</Text>
                </TouchableOpacity>

                <TouchableOpacity
                    style={[styles.typeCard, accountType === 'business' && styles.typeSelected]}
                    onPress={() => setAccountType('business')}
                >
                    <Building2 size={32} color={accountType === 'business' ? THEME.colors.primary : '#999'} />
                    <Text style={[styles.typeText, accountType === 'business' && styles.typeTextSelected]}>Business</Text>
                </TouchableOpacity>
            </View>
        </View>
    );

    const renderStep1 = () => (
        <View>
            <Text style={styles.stepTitle}>Details & Verification</Text>

            {accountType === 'personal' ? (
                <View style={styles.infoBox}>
                    <Text style={styles.infoText}>
                        As a personal account, you can buy, bid, and sell standard vehicles.
                        No extra verification is needed right now!
                    </Text>
                </View>
            ) : (
                <View style={{ gap: 16 }}>
                    <View>
                        <Text style={styles.label}>Business Name</Text>
                        <TextInput
                            style={styles.input}
                            placeholder="e.g. Jam Auto Sales Ltd"
                            value={businessName}
                            onChangeText={setBusinessName}
                        />
                    </View>

                    <View>
                        <Text style={styles.label}>Registration Type</Text>
                        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexDirection: 'row', gap: 8 }}>
                            {REG_TYPES.map(t => (
                                <TouchableOpacity
                                    key={t}
                                    style={[styles.chip, regType === t && styles.chipSelected]}
                                    onPress={() => setRegType(t)}
                                >
                                    <Text style={[styles.chipText, regType === t && styles.chipTextSelected]}>{t}</Text>
                                </TouchableOpacity>
                            ))}
                        </ScrollView>
                    </View>

                    <Text style={[styles.label, { marginTop: 10 }]}>Required Documents</Text>

                    <TouchableOpacity style={styles.uploadBtn} onPress={() => pickImage('reg')}>
                        {regDoc ? <CheckCircle color="green" size={24} /> : <Upload color="#666" size={24} />}
                        <Text style={styles.uploadText}>{regDoc ? 'Registration Uploaded' : 'Upload Business Registration'}</Text>
                    </TouchableOpacity>

                    <TouchableOpacity style={styles.uploadBtn} onPress={() => pickImage('id')}>
                        {idDoc ? <CheckCircle color="green" size={24} /> : <Upload color="#666" size={24} />}
                        <Text style={styles.uploadText}>{idDoc ? 'ID Uploaded' : 'Upload Officer ID'}</Text>
                    </TouchableOpacity>
                </View>
            )}
        </View>
    );

    const renderStep2 = () => (
        <View>
            <Text style={styles.stepTitle}>Secure your Account</Text>
            <Text style={{ marginBottom: 20, color: '#666' }}>Set a password to login later.</Text>

            <TextInput
                style={styles.input}
                placeholder="New Password"
                secureTextEntry
                value={password}
                onChangeText={setPassword}
            />
            <TextInput
                style={styles.input}
                placeholder="Confirm Password"
                secureTextEntry
                value={confirmPassword}
                onChangeText={setConfirmPassword}
            />
        </View>
    );

    return (
        <View style={styles.container}>
            <View style={styles.header}>
                {isEditing && (
                    <TouchableOpacity onPress={() => navigation.goBack()} style={{ marginBottom: 16 }}>
                        <ArrowLeft size={24} color={THEME.colors.text.primary} />
                    </TouchableOpacity>
                )}
                <Text style={styles.headerTitle}>{isEditing ? 'Edit Profile' : 'Complete Profile'}</Text>
                <View style={styles.steps}>
                    {[0, 1].map(i => ( // Only 2 steps visible if editing (we use 0 and 1)
                        <View key={i} style={[styles.dot, step >= i && styles.dotActive]} />
                    ))}
                    {!isEditing && <View key={2} style={[styles.dot, step >= 2 && styles.dotActive]} />}
                </View>
            </View>

            <ScrollView contentContainerStyle={styles.content}>
                {step === 0 && renderStep0()}
                {step === 1 && renderStep1()}
                {step === 2 && renderStep2()}
            </ScrollView>

            <View style={styles.footer}>
                <TouchableOpacity style={styles.btn} onPress={step === 2 || (isEditing && step === 1) ? handleComplete : handleNext} disabled={loading}>
                    {loading ? <ActivityIndicator color="#fff" /> : (
                        <Text style={styles.btnText}>{step === 2 || (isEditing && step === 1) ? 'Finish & Save' : 'Next'}</Text>
                    )}
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: { flex: 1, backgroundColor: '#fff' },
    header: { padding: 24, paddingTop: 60, backgroundColor: '#FAFAFA' },
    headerTitle: { fontSize: 24, fontWeight: '800', marginBottom: 16 },
    steps: { flexDirection: 'row', gap: 8 },
    dot: { width: 30, height: 4, backgroundColor: '#ddd', borderRadius: 2 },
    dotActive: { backgroundColor: THEME.colors.primary },

    content: { padding: 24 },
    stepTitle: { fontSize: 20, fontWeight: '700', marginBottom: 24 },

    // Step 0
    avatarPlaceholder: {
        width: 100, height: 100, borderRadius: 50, backgroundColor: '#f0f0f0',
        justifyContent: 'center', alignItems: 'center', marginBottom: 12
    },
    avatarImage: { width: 100, height: 100, borderRadius: 50 },
    greenBadge: {
        position: 'absolute', bottom: 0, right: 0,
        backgroundColor: '#4CD964', width: 28, height: 28,
        borderRadius: 14, justifyContent: 'center', alignItems: 'center',
        borderWidth: 2, borderColor: '#fff'
    },

    typeRow: { flexDirection: 'row', gap: 16 },
    typeCard: {
        flex: 1, padding: 20, borderWidth: 1, borderColor: '#ddd',
        borderRadius: 12, alignItems: 'center', gap: 12
    },
    typeSelected: { borderColor: THEME.colors.primary, backgroundColor: '#E3F2FD' },
    typeText: { fontSize: 16, fontWeight: '600', color: '#666' },
    typeTextSelected: { color: THEME.colors.primary },

    // Step 1
    label: { fontSize: 14, fontWeight: '600', marginBottom: 8, color: '#333' },
    input: {
        borderWidth: 1, borderColor: '#ddd', borderRadius: 8,
        padding: 14, fontSize: 16, marginBottom: 16, backgroundColor: '#FAFAFA'
    },
    infoBox: { padding: 16, backgroundColor: '#E3F2FD', borderRadius: 8 },
    infoText: { color: '#0D47A1', lineHeight: 20 },

    chip: {
        paddingHorizontal: 16, paddingVertical: 8, borderRadius: 20,
        backgroundColor: '#f0f0f0', marginRight: 8, marginBottom: 4
    },
    chipSelected: { backgroundColor: THEME.colors.primary },
    chipText: { fontSize: 13, color: '#666' },
    chipTextSelected: { color: '#fff', fontWeight: 'bold' },

    uploadBtn: {
        flexDirection: 'row', alignItems: 'center', gap: 12,
        padding: 16, borderWidth: 1, borderColor: '#ddd', borderStyle: 'dashed',
        borderRadius: 8, marginBottom: 12
    },
    uploadText: { fontSize: 14, color: '#444' },

    footer: { padding: 24, paddingBottom: 40, borderTopWidth: 1, borderColor: '#eee' },
    btn: {
        backgroundColor: THEME.colors.primary, padding: 18,
        borderRadius: 12, alignItems: 'center'
    },
    btnText: { color: '#fff', fontSize: 16, fontWeight: 'bold' }
});
