export const COLORS = {
    primary: '#009B3A',    // Jamaican Green (Brand Primary)
    secondary: '#FFD700',  // Jamaican Gold (Brand Accent / Premium)
    tertiary: '#000000',   // Black (Strong Contrast)
    background: '#F8F9FA', // Light Gray Background
    surface: '#FFFFFF',    // White Surface
    text: {
        primary: '#1A1A1A',
        secondary: '#666666',
        light: '#FFFFFF',
        accent: '#009B3A', // Matches Primary
    },
    status: {
        error: '#D32F2F',  // Standard Red
        success: '#009B3A', // Brand Green
        warning: '#FFD700', // Brand Gold
        info: '#0066CC',    // Retain Blue for info/links if needed
    },
    border: '#E5E5EA',
};

export const SPACING = {
    xs: 4,
    s: 8,
    m: 16,
    l: 24,
    xl: 32,
    xxl: 40,
};

export const TYPOGRAPHY = {
    h1: { fontSize: 32, fontWeight: '700' as '700', letterSpacing: -0.5 },
    h2: { fontSize: 24, fontWeight: '700' as '700', letterSpacing: -0.3 },
    h3: { fontSize: 20, fontWeight: '600' as '600' },
    body: { fontSize: 16, lineHeight: 24 },
    caption: { fontSize: 13, color: COLORS.text.secondary },
    button: { fontSize: 16, fontWeight: '600' as '600' },
};

export const SHADOWS = {
    small: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.05,
        shadowRadius: 3,
        elevation: 2,
    },
    medium: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.1,
        shadowRadius: 8,
        elevation: 4,
    },
    large: {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.15,
        shadowRadius: 16,
        elevation: 8,
    },
};

export const DARK_COLORS = {
    primary: '#00B33A',    // Slightly brighter green for dark mode
    secondary: '#FFD700',
    tertiary: '#FFFFFF',   // White text
    background: '#121212', // Dark background
    surface: '#1E1E1E',    // Dark surface
    text: {
        primary: '#E0E0E0',
        secondary: '#A0A0A0',
        light: '#121212',
        accent: '#00B33A',
    },
    status: {
        error: '#EF5350',
        success: '#66BB6A',
        warning: '#FFEE58',
        info: '#42A5F5',
    },
    border: '#333333',
};

export const THEME = {
    colors: COLORS,
    spacing: SPACING,
    typography: TYPOGRAPHY,
    shadows: SHADOWS,
    borderRadius: {
        s: 8,
        m: 12,
        l: 16,
        xl: 24,
        round: 9999,
    }
};
