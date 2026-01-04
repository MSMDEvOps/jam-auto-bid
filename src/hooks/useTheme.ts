import { useThemeStore } from '../store/themeStore';
import { COLORS, DARK_COLORS, THEME as BASE_THEME } from '../constants/theme';

export function useTheme() {
    const isDarkMode = useThemeStore((state) => state.isDarkMode);

    const activeColors = isDarkMode ? DARK_COLORS : COLORS;

    return {
        ...BASE_THEME,
        colors: activeColors,
        isDarkMode,
    };
}
