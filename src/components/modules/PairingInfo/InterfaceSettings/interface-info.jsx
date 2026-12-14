import React from 'react';
import styled from 'styled-components';
import { useDeviceAccess } from 'incyclist-services';
import { sleep } from '../../../../utils/coding';
import { getTheme } from '../../../../theme';

const Texts = {
    serial: 'Serial',
    ant: 'Ant+',
    ble: 'BLE',
    tcpip: 'TCP',
    wifi: 'Wifi',
}

export const getInterfaceDisplayState = ({ enabled, ifState, scanState, isScanning }) => {
    const theme = getTheme()

    if (ifState === 'unavailable') {
        return { dot: theme.status.idle, stateText: 'unavailable', muted: true, failed: false }
    }
    if (!enabled) {
        return { dot: theme.status.idle, stateText: 'off', muted: true, failed: false }
    }
    if (ifState === 'connected') {
        if (scanState === 'started' || isScanning) {
            return { dot: theme.status.searching, stateText: 'searching', muted: false, failed: false }
        }
        return { dot: theme.status.connected, stateText: 'on', muted: false, failed: false }
    }
    if (ifState === 'disconnected' || ifState === 'disconnecting' || ifState === 'failed') {
        return { dot: theme.status.danger, stateText: 'failed', muted: false, failed: true }
    }
    return { dot: theme.status.searching, stateText: 'searching', muted: false, failed: false }
}

const StatusButton = styled.button`
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 4px 10px;
    border-radius: ${p => getTheme(p).radius.control};
    border: 1px solid transparent;
    background: transparent;
    color: ${p => p.$muted ? getTheme(p).detail.subtleText : getTheme(p).detail.text};
    font-family: inherit;
    font-size: ${p => getTheme(p).typography.label};
    font-weight: 500;
    white-space: nowrap;
    cursor: ${p => p.disabled ? 'default' : 'pointer'};
    transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;

    &:hover:not(:disabled) {
        background: ${p => getTheme(p).shell.hoverBackground};
        border-color: ${p => getTheme(p).colors.controlBorder};
        color: ${p => getTheme(p).shell.hoverText};
    }

    &:focus-visible {
        outline: 2px solid ${p => getTheme(p).colors.focus};
        outline-offset: 2px;
    }

    @media (prefers-reduced-motion: reduce) { transition: none; }
`

const Dot = styled.span`
    display: inline-block;
    width: 10px;
    height: 10px;
    border-radius: ${p => getTheme(p).radius.pill};
    background: ${p => p.$color};
    flex-shrink: 0;
`

const StateWord = styled.span`
    color: ${p => p.$failed ? getTheme(p).status.dangerText : getTheme(p).detail.subtleText};
    font-weight: ${p => p.$failed ? 600 : 400};
`

export const getInterfaceLabel = (name) => Texts[name] || name

export default class InterfaceInfoWrapper extends React.PureComponent {

    constructor(props) {
        super(props);

        this.state = {
            ifState: 'unknown',
            scanState: props.scanState,
        }
        this.deviceAccess = null;

        this.interfaceChangedHandler = this.onInterfaceChanged.bind(this)
        this.scanStateChangeHandler = this.onScanStateChanged.bind(this)
    }

    initServices() {
        const { name, connectRetry } = this.props;

        if (!this.deviceAccess) {
            this.deviceAccess = useDeviceAccess()
            this.deviceAccess.on('interface-changed', this.interfaceChangedHandler)
            this.deviceAccess.on('scanstate-changed', this.scanStateChangeHandler)
        }

        const info = this.deviceAccess?.getInterfaceInfo(name)

        if (info) {
            if (info.state !== 'connected' && connectRetry)
                this.iv = setInterval(() => { this.autoConnect() }, 2000);

            this.setState({ ifState: info.state })
        } else {
            this.setState({ ifState: 'unavailable' })
        }
    }

    componentDidMount() {
        this.initServices()

        if (this.state && !this.iv) {
            this.initServices()
        }
    }

    componentWillUnmount() {
        if (this.iv) {
            clearInterval(this.iv)
            this.iv = null;
        }
        this.deviceAccess?.off('interface-changed', this.interfaceChangedHandler)
        this.deviceAccess?.off('scanstate-changed', this.scanStateChangeHandler)
    }

    autoConnect() {
        const { ifState } = this.state
        const { enabled, name } = this.props

        if (!enabled)
            return
        if (!ifState || ifState === 'unknown' || ifState === 'disconnected') {
            const info = this.deviceAccess.getInterfaceInfo(name)
            if (info.state !== 'connected' && info.state !== 'connecting')
                this.deviceAccess.connect(name).catch(() => {})
        }
    }

    async onInterfaceChanged(ifName, ifInfo) {
        if (ifName !== this.props.name)
            return;

        const { state, isScanning } = ifInfo
        const changed = (state !== this.state.ifState || isScanning !== this.state.isScanning)
        if (changed) {
            while (this.setStateBusy)
                await sleep(50)

            this.setStateBusy = true
            this.setState({ ifState: state, isScanning }, () => {
                this.setStateBusy = false
            })
        }
    }

    onScanStateChanged(state) {
        const scanState = state
        const tsUpdate = Date.now()
        this.setState({ scanState, tsUpdate })
    }

    render() {
        const { ifState, scanState } = this.state
        const { enabled } = this.props

        const onClick = ifState === 'unavailable' ? undefined : this.props.onClick
        const props = {
            ...this.props,
            onClick,
            ifState,
            enabled,
            scanState,
        }
        return <InterfaceInfo {...props} />
    }
}

export class InterfaceInfo extends React.PureComponent {

    onClick() {
        if (this.props.ifState === 'unavailable')
            return;
        if (this.props.onClick)
            this.props.onClick();
    }

    render() {
        const { name, enabled, ifState, scanState, isScanning } = this.props
        const label = getInterfaceLabel(name)
        const { dot, stateText, muted, failed } = getInterfaceDisplayState({ enabled, ifState, scanState, isScanning })
        const disabled = ifState === 'unavailable'

        return (
            <StatusButton
                type="button"
                $muted={muted}
                disabled={disabled}
                onClick={() => this.onClick()}
                title={disabled ? `${label}: ${stateText}` : `${label} (${stateText}) — click to configure`}
            >
                <Dot $color={dot} aria-hidden="true" />
                <span>{label}</span>
                {stateText && stateText !== 'on' ? (
                    <StateWord $failed={failed}>{stateText}</StateWord>
                ) : null}
            </StatusButton>
        )
    }
}
