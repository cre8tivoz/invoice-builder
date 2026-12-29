import { createTheme, type ThemeOptions } from '@mui/material/styles';

declare module '@mui/material/styles' {
  interface Palette {
    customBorder?: string;
  }
  interface PaletteOptions {
    customBorder?: string;
  }
}

/**
 * WDL rework — Invio-inspired token set (navy / lavender / lime).
 * All text roles verified >= 4.5:1 WCAG AA against their surface:
 *  - dark:  bone #f0eee9 on #12133a/#17184b (14.3-15.4:1), secondary #a8b2c1 (7.7:1),
 *           primary #d6b4fc (9.3:1), secondary #d8e63c (12.1:1), filled accents use
 *           navy #17184b text (9.3-12.1:1)
 *  - light: primary text #202269 on #f7f8fc/#fff (13.2-14.1:1), secondary #56568f (>=5.6:1),
 *           primary #8355c4 (>=4.6:1 on every light surface), status shades chosen so both
 *           text-on-white and white-on-fill clear 4.5:1
 */

const FONT_FAMILY = [
  '"Space Grotesk Variable"',
  '"Space Grotesk"',
  'system-ui',
  '-apple-system',
  '"Segoe UI"',
  'Roboto',
  'sans-serif'
].join(',');

const focusRing = {
  // Keyboard focus stays visible on every surface, including filled buttons
  // (currentColor resolves to the button's own contrast text).
  '&.Mui-focusVisible': {
    outline: '2px solid currentColor',
    outlineOffset: 2
  }
};

const touchTargetComponents: NonNullable<ThemeOptions['components']> = {
  MuiButtonBase: {
    styleOverrides: {
      root: focusRing
    }
  },
  MuiButton: {
    styleOverrides: {
      root: {
        ...focusRing,
        minHeight: 44,
        borderRadius: 8,
        // The disabled state stays legible and tells you it's deliberate:
        // 45% opacity + not-allowed cursor, fading in over 150ms so a
        // validity flicker reads as feedback instead of a glitch.
        transition: 'opacity 150ms ease, background-color 150ms ease',
        '&.Mui-disabled': {
          opacity: 0.45,
          cursor: 'not-allowed',
          // Tooltips (the "why is this disabled" reason) need pointer
          // events; a natively disabled button still swallows clicks.
          pointerEvents: 'auto'
        }
      }
    }
  },
  MuiIconButton: {
    styleOverrides: {
      root: {
        ...focusRing,
        padding: 10, // 24px default icon + 2x10 = 44px touch target
        '&.MuiIconButton-sizeSmall': {
          padding: 12 // 20px small icon + 2x12 = 44px touch target
        }
      }
    }
  },
  MuiAutocomplete: {
    styleOverrides: {
      popupIndicator: {
        padding: 10 // 24px arrow + 2x10 = 44px touch target
      }
    }
  },
  MuiPaper: {
    styleOverrides: {
      root: {
        backgroundImage: 'none'
      }
    }
  },
  MuiTableCell: {
    styleOverrides: {
      root: {
        fontVariantNumeric: 'tabular-nums'
      }
    }
  }
};

const baseSettings: ThemeOptions = {
  typography: {
    fontFamily: FONT_FAMILY,
    h1: { fontWeight: 700, fontSize: '1.75rem', letterSpacing: '-0.02em' },
    h2: { fontWeight: 600, fontSize: '1.5rem', letterSpacing: '-0.01em' },
    h3: { fontWeight: 600, fontSize: '1.25rem' },
    h4: { fontWeight: 600, fontSize: '1.125rem' },
    h5: { fontWeight: 600, fontSize: '1rem' },
    h6: { fontWeight: 600, fontSize: '0.875rem' },
    button: { textTransform: 'none', fontWeight: 600 },
    body2: { fontSize: '0.875rem', lineHeight: 1.5 }
  },
  shape: { borderRadius: 8 }
};

const skipLinkStyles = {
  position: 'fixed' as const,
  top: 8,
  left: 8,
  zIndex: 2000,
  padding: '12px 16px',
  borderRadius: 8,
  fontWeight: 600,
  textDecoration: 'none',
  clipPath: 'inset(100%)',
  overflow: 'hidden',
  whiteSpace: 'nowrap' as const
};

const skipLinkFocusStyles = {
  clipPath: 'inset(0%)'
};

const reducedMotion = {
  // Fewer and gentler, not zero (WCAG 2.3.3): movement is dropped,
  // state feedback (colour, opacity) keeps a short fade so the app
  // doesn't read as frozen for reduced-motion users.
  '*, *::before, *::after': {
    animationDuration: '0.01ms !important',
    animationIterationCount: '1 !important',
    scrollBehavior: 'auto !important',
    transitionProperty: 'background-color, color, border-color, opacity !important',
    transitionDuration: '150ms !important'
  }
};

export const lightTheme = createTheme({
  ...baseSettings,
  palette: {
    mode: 'light',
    primary: { main: '#8355c4', contrastText: '#ffffff' },
    // Headings and chips share this token; lime cannot carry 4.5:1 text on white,
    // so light mode follows Invio's light theme (navy type, bone on navy fills).
    // Lime stays the dark-mode accent where it clears 12:1.
    secondary: { main: '#202269', contrastText: '#f0eee9' },
    background: { default: '#f7f8fc', paper: '#ffffff' },
    text: { primary: '#202269', secondary: '#56568f' },
    divider: '#c8cddd',
    error: { main: '#b94b5c' },
    success: { main: '#217a54' },
    warning: { main: '#8a6d1a' },
    info: { main: '#3a6a96' },
    customBorder: '#c8cddd'
  },
  components: {
    ...touchTargetComponents,
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          '&::-webkit-scrollbar': { width: '10px', height: '10px' },
          '&::-webkit-scrollbar-track': { background: '#eef1f9' },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#a8b2c1',
            borderRadius: '5px',
            border: '2px solid #eef1f9'
          },
          scrollbarColor: '#a8b2c1 #eef1f9',
          scrollbarWidth: 'thin'
        },
        '*': {
          '&::-webkit-scrollbar-track': { background: '#eef1f9' },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#a8b2c1',
            borderRadius: '5px',
            border: '2px solid #eef1f9'
          },
          scrollbarColor: '#a8b2c1 #eef1f9'
        },
        a: {
          color: '#8355c4'
        },
        'a.skip-link': {
          ...skipLinkStyles,
          backgroundColor: '#ffffff',
          color: '#202269'
        },
        'a.skip-link:focus': skipLinkFocusStyles,
        '@media (prefers-reduced-motion: reduce)': reducedMotion
      }
    }
  }
});

export const darkTheme = createTheme({
  ...baseSettings,
  palette: {
    mode: 'dark',
    primary: { main: '#d6b4fc', contrastText: '#17184b' },
    secondary: { main: '#d8e63c', contrastText: '#17184b' },
    background: { default: '#12133a', paper: '#17184b' },
    text: { primary: '#f0eee9', secondary: '#a8b2c1' },
    divider: '#2c2d6b',
    error: { main: '#e08ba0' },
    success: { main: '#6fd3a3' },
    warning: { main: '#d4b63d' },
    info: { main: '#6fa8dc' },
    customBorder: '#2c2d6b'
  },
  components: {
    ...touchTargetComponents,
    MuiCssBaseline: {
      styleOverrides: {
        body: {
          '&::-webkit-scrollbar': { width: '10px', height: '10px' },
          '&::-webkit-scrollbar-track': { background: '#12133a' },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#5857a8',
            borderRadius: '5px',
            border: '2px solid #12133a'
          },
          scrollbarColor: '#5857a8 #12133a',
          scrollbarWidth: 'thin'
        },
        '*': {
          '&::-webkit-scrollbar-track': { background: '#12133a' },
          '&::-webkit-scrollbar-thumb': {
            backgroundColor: '#5857a8',
            borderRadius: '5px',
            border: '2px solid #12133a'
          },
          scrollbarColor: '#5857a8 #12133a'
        },
        a: {
          color: '#d6b4fc'
        },
        'a.skip-link': {
          ...skipLinkStyles,
          backgroundColor: '#d6b4fc',
          color: '#17184b'
        },
        'a.skip-link:focus': skipLinkFocusStyles,
        '@media (prefers-reduced-motion: reduce)': reducedMotion
      }
    }
  }
});
