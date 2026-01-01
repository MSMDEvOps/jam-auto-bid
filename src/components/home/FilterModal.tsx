import React, { useState } from 'react';
import { Modal, View, Text, StyleSheet, TouchableOpacity, ScrollView, TextInput } from 'react-native';
import { X } from 'lucide-react-native';
import { THEME } from '../../constants/theme';
import AnimatedButton from '../common/AnimatedButton';

interface FilterModalProps {
    visible: boolean;
    onClose: () => void;
    onApply: (filters: any) => void;
}

export default function FilterModal({ visible, onClose, onApply }: FilterModalProps) {
    const [make, setMake] = useState('');
    const [model, setModel] = useState('');
    const [minYear, setMinYear] = useState('');
    const [maxPrice, setMaxPrice] = useState('');

    const handleApply = () => {
        onApply({ make, model, minYear, maxPrice });
        onClose();
    };

    return (
        <Modal
            animationType="slide"
            transparent={true}
            visible={visible}
            onRequestClose={onClose}
        >
            <View style={styles.overlay}>
                <View style={styles.modalContainer}>
                    <View style={styles.header}>
                        <Text style={styles.title}>Filter Vehicles</Text>
                        <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
                            <X size={24} color={THEME.colors.text.primary} />
                        </TouchableOpacity>
                    </View>

                    <ScrollView style={styles.body}>
                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Make</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Toyota"
                                value={make}
                                onChangeText={setMake}
                            />
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Model</Text>
                            <TextInput
                                style={styles.input}
                                placeholder="e.g. Corolla"
                                value={model}
                                onChangeText={setModel}
                            />
                        </View>

                        <View style={styles.row}>
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.label}>Min Year</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="2015"
                                    keyboardType="numeric"
                                    value={minYear}
                                    onChangeText={setMinYear}
                                />
                            </View>
                            <View style={{ width: 16 }} />
                            <View style={[styles.inputGroup, { flex: 1 }]}>
                                <Text style={styles.label}>Max Budget ($)</Text>
                                <TextInput
                                    style={styles.input}
                                    placeholder="1500000"
                                    keyboardType="numeric"
                                    value={maxPrice}
                                    onChangeText={setMaxPrice}
                                />
                            </View>
                        </View>

                        <View style={styles.inputGroup}>
                            <Text style={styles.label}>Condition</Text>
                            <View style={styles.chipContainer}>
                                {['New', 'Used', 'Damaged'].map((c) => (
                                    <TouchableOpacity key={c} style={styles.chip}>
                                        <Text style={styles.chipText}>{c}</Text>
                                    </TouchableOpacity>
                                ))}
                            </View>
                        </View>
                    </ScrollView>

                    <View style={styles.footer}>
                        <AnimatedButton
                            title="Reset"
                            onPress={() => { }}
                            variant="outline"
                            style={{ flex: 1 }}
                        />
                        <View style={{ width: 12 }} />
                        <AnimatedButton
                            title="Apply Filters"
                            onPress={handleApply}
                            style={{ flex: 2 }}
                        />
                    </View>
                </View>
            </View>
        </Modal>
    );
}

const styles = StyleSheet.create({
    overlay: {
        flex: 1,
        backgroundColor: 'rgba(0,0,0,0.5)',
        justifyContent: 'flex-end',
    },
    modalContainer: {
        backgroundColor: THEME.colors.background,
        borderTopLeftRadius: THEME.borderRadius.xl,
        borderTopRightRadius: THEME.borderRadius.xl,
        height: '80%',
        padding: THEME.spacing.l,
    },
    header: {
        flexDirection: 'row',
        justifyContent: 'space-between',
        alignItems: 'center',
        marginBottom: THEME.spacing.l,
    },
    title: {
        ...THEME.typography.h2,
        color: THEME.colors.text.primary,
    },
    closeBtn: {
        padding: 4,
    },
    body: {
        flex: 1,
    },
    inputGroup: {
        marginBottom: THEME.spacing.m,
    },
    label: {
        ...THEME.typography.caption,
        color: THEME.colors.text.primary,
        marginBottom: 8,
        fontWeight: '600',
    },
    input: {
        backgroundColor: THEME.colors.surface,
        borderRadius: THEME.borderRadius.m,
        padding: THEME.spacing.m,
        borderWidth: 1,
        borderColor: THEME.colors.border,
        fontSize: 16,
    },
    row: {
        flexDirection: 'row',
    },
    chipContainer: {
        flexDirection: 'row',
        gap: 8,
    },
    chip: {
        paddingHorizontal: 16,
        paddingVertical: 8,
        borderRadius: 20,
        backgroundColor: THEME.colors.surface,
        borderWidth: 1,
        borderColor: THEME.colors.border,
    },
    chipText: {
        fontSize: 14,
        color: THEME.colors.text.primary,
    },
    footer: {
        flexDirection: 'row',
        paddingTop: THEME.spacing.m,
        borderTopWidth: 1,
        borderTopColor: THEME.colors.border,
    },
});
