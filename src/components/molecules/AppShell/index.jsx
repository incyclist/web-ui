import React, { useEffect, useRef, useState } from 'react'
import styled, { css } from 'styled-components'
import { useNavigate } from 'react-router'
import { ArrowLeftIcon, KebabHorizontalIcon } from '@primer/octicons-react'
import { useAppState } from 'incyclist-services'
import { AppThemeProvider, getTheme } from '../../../theme'
import { MainPage } from '../MainPage'
import { DialogLauncher } from '../dialogs'
import { UserSettingsDialog, SettingsDialog } from '../../modules/Settings'
import { RouteIcon, WorkoutIcon, UserIcon, ExitIcon, SettingsIcon, ActivityIcon } from '../../atoms'
import { BikeIcon } from '../../atoms/Icons/BikeIcon'
import { useKey } from '../../../hooks'
import { useAppUI } from '../../../bindings/native-ui'

const NAV_ITEMS = [
    { id: 'devices', label: 'Devices', shortLabel: 'Devices', IconComponent: BikeIcon },
    { id: 'routes', label: 'Routes', shortLabel: 'Routes', IconComponent: RouteIcon },
    { id: 'workouts', label: 'Workouts', shortLabel: 'Workouts', IconComponent: WorkoutIcon },
    { id: 'activities', label: 'Activities', shortLabel: 'Activities', IconComponent: ActivityIcon },
]

const ShellRoot = styled.div`
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100%;
    overflow: hidden;
    color: ${p => getTheme(p).shell.text};
    font-family: inherit;
    box-sizing: border-box;
`

const TopBar = styled.header`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex: 0 0 auto;
    height: ${p => getTheme(p).shell.menuBarHeight};
    min-height: ${p => getTheme(p).shell.menuBarHeight};
    padding: 0 16px 0 0;
    box-sizing: border-box;
    background: ${p => getTheme(p).shell.surface};
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-bottom: 1px solid ${p => getTheme(p).shell.border};
    z-index: 15;

    @media (max-width: 650px) {
        height: auto;
        min-height: 52px;
        padding: 6px 10px;
        gap: 6px 8px;
        flex-wrap: wrap;
    }
`

const TopLeft = styled.div`
    display: flex;
    align-items: center;
    gap: 14px;
    min-width: 0;
    flex: 1 1 auto;
    height: 100%;

    @media (max-width: 650px) {
        gap: 8px;
        height: auto;
    }
`

const RailCorner = styled.div`
    display: flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 ${p => getTheme(p).shell.navRailWidth};
    width: ${p => getTheme(p).shell.navRailWidth};
    height: 100%;
    border-right: 1px solid ${p => getTheme(p).shell.border};
    box-sizing: border-box;
    user-select: none;

    @media (max-width: 1024px) {
        flex: 0 0 ${p => getTheme(p).shell.navRailCompactWidth};
        width: ${p => getTheme(p).shell.navRailCompactWidth};
    }
    @media (max-width: 650px) {
        flex: 0 0 auto;
        width: auto;
        height: auto;
        border-right: none;
        padding-right: 2px;
    }
`

const BrandHelmet = styled.img`
    display: block;
    height: clamp(34px, 4.2vh, 52px);
    width: auto;
    object-fit: contain;

    @media (max-width: 650px) {
        height: 30px;
    }
`

const BackButton = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    margin-left: 12px;
    padding: 0 12px 0 10px;
    border-radius: ${p => getTheme(p).radius.control};
    border: 1px solid ${p => getTheme(p).colors.controlBorder};
    background: ${p => getTheme(p).colors.surfaceTint};
    color: ${p => getTheme(p).shell.text};
    font-family: inherit;
    font-size: ${p => getTheme(p).typography.label};
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 150ms ease, border-color 150ms ease;

    &:hover {
        background: ${p => getTheme(p).colors.surfaceHover};
        border-color: ${p => getTheme(p).colors.controlBorderHover};
    }
    &:focus-visible {
        outline: 3px solid ${p => getTheme(p).colors.focus};
        outline-offset: 2px;
    }
    @media (max-width: 650px) {
        margin-left: 0;
        padding: 0 10px;
        span.back-label {
            display: none;
        }
    }
    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const TitleGroup = styled.div`
    display: flex;
    align-items: baseline;
    gap: 10px;
    min-width: 0;
    overflow: hidden;
    ${p => p.$padded && css`
        padding-left: 16px;
        @media (max-width: 650px) {
            padding-left: 0;
        }
    `}
`

const Heading = styled.h1`
    margin: 0;
    font-size: ${p => getTheme(p).typography.title};
    font-weight: 650;
    letter-spacing: -0.015em;
    line-height: 1.2;
    color: ${p => getTheme(p).shell.text};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`

const Subtitle = styled.span`
    font-size: ${p => getTheme(p).typography.label};
    color: ${p => getTheme(p).shell.mutedText};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;

    @media (max-width: 780px) {
        display: none;
    }
`

const TopRight = styled.div`
    display: flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;

    @media (max-width: 650px) {
        flex-wrap: wrap;
        justify-content: flex-end;
        max-width: 100%;
    }
`

const PageActions = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex-shrink: 0;

    @media (max-width: 650px) {
        gap: 6px;
    }
`

const UtilityDivider = styled.span`
    width: 1px;
    height: 22px;
    background: ${p => getTheme(p).detail.divider};
    margin: 0 2px;

    @media (max-width: 650px) {
        display: none;
    }
`

const DesktopUtilities = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 6px;

    @media (max-width: 650px) {
        display: none;
    }
`

const MobileOverflowWrap = styled.div`
    position: relative;
    display: none;

    @media (max-width: 650px) {
        display: inline-flex;
    }
`

const UtilityIconButton = styled.button`
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    padding: 0;
    border-radius: ${p => getTheme(p).radius.control};
    border: 1px solid ${p => getTheme(p).shell.utilityBorder};
    background: transparent;
    color: ${p => getTheme(p).shell.mutedText};
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;

    svg {
        width: 20px;
        height: 20px;
    }

    &:hover {
        background: ${p => getTheme(p).shell.hoverBackground};
        border-color: ${p => getTheme(p).colors.controlBorderHover};
        color: ${p => getTheme(p).shell.hoverText};
    }
    &:focus-visible {
        outline: 3px solid ${p => getTheme(p).colors.focus};
        outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const OverflowMenu = styled.div`
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    min-width: 176px;
    padding: 6px;
    border-radius: ${p => getTheme(p).radius.panel};
    border: 1px solid ${p => getTheme(p).shell.border};
    background: ${p => getTheme(p).overlay.surface};
    box-shadow: ${p => getTheme(p).overlay.shadow};
    display: flex;
    flex-direction: column;
    gap: 2px;
    z-index: 60;
`

const OverflowItem = styled.button`
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 44px;
    padding: 0 12px;
    border: none;
    border-radius: ${p => getTheme(p).radius.control};
    background: transparent;
    color: ${p => getTheme(p).shell.text};
    font-family: inherit;
    font-size: ${p => getTheme(p).typography.body};
    font-weight: 500;
    text-align: left;
    cursor: pointer;

    svg {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
    }

    &:hover {
        background: ${p => getTheme(p).shell.hoverBackground};
        color: ${p => getTheme(p).shell.hoverText};
    }
    &:focus-visible {
        outline: 2px solid ${p => getTheme(p).colors.focus};
        outline-offset: -2px;
    }
`

const BodyRow = styled.div`
    display: flex;
    flex-direction: row;
    flex: 1 1 0;
    min-height: 0;
    width: 100%;
    overflow: hidden;
`

const NavRail = styled.nav`
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: flex-start;
    gap: 8px;
    flex: 0 0 ${p => getTheme(p).shell.navRailWidth};
    width: ${p => getTheme(p).shell.navRailWidth};
    padding: 14px 6px;
    box-sizing: border-box;
    background: ${p => getTheme(p).shell.surface};
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-right: 1px solid ${p => getTheme(p).shell.border};
    z-index: 10;

    @media (max-width: 1024px) {
        flex: 0 0 ${p => getTheme(p).shell.navRailCompactWidth};
        width: ${p => getTheme(p).shell.navRailCompactWidth};
        padding: 12px 4px;
    }
    @media (max-width: 650px) {
        display: none;
    }
`

const NavButton = styled.button`
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    min-height: clamp(64px, 7.6vh, 92px);
    padding: 10px 4px;
    border: none;
    border-radius: ${p => getTheme(p).radius.control};
    background: ${p => p.$active ? getTheme(p).shell.activeBackground : 'transparent'};
    color: ${p => p.$active ? getTheme(p).shell.activeText : getTheme(p).shell.mutedText};
    font-family: inherit;
    font-size: ${p => getTheme(p).shell.navLabelSize};
    font-weight: ${p => p.$active ? 650 : 500};
    line-height: 1.2;
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease;

    span {
        max-width: 100%;
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    ${p => p.$active && css`
        &::before {
            content: '';
            position: absolute;
            left: -6px;
            top: 12px;
            bottom: 12px;
            width: 3px;
            border-radius: 0 3px 3px 0;
            background: ${getTheme(p).shell.activeIndicator};
        }
    `}

    &:hover {
        background: ${p => p.$active ? getTheme(p).shell.activeHoverBackground : getTheme(p).shell.hoverBackground};
        color: ${p => getTheme(p).shell.hoverText};
    }
    &:focus-visible {
        outline: 3px solid ${p => getTheme(p).colors.focus};
        outline-offset: -2px;
    }
    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const IconWrap = styled.span`
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: ${p => p.$compact ? '24px' : getTheme(p).shell.navIconSize};
    height: ${p => p.$compact ? '24px' : getTheme(p).shell.navIconSize};

    svg {
        width: ${p => p.$wide ? '122%' : '100%'};
        height: 100%;
        flex-shrink: 0;
    }
`

const MainContent = styled.main`
    position: relative;
    display: flex;
    flex-direction: column;
    flex: 1 1 0;
    min-width: 0;
    min-height: 0;
    height: 100%;
    overflow: hidden;
    box-sizing: border-box;
    padding: ${p => p.$padding ?? '0'};
`

const BottomBar = styled.nav`
    display: none;

    @media (max-width: 650px) {
        display: ${p => p.$hidden ? 'none' : 'grid'};
        grid-template-columns: repeat(4, minmax(0, 1fr));
        flex: 0 0 auto;
        min-height: ${p => getTheme(p).shell.bottomBarHeight};
        padding: 4px 6px calc(4px + env(safe-area-inset-bottom, 0px)) 6px;
        box-sizing: border-box;
        background: ${p => getTheme(p).shell.barSurface};
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border-top: 1px solid ${p => getTheme(p).shell.border};
        z-index: 15;
    }
`

const BottomTab = styled.button`
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 3px;
    min-height: 52px;
    border: none;
    border-radius: ${p => getTheme(p).radius.control};
    background: ${p => p.$active ? getTheme(p).shell.activeBackground : 'transparent'};
    color: ${p => p.$active ? getTheme(p).shell.activeText : getTheme(p).shell.mutedText};
    font-family: inherit;
    font-size: ${p => getTheme(p).typography.label};
    font-weight: ${p => p.$active ? 650 : 500};
    line-height: 1.15;
    cursor: pointer;

    ${p => p.$active && css`
        &::before {
            content: '';
            position: absolute;
            top: -4px;
            left: 22%;
            right: 22%;
            height: 2.5px;
            border-radius: 0 0 3px 3px;
            background: ${getTheme(p).shell.activeIndicator};
        }
    `}

    &:focus-visible {
        outline: 2px solid ${p => getTheme(p).colors.focus};
        outline-offset: -2px;
    }
`

export const AppShell = ({
    selected,
    title,
    subtitle,
    actions,
    detailMode = false,
    backLabel = 'Back',
    onBack,
    closePage,
    hotkeysDisabled = false,
    hideNav = false,
    contentPadding,
    children,
}) => {
    const dialogRef = useRef(null)
    const overflowRef = useRef(null)
    const [overflowOpen, setOverflowOpen] = useState(false)

    const navigate = useNavigate()
    const appState = useAppState()
    const ui = useAppUI()

    const onToggleFullScreen = (key) => {
        if (key?.ctrlKey || key?.altKey || key?.metaKey) return
        if (!hotkeysDisabled && !detailMode) {
            ui?.toggleFullscreen?.()
        }
    }

    const [enableHotkey, disableHotkey] = useKey('f', onToggleFullScreen)

    useEffect(() => {
        if (!overflowOpen) return
        const onDocClick = (e) => {
            if (overflowRef.current && !overflowRef.current.contains(e.target)) {
                setOverflowOpen(false)
            }
        }
        document.addEventListener('mousedown', onDocClick)
        return () => document.removeEventListener('mousedown', onDocClick)
    }, [overflowOpen])

    const openDialog = (DialogComp, props) => {
        setOverflowOpen(false)
        disableHotkey?.()
        dialogRef.current?.openDialog(DialogComp, props)
    }

    const closeDialog = () => {
        enableHotkey?.()
        dialogRef.current?.closeDialog()
    }

    const openPage = async (pageName) => {
        setOverflowOpen(false)
        if (selected === pageName && !detailMode) return

        try {
            const current = appState?.getPersistedState?.('page') ?? selected ?? ''
            navigate(`/${pageName}`, { state: { source: `/${current}` } })
            if (closePage) closePage()
        } catch (err) {
            console.log('# error!', err)
        }
    }

    const onUtilityClick = (id) => {
        if (id === 'user') {
            openDialog(UserSettingsDialog, { onOK: closeDialog })
        } else if (id === 'settings') {
            openDialog(SettingsDialog, { onOK: closeDialog })
        } else if (id === 'exit') {
            openPage('exit')
        }
    }

    return (
        <AppThemeProvider>
            <MainPage>
                <ShellRoot data-testid="app-shell">
                    <TopBar>
                        <TopLeft>
                            {!hideNav ? (
                                <RailCorner>
                                    <BrandHelmet
                                        src="images/incyclist-helmet-dark.png"
                                        alt="Incyclist"
                                    />
                                </RailCorner>
                            ) : null}
                            {detailMode ? (
                                <BackButton
                                    type="button"
                                    onClick={onBack}
                                    aria-label={backLabel ? `Back to ${backLabel}` : 'Back'}
                                >
                                    <ArrowLeftIcon size={16} />
                                    <span className="back-label">{backLabel}</span>
                                </BackButton>
                            ) : null}
                            <TitleGroup $padded={hideNav && !detailMode}>
                                {title ? <Heading>{title}</Heading> : null}
                                {subtitle ? <Subtitle>{subtitle}</Subtitle> : null}
                            </TitleGroup>
                        </TopLeft>

                        <TopRight>
                            {actions ? <PageActions>{actions}</PageActions> : null}

                            <UtilityDivider aria-hidden="true" />

                            <DesktopUtilities>
                                <UtilityIconButton
                                    type="button"
                                    title="User profile"
                                    aria-label="User"
                                    onClick={() => onUtilityClick('user')}
                                >
                                    <UserIcon color="currentColor" />
                                </UtilityIconButton>
                                <UtilityIconButton
                                    type="button"
                                    title="Settings"
                                    aria-label="Settings"
                                    onClick={() => onUtilityClick('settings')}
                                >
                                    <SettingsIcon color="currentColor" />
                                </UtilityIconButton>
                                <UtilityIconButton
                                    type="button"
                                    title="Exit"
                                    aria-label="Exit"
                                    onClick={() => onUtilityClick('exit')}
                                >
                                    <ExitIcon color="currentColor" />
                                </UtilityIconButton>
                            </DesktopUtilities>

                            <MobileOverflowWrap ref={overflowRef}>
                                <UtilityIconButton
                                    type="button"
                                    aria-label="More options"
                                    aria-expanded={overflowOpen}
                                    onClick={() => setOverflowOpen(prev => !prev)}
                                >
                                    <KebabHorizontalIcon size={18} />
                                </UtilityIconButton>
                                {overflowOpen ? (
                                    <OverflowMenu role="menu">
                                        <OverflowItem type="button" role="menuitem" onClick={() => onUtilityClick('user')}>
                                            <UserIcon color="currentColor" /> User
                                        </OverflowItem>
                                        <OverflowItem type="button" role="menuitem" onClick={() => onUtilityClick('settings')}>
                                            <SettingsIcon color="currentColor" /> Settings
                                        </OverflowItem>
                                        <OverflowItem type="button" role="menuitem" onClick={() => onUtilityClick('exit')}>
                                            <ExitIcon color="currentColor" /> Exit
                                        </OverflowItem>
                                    </OverflowMenu>
                                ) : null}
                            </MobileOverflowWrap>
                        </TopRight>
                    </TopBar>

                    <BodyRow>
                        {!hideNav ? (
                            <NavRail aria-label="Main navigation">
                                {NAV_ITEMS.map(({ id, label, IconComponent }) => {
                                    const active = selected === id
                                    return (
                                        <NavButton
                                            key={id}
                                            type="button"
                                            $active={active}
                                            aria-current={active ? 'page' : undefined}
                                            onClick={() => {
                                                if (detailMode && active && onBack) {
                                                    onBack()
                                                } else {
                                                    openPage(id)
                                                }
                                            }}
                                        >
                                            <IconWrap $wide={id === 'devices'}>
                                                <IconComponent color="currentColor" />
                                            </IconWrap>
                                            <span>{label}</span>
                                        </NavButton>
                                    )
                                })}
                            </NavRail>
                        ) : null}

                        <MainContent $padding={contentPadding}>
                            {children}
                        </MainContent>
                    </BodyRow>

                    {!hideNav ? (
                        <BottomBar aria-label="Mobile navigation" $hidden={detailMode}>
                            {NAV_ITEMS.map(({ id, shortLabel, IconComponent }) => {
                                const active = selected === id
                                return (
                                    <BottomTab
                                        key={id}
                                        type="button"
                                        $active={active}
                                        aria-current={active ? 'page' : undefined}
                                        onClick={() => openPage(id)}
                                    >
                                        <IconWrap $compact $wide={id === 'devices'}>
                                            <IconComponent color="currentColor" />
                                        </IconWrap>
                                        <span>{shortLabel}</span>
                                    </BottomTab>
                                )
                            })}
                        </BottomBar>
                    ) : null}

                    <DialogLauncher ref={dialogRef} />
                </ShellRoot>
            </MainPage>
        </AppThemeProvider>
    )
}

export default AppShell
