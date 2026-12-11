import { newUITheme } from '../theme'

/**
 * Theme of the redesigned UI (feature toggle NEW_UI), see docs/design/design-language.md.
 *
 * It starts as a copy of the current theme, so shared components find every key they use.
 * The values of the design language are in `palette`, `surface`, `fontSize` and `radius`.
 */
export const redesignTheme = {
    ...newUITheme,

    palette: {
        amber: '#dd9933',        // needs you: primary button, current page, waiting
        green: '#8dc100',        // working: connected, switch on
        red: '#e5534b',          // failed, or Delete
        grey: '#7d7090',         // idle, optional, off, control edges
        focus: '#8cc4ff',        // keyboard focus and links only
        text: '#f7f5fa',
        subtleText: '#bfb6ce',
        onPrimary: '#1c1824',    // text on an amber button
    },

    surface: {
        frame: 'rgba(20, 16, 30, 0.92)',    // rail, title bar, action bar
        panel: 'rgba(28, 24, 36, 0.95)',    // panels and cards
        panelBorder: '#3a3248',
        input: '#16131d',
    },

    fontSize: {
        label: 'clamp(13px, 1.3vh, 22px)',
        body: 'clamp(15px, 1.6vh, 26px)',
        title: 'clamp(20px, 2.4vh, 40px)',
        keyFigure: 'clamp(26px, 3.4vh, 60px)',
    },

    radius: {
        control: '8px',
        card: '12px',
        dialog: '16px',
    },
}
