import { createTheme } from '@mui/material/styles';

const systemFont = "system-ui, -apple-system, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif";
export const monoFont = "ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace";

// Colours are drawn from the logo: a bright blue and a deep navy. The popup
// follows the browser's light or dark setting.
export const theme = createTheme({
  cssVariables: true,
  colorSchemes: {
    light: {
      palette: {
        primary: { main: '#0074c8' },
        background: { default: '#f3f6f9', paper: '#ffffff' },
      },
    },
    dark: {
      palette: {
        primary: { main: '#4db5ff' },
        background: { default: '#0b1722', paper: '#122434' },
      },
    },
  },
  shape: { borderRadius: 10 },
  typography: {
    fontFamily: systemFont,
    fontSize: 13,
    button: { textTransform: 'none', fontWeight: 600 },
  },
  components: {
    MuiCssBaseline: {
      styleOverrides: {
        // When opened as a full tab (import and export), centre the 500px
        // column and colour the rest of the page to match.
        html: { backgroundColor: 'var(--mui-palette-background-default)' },
        body: { margin: '0 auto' },
      },
    },
    MuiButton: { defaultProps: { disableElevation: true } },
    MuiTextField: { defaultProps: { size: 'small', variant: 'outlined', fullWidth: true } },
    MuiTooltip: { defaultProps: { enterDelay: 400 } },
  },
});
