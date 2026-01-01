import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, ScrollView, TouchableOpacity, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { THEME } from '../../constants/theme';

export default function AddListingScreen() {
    const navigation = useNavigation();
    const [title, setTitle] = useState('');
    const [price, setPrice] = useState('');
    const [condition, setCondition] = useState('Used');

    const handleSave = () => {
        // Mock save
        Alert.alert('Success', 'Listing created successfully');
        navigation.goBack();
    };

    return (
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.container}>
            <ScrollView contentContainerStyle={styles.content}>
                <Text style={styles.headerTitle}>Add New Listing</Text>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Vehicle Title</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="e.g. 2020 Toyota Axio"
                        value={title}
                        onChangeText={setTitle}
                    />
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Price (JMD)</Text>
                    <TextInput
                        style={styles.input}
                        placeholder="0.00"
                        keyboardType="numeric"
                        value={price}
                        onChangeText={setPrice}
                    />
                </View>

                <View style={styles.formGroup}>
                    <Text style={styles.label}>Condition</Text>
                    <View style={styles.conditionRow}>
                        {['New', 'Used', 'Damaged', 'As-Is'].map(c => (
                            <TouchableOpacity
                                key={c}
                                style={[styles.conditionChip, condition === c && styles.activeChip]}
                                onPress={() => setCondition(c)}
                            >
                                <Text style={[styles.chipText, condition === c && styles.activeChipText]}>{c}</Text>
                            </TouchableOpacity>
                        ))}
                    </View>
                </View>

                <TouchableOpacity style={styles.saveBtn} onPress={handleSave}>
                    <Text style={styles.saveBtnText}>Save Listing</Text>
                </TouchableOpacity>
            </ScrollView>
        </KeyboardAvoidingView>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#fff',
    },
    content: {
        padding: 20,
    },
    headerTitle: {
        fontSize: 24,
        fontWeight: 'bold',
        marginBottom: 30,
    },
    formGroup: {
        marginBottom: 20,
    },
    label: {
        fontSize: 16,
        fontWeight: '600',
        marginBottom: 8,
        color: '#333',
    },
    input: {
        borderWidth: 1,
        borderColor: '#ddd',
        borderRadius: 8,
        padding: 12,
        fontSize: 16,
        backgroundColor: '#f9f9f9',
    },
    conditionRow: {
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: 10,
    },
    conditionChip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: '#f0f0f0',
    },
    activeChip: {
        backgroundColor: THEME.colors.primary,
    },
    chipText: {
        color: '#333',
    },
    activeChipText: {
        color: '#fff',
        fontWeight: 'bold',
    },
    saveBtn: {
        marginTop: 20,
        backgroundColor: '#4CD964',
        padding: 16,
        borderRadius: 10,
        alignItems: 'center',
    },
    saveBtnText: {
        color: '#fff',
        fontSize: 18,
        fontWeight: 'bold',
    },
});
