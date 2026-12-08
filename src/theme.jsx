import React from "react"
import { ThemeProvider } from "styled-components"

const base = {
    text: "black",
    theme: "#8dc100",
    link: "#8cc4ff",
    hover: "#8dc100",
    focus: "#8cc4ff",
    focusRing: "rgba(140, 196, 255, 0.30)",
    searching: "darkgrey",
    failed: "darkred",
    primaryButton: "#dd9933",
    primaryButtonHover: "#e8ac4f",
    primaryButtonInk: "#1c1824",
    amberTint: "rgba(221, 153, 51, 0.18)",
    amberHoverTint: "rgba(221, 153, 51, 0.28)",
    amberSoftText: "#f1c27d",
    controlBorder: "#7d7090",
    controlBorderHover: "#a296b5",
    surfaceHover: "rgba(255, 255, 255, 0.14)",
    surfaceTint: "rgba(255, 255, 255, 0.06)",
    secondaryButton: "none",
    normalButton: "#dd9933",
    disabledButton: "lightgrey",

    success: 'green',
    error:'red',
    warning:'#eb6100',
    info:'#005ea5',
    incomplete:'#bebebe',

    successText: 'white',
    errorText:'white',
    warningText:'black',
    infoText:'white',
    incompleteText:'black',

    primaryButtonText: "white",
    secondaryButtonText: "white",
    normalButtonText: "white",
    disabledButtonText: "white"


}

const background = {
    primary : "#0048BA",
    normal: "white",
    odd: "#CCCCCC",
    hover: "#8dc100",
    header: "#2c3e50",
    selected: "#dd9933"

}

const text = {
    primary : "#FFFFFF",
    normal: base.text
}

const typographyTokens = {
    label: 'clamp(13px, 1.3vh, 22px)',
    body: 'clamp(15px, 1.6vh, 26px)',
    title: 'clamp(20px, 2.4vh, 40px)',
    keyFigure: 'clamp(26px, 3.4vh, 60px)',
}

const radiusTokens = {
    control: '8px',
    panel: '12px',
    dialog: '16px',
    pill: '999px',
}

const cardTokens = {
    background: '#1c1824',
    border: '#3a3248',
    hoverBorder: base.primaryButton,
    highlightBorder: base.primaryButton,
    highlightAccent: base.primaryButton,
    highlightGlow: 'rgba(221, 153, 51, 0.16)',
    focusOutline: base.focus,
    text: '#f7f5fa',
    subtleText: '#bfb6ce',
    mutedText: '#a99db9',
    previewBackground: '#252330',
    actionBorder: base.controlBorder,
    skeletonBackground: '#393244',
    logoSurface: '#f7f5fa',
    dropOverlayBackground: 'rgba(0, 0, 0, 0.6)',
    dropOverlayBorder: base.primaryButton,
    textShadow: 'rgba(0, 0, 0, 0.65)',
}

const shellTokens = {
    surface: 'rgba(20, 16, 30, 0.92)',
    barSurface: 'rgba(20, 16, 30, 0.94)',
    surfaceSolid: '#171321',
    border: '#3a3248',
    utilityBorder: '#4a4058',
    text: '#f7f5fa',
    mutedText: '#bfb6ce',
    activeBackground: base.amberTint,
    activeHoverBackground: base.amberHoverTint,
    activeText: '#f7f5fa',
    activeIndicator: base.primaryButton,
    hoverBackground: 'rgba(255, 255, 255, 0.11)',
    hoverText: '#ffffff',
    menuBarHeight: 'clamp(52px, 5.8vh, 70px)',
    navRailWidth: 'clamp(76px, 8.2vh, 106px)',
    navRailCompactWidth: 'clamp(74px, 7.8vh, 96px)',
    navIconSize: 'clamp(24px, 2.7vh, 34px)',
    navLabelSize: 'clamp(12px, 1.12vh, 14px)',
    bottomBarHeight: '64px',
}

const detailTokens = {
    surface: 'rgba(28, 24, 36, 0.95)',
    panelBackground: 'rgba(28, 24, 36, 0.95)',
    stageBackground: '#252330',
    insetBorder: 'rgba(20, 16, 30, 0.9)',
    border: '#3a3248',
    divider: '#3a3248',
    text: '#f7f5fa',
    subtleText: '#bfb6ce',
    mutedText: '#a99db9',
}

const inputTokens = {
    background: '#16131d',
    optionBackground: '#1c1824',
    border: base.controlBorder,
    hoverBorder: base.controlBorderHover,
    focusBorder: base.focus,
    focusRing: base.focusRing,
    text: '#f7f5fa',
    placeholder: '#a99db9',
    disabledBackground: 'rgba(255, 255, 255, 0.05)',
}

const overlayTokens = {
    scrim: 'rgba(8, 6, 14, 0.68)',
    surface: 'rgba(28, 24, 36, 0.96)',
    shadow: '0 20px 56px rgba(0, 0, 0, 0.65)',
}

const statusTokens = {
    danger: '#e5534b',
    dangerText: '#f7a19c',
    dangerHoverBackground: 'rgba(229, 83, 75, 0.22)',
    dangerTileBackground: 'rgba(70, 24, 30, 0.95)',
    connected: '#8dc100',
    connectedText: '#c6ec5c',
    connectedSurface: '#2e7d32',
    connectedTileBackground: 'linear-gradient(180deg, rgba(141, 193, 0, 0.30), rgba(40, 35, 50, 0.95) 70%)',
    searching: '#dd9933',
    searchingText: '#f1c27d',
    offline: '#e5534b',
    idle: '#7d7090',
    idleTileBackground: 'rgba(40, 35, 50, 0.95)',
    idleTileHoverBackground: 'rgba(54, 47, 68, 0.96)',
    neutralPill: '#2c2638',
    failedPill: '#b8322b',
}

const _default = {
    title: {
        background:  "white",
        text: "#8dc100"
    },
    list: {
        header: {
            background:  background.header,
            text: 'white'   
        },
        selected: {
            background:  background.selected,
            text: text.primary    
        },
        hover: {
            background:  background.hover,
            text: text.primary    
        },
        normal: {
            background:  background.normal,
            text: text.normal    
        },
        even: {
            text: text.normal    
        },
        odd: {
            text: text.normal    
        }

    },
    button : {
        hover: {
            background: base.hover,
            text: base.primaryButtonText
        },
        primary: {
            background: base.primaryButton,
            text: base.primaryButtonText
        },
        normal: {
            background: base.normalButton,
            text: base.normalButtonText
        }, 
        disabled: {
            background: base.disabledButton,
            text: base.disabledButtonText
        }, 
        secondary: {
            background: base.secondaryButton,
            text: base.secondaryButtonText
        } 
    },
    devices : {
        hover: {
            background: base.hover,
            text: base.primaryButtonText
        },
        selected: {
            background: base.normalButton,
            text: base.normalButtonText
        }, 
        searching: {
            background: base.searching,
            text: base.normalButtonText
        },
        failed: {
            background: base.searching,
            text: base.normalButtonText
        } 
    },
    dialog: {
        background: 'linear-gradient(to bottom,rgba(255,255,255,1) 0%,rgba(222,222,222,1) 100%)',
        text:'black;'
    },
    dialogContent: {
        background: 'white',
        text:'black;'
    },
    buttonbar: {
        background: 'lightgrey'
    },


    rider: {
        helmet: 'yellow',
        shirt: 'yellow'//'#FFD700'
    },
    url: {
        color: 'blue'
    },
    card: cardTokens,
    shell: shellTokens,
    detail: detailTokens,
    input: inputTokens,
    overlay: overlayTokens,
    status: statusTokens,
    typography: typographyTokens,
    radius: radiusTokens,
    colors: base
}

export const newUITheme = {
    title: {
        background:  "none",
        text: "white"
    },
    list: {
        header: {
            background:  'none',
            text: 'white'   
        },
        selected: {
            background:  background.selected,
            text: text.primary    
        },
        hover: {
            background:  background.hover,
            text: text.primary    
        },
        normal: {
            background:  'none',
            text: 'white'
        },
        even: {
            background:  'none',
            text: 'white'
        },
        odd: {
            background:  'none',
            text: 'white'
        },
        button: {
            background: 'none'
        }

    },
    button : {
        hover: {
            background: base.hover,
            text: base.primaryButtonText
        },
        primary: {
            background: base.primaryButton,
            text: base.primaryButtonText
        },
        normal: {
            background: base.normalButton,
            text: base.normalButtonText
        }, 
        disabled: {
            background: base.disabledButton,
            text: base.disabledButtonText
        }, 
        secondary: {
            background: base.secondaryButton,
            text: base.secondaryButtonText
        } 
    },
    devices : {
        hover: {
            background: base.hover,
            text: base.primaryButtonText
        },
        selected: {
            background: base.normalButton,
            text: base.normalButtonText
        }, 
        searching: {
            background: base.searching,
            text: base.normalButtonText
        },
        failed: {
            background: base.searching,
            text: base.normalButtonText
        } 
    },
    dialog: {
        background1: 'rgb(33,33,33,0.975)',
        background: 'linear-gradient(rgb(56,1,31,0.975),rgb(26,4,86,0.975))',
        background2: 'linear-gradient(#38011f,#180457)',
        
        

        text:'white',
        border:'#C0C0C0 1px solid',
        borderRadius: '1vh 1vw'
        
    },
    pageLists: {
        background: 'linear-gradient(rgb(56,1,31,0.3),rgb(26,4,86,0.3))',
    },
    card: {
        ...cardTokens,
        background: 'linear-gradient(rgb(56,1,31,0.3),rgb(26,4,86,0.3))',
    },
    dialogContent: {
        background: 'none',
        text:'white;'
    },

    buttonbar: {
        background: 'none'
    },
    navbar: {
        selected: {
            background: 'white',
            text: 'black',
        },
        normal: {
            background: 'none',
            text: 'white',
        }
    },

    rider: {
        helmet: '#E78200',
        shirt: 'white'//'#FFD700'
    },
    url: {
        color: base.link
    },
    shell: shellTokens,
    detail: detailTokens,
    input: inputTokens,
    overlay: overlayTokens,
    status: statusTokens,
    typography: typographyTokens,
    radius: radiusTokens,
    colors: base,
}



class Theme {

    constructor( ) {
        this.selected = "default";
        this.themes = {}; 

        this.add ("default",_default);
    }

    add( name, theme) {


        theme.menu = {
            background: theme.dialog.background,
            text: theme.dialog.text,
            border: theme.dialog.border,
            
            selected: theme.dialog.selected ?? {
                background:  background.selected,
                text: text.primary    
            },
            hover: theme.dialog.hover ?? {
                background:  background.hover,
                text: text.primary    
            },
        
        
        }
        this.themes[name]= theme;
        
    }

    select( name) {
        this.selected = name
    }

    get( name ) {

        return ( (name===undefined || this.themes[name]===undefined) ? this.themes[this.selected] : this.themes[name])
    }
 
}

const AppTheme = new Theme()

export const getTheme = (props) => (props?.theme && Object.keys(props.theme).length > 0 ? props.theme : AppTheme.get())

export const AppThemeProvider = (props)=> <ThemeProvider theme={AppTheme.get()} {...props}/>

export default AppTheme
