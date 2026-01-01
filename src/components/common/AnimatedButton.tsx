import React from 'react';
import { Text, ActivityIndicator, TouchableOpacity, ViewStyle, TextStyle } from 'react-native';
import { THEME } from '../../constants/theme';
import { useHaptics } from '../../hooks/useHaptics';

interface AnimatedButtonProps {
    title: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'outline' | 'danger';
    size?: 'small' | 'medium' | 'large';
    style?: ViewStyle;
    textStyle?: TextStyle;
    disabled?: boolean;
    loading?: boolean;
    icon?: React.ReactNode;
}

export default function AnimatedButton({
    title,
    onPress,
    variant = 'primary',
    size = 'medium',
    style,
    textStyle,
    disabled = false,
    loading = false,
    icon
}: AnimatedButtonProps) {
    const haptics = useHaptics();

    const handlePress = () => {
        if (disabled || loading) return;
        haptics.medium();
        onPress();
    };

    // Style logic
    const getBackgroundColor = () => {
        if (disabled) return THEME.colors.border;
        switch (variant) {
            case 'primary': return THEME.colors.primary;
            case 'secondary': return THEME.colors.secondary;
            case 'danger': return THEME.colors.status.error;
            case 'outline': return 'transparent';
            default: return THEME.colors.primary;
        }
    };

    const getTextColor = () => {
        if (disabled) return THEME.colors.text.secondary;
        switch (variant) {
            case 'primary': return THEME.colors.text.light;
            case 'secondary': return THEME.colors.text.primary;
            case 'danger': return THEME.colors.text.light;
            case 'outline': return THEME.colors.primary;
            default: return THEME.colors.text.light;
        }
    };

    const getHeight = () => {
        switch (size) {
            case 'small': return 36;
            case 'medium': return 48;
            case 'large': return 56;
            default: return 48;
        }
    };

    const containerStyle: ViewStyle = {
        height: getHeight(),
        backgroundColor: getBackgroundColor(),
        borderRadius: THEME.borderRadius.m,
        justifyContent: 'center',
        alignItems: 'center',
        flexDirection: 'row',
        borderWidth: variant === 'outline' ? 1 : 0,
        borderColor: variant === 'outline' ? THEME.colors.primary : 'transparent',
        paddingHorizontal: THEME.spacing.m,
        ...THEME.shadows.small,
        ...style,
    };

    const labelStyle: TextStyle = {
        color: getTextColor(),
        fontSize: size === 'small' ? 14 : 16,
        fontWeight: '600',
        marginLeft: icon ? 8 : 0,
        ...textStyle,
    };

    return (
        <TouchableOpacity
            onPress={handlePress}
            activeOpacity={0.8}
            style={containerStyle}
            disabled={disabled || loading}
        >
            {loading ? (
                <ActivityIndicator color={variant === 'outline' ? THEME.colors.primary : '#fff'} />
            ) : (
                <>
                    {icon}
                    <Text style={labelStyle}>{title}</Text>
                </>
            )}
        </TouchableOpacity>
    );
}
