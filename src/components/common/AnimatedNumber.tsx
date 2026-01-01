import React, { useEffect, useRef, useState } from 'react';
import { Text, TextStyle, Animated } from 'react-native';

interface AnimatedNumberProps {
    value: number;
    duration?: number;
    style?: TextStyle;
    prefix?: string;
    suffix?: string;
}

export const AnimatedNumber: React.FC<AnimatedNumberProps> = ({
    value,
    duration = 1000,
    style,
    prefix = '',
    suffix = ''
}) => {
    const [displayValue, setDisplayValue] = useState(0);
    const animatedValue = useRef(new Animated.Value(0)).current;

    useEffect(() => {
        animatedValue.setValue(0);

        const listener = animatedValue.addListener(({ value: v }) => {
            setDisplayValue(Math.floor(v));
        });

        Animated.timing(animatedValue, {
            toValue: value,
            duration: duration,
            useNativeDriver: true, // Not supported for listeners usually, but we are just driving a value? Actually for listeners on value change we should set to false or use specialized lib. 
            // Wait, react-native Animated 'addListener' works with useNativeDriver: false? 
            // Correct: useNativeDriver: true optimises transform/opacity, but value listeners might receive updates asynchronously or not at all on JS thread if heavy.
            // For simple counters, useNativeDriver: false ensures JS thread gets updates for setText.
            useNativeDriver: false
        }).start();

        return () => {
            animatedValue.removeAllListeners();
        };
    }, [value, duration]);

    return (
        <Text style={style}>
            {prefix}{displayValue.toLocaleString()}{suffix}
        </Text>
    );
};
