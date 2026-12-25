import { createTheme } from "@mui/material/styles";

export function createM3Theme(mode: "light" | "dark") {
  const isDark = mode === "dark";

  return createTheme({
    palette: {
      mode,
      primary: {
        main: isDark ? "#A8C7FA" : "#0B57D0",
        light: isDark ? "#D3E3FD" : "#1A73E8",
        dark: isDark ? "#7CACF8" : "#0842A0",
        contrastText: isDark ? "#062E6F" : "#FFFFFF",
      },
      secondary: {
        main: isDark ? "#C2E7FF" : "#00639B",
        contrastText: isDark ? "#003355" : "#FFFFFF",
      },
      error: {
        main: isDark ? "#F2B8B5" : "#B3261E",
        contrastText: isDark ? "#601410" : "#FFFFFF",
      },
      warning: {
        main: isDark ? "#FCD34D" : "#B45309",
      },
      success: {
        main: isDark ? "#6DD58C" : "#146C2E",
      },
      background: {
        default: isDark ? "#131314" : "#F0F4F9",
        paper: isDark ? "#1E1F20" : "#FFFFFF",
      },
      text: {
        primary: isDark ? "#E3E3E3" : "#1F1F1F",
        secondary: isDark ? "#C4C7C5" : "#444746",
      },
      divider: isDark ? "#3C4043" : "#D3DCE6",
    },
    shape: {
      borderRadius: 16,
    },
    typography: {
      fontFamily:
        '"Plus Jakarta Sans", "Roboto", -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
      fontSize: 14,
      h1: { fontSize: "1.75rem", fontWeight: 600, letterSpacing: "-0.02em", lineHeight: 1.25 },
      h2: { fontSize: "1.25rem", fontWeight: 600, letterSpacing: "-0.01em", lineHeight: 1.3 },
      h3: { fontSize: "1.05rem", fontWeight: 600, lineHeight: 1.35 },
      body1: { fontSize: "0.9375rem", lineHeight: 1.55 },
      body2: { fontSize: "0.875rem", lineHeight: 1.5 },
      button: {
        textTransform: "none",
        fontWeight: 500,
        fontSize: "0.875rem",
        letterSpacing: "0.005em",
      },
    },
    components: {
      MuiButton: {
        defaultProps: {
          disableElevation: true,
        },
        styleOverrides: {
          root: {
            borderRadius: 9999,
            paddingInline: 20,
            minHeight: 40,
            fontWeight: 500,
          },
          sizeSmall: {
            minHeight: 34,
            paddingInline: 14,
            fontSize: "0.8125rem",
          },
          sizeLarge: {
            minHeight: 46,
            paddingInline: 24,
            fontSize: "0.9375rem",
          },
          outlined: {
            borderColor: isDark ? "#5F6368" : "#747775",
          },
        },
      },
      MuiPaper: {
        defaultProps: {
          elevation: 0,
        },
        styleOverrides: {
          root: {
            backgroundImage: "none",
          },
        },
      },
      MuiDialog: {
        styleOverrides: {
          paper: {
            borderRadius: 28,
            backgroundColor: isDark ? "#282A2C" : "#FFFFFF",
            border: `1px solid ${isDark ? "#3C4043" : "#D3DCE6"}`,
            boxShadow: isDark
              ? "0 24px 60px rgba(0, 0, 0, 0.65)"
              : "0 20px 50px rgba(15, 23, 42, 0.16)",
          },
        },
      },
      MuiDrawer: {
        styleOverrides: {
          paper: {
            backgroundColor: isDark ? "#1E1F20" : "#FFFFFF",
            backgroundImage: "none",
          },
        },
      },
      MuiOutlinedInput: {
        styleOverrides: {
          root: {
            borderRadius: 12,
            backgroundColor: isDark ? "#131314" : "#FFFFFF",
            fontSize: "0.875rem",
            "& fieldset": {
              borderColor: isDark ? "#444746" : "#C4C7C5",
            },
            "&:hover fieldset": {
              borderColor: isDark ? "#8E918F" : "#444746",
            },
          },
          input: {
            padding: "10px 14px",
          },
        },
      },
      MuiChip: {
        styleOverrides: {
          root: {
            borderRadius: 8,
            fontWeight: 500,
            fontSize: "0.8125rem",
            height: 28,
          },
        },
      },
      MuiTabs: {
        styleOverrides: {
          indicator: {
            height: 3,
            borderRadius: "3px 3px 0 0",
          },
        },
      },
      MuiTab: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontWeight: 500,
            fontSize: "0.875rem",
            minHeight: 46,
            paddingInline: 18,
          },
        },
      },
      MuiSwitch: {
        styleOverrides: {
          root: {
            width: 52,
            height: 32,
            padding: 0,
          },
          switchBase: {
            padding: 4,
            "&.Mui-checked": {
              transform: "translateX(20px)",
              color: isDark ? "#062E6F" : "#FFFFFF",
              "& + .MuiSwitch-track": {
                backgroundColor: isDark ? "#A8C7FA" : "#0B57D0",
                opacity: 1,
                border: "none",
              },
            },
          },
          thumb: {
            width: 24,
            height: 24,
            boxShadow: "0 1px 2px rgba(0,0,0,0.2)",
          },
          track: {
            borderRadius: 16,
            backgroundColor: isDark ? "#3C4043" : "#E1E3E1",
            border: `2px solid ${isDark ? "#8E918F" : "#747775"}`,
            opacity: 1,
          },
        },
      },
      MuiToggleButtonGroup: {
        styleOverrides: {
          root: {
            borderRadius: 9999,
            overflow: "hidden",
            border: `1px solid ${isDark ? "#3C4043" : "#D3DCE6"}`,
            backgroundColor: isDark ? "#1E1F20" : "#FFFFFF",
          },
        },
      },
      MuiToggleButton: {
        styleOverrides: {
          root: {
            textTransform: "none",
            fontSize: "0.8125rem",
            fontWeight: 500,
            border: "none",
            padding: "6px 14px",
            gap: 6,
            "&.Mui-selected": {
              backgroundColor: isDark ? "#0842A0" : "#C2E7FF",
              color: isDark ? "#D3E3FD" : "#001D35",
              "&:hover": {
                backgroundColor: isDark ? "#0B57D0" : "#B0DCFA",
              },
            },
          },
        },
      },
    },
  });
}
