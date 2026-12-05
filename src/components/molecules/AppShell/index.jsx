import React, { useEffect, useRef, useState } from 'react'
import styled, { css } from 'styled-components'
import { useNavigate } from 'react-router'
import { ArrowLeftIcon, KebabHorizontalIcon } from '@primer/octicons-react'
import { useAppState, useDevicePairing } from 'incyclist-services'
import { AppThemeProvider } from '../../../theme'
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
    color: ${p => p.theme?.shell?.text ?? '#f7f5fa'};
    font-family: inherit;
    box-sizing: border-box;
`

const TopBar = styled.header`
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex: 0 0 auto;
    height: ${p => p.theme?.shell?.menuBarHeight ?? '56px'};
    min-height: ${p => p.theme?.shell?.menuBarHeight ?? '56px'};
    padding: 0 16px;
    box-sizing: border-box;
    background: ${p => p.theme?.shell?.surface ?? 'rgba(20, 16, 30, 0.82)'};
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-bottom: 1px solid ${p => p.theme?.shell?.border ?? '#3a3248'};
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
    gap: 12px;
    min-width: 0;
    flex: 1 1 auto;

    @media (max-width: 650px) {
        gap: 8px;
    }
`

const BrandMark = styled.span`
    font-size: 14px;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: ${p => p.theme?.colors?.primaryButton ?? '#dd9933'};
    flex-shrink: 0;
    user-select: none;

    @media (max-width: 900px) {
        display: none;
    }
`

const BrandSeparator = styled.span`
    width: 1px;
    height: 20px;
    background: ${p => p.theme?.detail?.divider ?? 'rgba(255, 255, 255, 0.14)'};
    flex-shrink: 0;

    @media (max-width: 900px) {
        display: none;
    }
`

const BackButton = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 40px;
    padding: 0 12px 0 8px;
    border-radius: 8px;
    border: 1px solid ${p => p.theme?.card?.actionBorder ?? '#5c506a'};
    background: rgba(255, 255, 255, 0.06);
    color: ${p => p.theme?.shell?.text ?? '#f7f5fa'};
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    flex-shrink: 0;
    transition: background-color 150ms ease, border-color 150ms ease;

    &:hover {
        background: ${p => p.theme?.shell?.hoverBackground ?? 'rgba(255, 255, 255, 0.12)'};
        border-color: ${p => p.theme?.colors?.primaryButton ?? '#dd9933'};
    }
    &:focus-visible {
        outline: 3px solid ${p => p.theme?.colors?.hover ?? '#8dc100'};
        outline-offset: 2px;
    }
    @media (max-width: 650px) {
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
`

const Heading = styled.h1`
    margin: 0;
    font-size: clamp(17px, 2vw, 21px);
    font-weight: 650;
    letter-spacing: -0.015em;
    line-height: 1.2;
    color: ${p => p.theme?.shell?.text ?? '#f7f5fa'};
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
`

const Subtitle = styled.span`
    font-size: 13px;
    color: ${p => p.theme?.shell?.mutedText ?? '#bfb6ce'};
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
    background: ${p => p.theme?.detail?.divider ?? 'rgba(255, 255, 255, 0.14)'};
    margin: 0 2px;

    @media (max-width: 650px) {
        display: none;
    }
`

const DesktopUtilities = styled.div`
    display: inline-flex;
    align-items: center;
    gap: 4px;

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
    border-radius: 8px;
    border: 1px solid transparent;
    background: transparent;
    color: ${p => p.theme?.shell?.mutedText ?? '#bfb6ce'};
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease, border-color 150ms ease;

    svg {
        width: 20px;
        height: 20px;
    }

    &:hover {
        background: ${p => p.theme?.shell?.hoverBackground ?? 'rgba(255, 255, 255, 0.1)'};
        color: ${p => p.theme?.shell?.hoverText ?? '#ffffff'};
    }
    &:focus-visible {
        outline: 3px solid ${p => p.theme?.colors?.hover ?? '#8dc100'};
        outline-offset: 2px;
    }
    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const OverflowMenu = styled.div`
    position: absolute;
    top: calc(100% + 6px);
    right: 0;
    min-width: 168px;
    padding: 6px;
    border-radius: 12px;
    border: 1px solid ${p => p.theme?.shell?.border ?? '#3a3248'};
    background: ${p => p.theme?.overlay?.surface ?? 'rgba(22, 18, 32, 0.96)'};
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.55);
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
    min-height: 42px;
    padding: 0 12px;
    border: none;
    border-radius: 8px;
    background: transparent;
    color: ${p => p.theme?.shell?.text ?? '#f7f5fa'};
    font-family: inherit;
    font-size: 14px;
    font-weight: 500;
    text-align: left;
    cursor: pointer;

    svg {
        width: 18px;
        height: 18px;
        flex-shrink: 0;
    }

    &:hover {
        background: ${p => p.theme?.shell?.hoverBackground ?? 'rgba(255, 255, 255, 0.1)'};
    }
    &:focus-visible {
        outline: 2px solid ${p => p.theme?.colors?.hover ?? '#8dc100'};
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
    flex: 0 0 ${p => p.theme?.shell?.navRailWidth ?? '80px'};
    width: ${p => p.theme?.shell?.navRailWidth ?? '80px'};
    padding: 14px 8px;
    box-sizing: border-box;
    background: ${p => p.theme?.shell?.surface ?? 'rgba(20, 16, 30, 0.82)'};
    backdrop-filter: blur(14px);
    -webkit-backdrop-filter: blur(14px);
    border-right: 1px solid ${p => p.theme?.shell?.border ?? '#3a3248'};
    z-index: 10;

    @media (max-width: 1024px) {
        flex: 0 0 ${p => p.theme?.shell?.navRailCompactWidth ?? '72px'};
        width: ${p => p.theme?.shell?.navRailCompactWidth ?? '72px'};
        padding: 12px 6px;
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
    gap: 5px;
    width: 100%;
    min-height: 60px;
    padding: 8px 4px;
    border: none;
    border-radius: 10px;
    background: ${p => p.$active ? (p.theme?.shell?.activeBackground ?? 'rgba(221, 153, 51, 0.16)') : 'transparent'};
    color: ${p => p.$active ? (p.theme?.shell?.activeText ?? '#f7f5fa') : (p.theme?.shell?.mutedText ?? '#bfb6ce')};
    font-family: inherit;
    font-size: 11px;
    font-weight: ${p => p.$active ? 650 : 500};
    cursor: pointer;
    transition: background-color 150ms ease, color 150ms ease;

    ${p => p.$active && css`
        &::before {
            content: '';
            position: absolute;
            left: -8px;
            top: 12px;
            bottom: 12px;
            width: 3px;
            border-radius: 0 3px 3px 0;
            background: ${p.theme?.shell?.activeIndicator ?? '#dd9933'};
        }
    `}

    &:hover {
        background: ${p => p.$active ? (p.theme?.shell?.activeBackground ?? 'rgba(221, 153, 51, 0.2)') : (p.theme?.shell?.hoverBackground ?? 'rgba(255, 255, 255, 0.09)')};
        color: #ffffff;
    }
    &:focus-visible {
        outline: 3px solid ${p => p.theme?.colors?.hover ?? '#8dc100'};
        outline-offset: -2px;
    }
    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const IconWrap = styled.span`
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 26px;
    height: 26px;

    svg {
        width: 24px;
        height: 24px;
    }
`

const StatusDot = styled.span`
    position: absolute;
    top: -2px;
    right: -4px;
    width: 8px;
    height: 8px;
    border-radius: 50%;
    background: ${p => p.$color};
    border: 1.5px solid ${p => p.theme?.shell?.surfaceSolid ?? '#171321'};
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
        min-height: ${p => p.theme?.shell?.bottomBarHeight ?? '64px'};
        padding: 4px 6px calc(4px + env(safe-area-inset-bottom, 0px)) 6px;
        box-sizing: border-box;
        background: ${p => p.theme?.overlay?.surface ?? 'rgba(20, 16, 30, 0.94)'};
        backdrop-filter: blur(16px);
        -webkit-backdrop-filter: blur(16px);
        border-top: 1px solid ${p => p.theme?.shell?.border ?? '#3a3248'};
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
    border-radius: 10px;
    background: ${p => p.$active ? (p.theme?.shell?.activeBackground ?? 'rgba(221, 153, 51, 0.16)') : 'transparent'};
    color: ${p => p.$active ? (p.theme?.shell?.activeText ?? '#f7f5fa') : (p.theme?.shell?.mutedText ?? '#bfb6ce')};
    font-family: inherit;
    font-size: 11px;
    font-weight: ${p => p.$active ? 650 : 500};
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
            background: ${p.theme?.shell?.activeIndicator ?? '#dd9933'};
        }
    `}

    &:focus-visible {
        outline: 2px solid ${p => p.theme?.colors?.hover ?? '#8dc100'};
        outline-offset: -2px;
    }
`

const useSafeDeviceStatusColor = () => {
    try {
        const pairing = useDevicePairing()
        if (pairing?.isReadyToStart?.()) {
            return '#8dc100'
        }
        return '#dd9933'
    } catch {
        return null
    }
}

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
    const deviceStatusColor = useSafeDeviceStatusColor()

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
                            {detailMode ? (
                                <BackButton
                                    type="button"
                                    onClick={onBack}
                                    aria-label={backLabel ? `Back to ${backLabel}` : 'Back'}
                                >
                                    <ArrowLeftIcon size={16} />
                                    <span className="back-label">{backLabel}</span>
                                </BackButton>
                            ) : (
                                <>
                                    <BrandMark>Incyclist</BrandMark>
                                    <BrandSeparator aria-hidden="true" />
                                </>
                            )}
                            <TitleGroup>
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
                                            <IconWrap>
                                                <IconComponent color="currentColor" />
                                                {id === 'devices' && deviceStatusColor ? (
                                                    <StatusDot $color={deviceStatusColor} aria-hidden="true" />
                                                ) : null}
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
                                        <IconWrap>
                                            <IconComponent color="currentColor" />
                                            {id === 'devices' && deviceStatusColor ? (
                                                <StatusDot $color={deviceStatusColor} aria-hidden="true" />
                                            ) : null}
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
