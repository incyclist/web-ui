import React from 'react';
import styled from 'styled-components';
import { AppThemeProvider } from '../../../theme';
import { focusRing, useRedesignTheme } from '../../../hooks/theme';
import { css } from 'styled-components';

// Redesign: amber marks the current tab, grey edges, 8px corners, visible keyboard focus
const redesignTab = css`
    cursor: pointer;
    box-sizing: border-box;
    border: 1px solid ${props => props.$rd.palette.grey};
    border-radius: ${props => props.$rd.radius.control};
    margin-right: 0.4vw;
    font-size: ${props => props.$rd.fontSize.body};
    height: auto;
    line-height: 1.4;
    padding: 0.4em 1em;
    background: ${props => props.$active ? props.$rd.palette.amber : props.$rd.surface.input};
    color: ${props => props.$active ? props.$rd.palette.onPrimary : props.$rd.palette.text};
    min-height: max(32px, 4.4vh);
    &:hover { filter: brightness(1.2); border-color: ${props => props.$active ? props.$rd.palette.amber : props.$rd.palette.greyHover}; background: ${props => props.$active ? props.$rd.palette.amber : props.$rd.surface.input}; color: ${props => props.$active ? props.$rd.palette.onPrimary : props.$rd.palette.text}; }
    ${focusRing}
`

const Active = styled.li`
    background: ${props => props.theme?.navbar?.selected?.background||props.theme?.list?.selected?.background};
    color: ${props => props.theme?.navbar?.selected?.text||props.theme?.list?.selected.text};
    display: inline-block;
    list-style: none;
    margin-bottom: 0px;
    padding: 0vh 1vw;
    font-size: 2.2vh;
    height: 6.66vh; // 11/12 of 80%
    line-height: 6.66vh; // 11/12 of 80%
    vertical-align:center;
    ${props => props.$rd ? redesignTab : ''}
`

const Inactive = styled.li`
    background: ${props => props.theme?.navbar?.normal?.background||props.theme?.list?.normal?.background};
    color: ${props => props.theme?.navbar?.normal?.text||props.theme?.list?.normal?.text};
    display: inline-block;
    list-style: none;
    margin-bottom: 0px;
    padding: 0 1vw;
    font-size: 2.2vh;
    height: 6.66vh; // 11/12 of 80%
    line-height: 6.66vh; // 11/12 of 80%
    vertical-align:center;

    &:hover {
      background: ${props => props.theme?.navbar?.hover?.background||props.theme?.list?.hover?.background};
      color: ${props => props.theme?.navbar?.hover?.text||props.theme?.list?.hover?.text};  
    }
    ${props => props.$rd ? redesignTab : ''}
`

export const Tab = ({ activeTab, label, onClick }) => {
    const rd = useRedesignTheme()
    const handleClick = () => { if (onClick) onClick(label) }
    const Item = activeTab === label ? Active : Inactive
    const className = activeTab === label ? 'tab-list-item tab-list-active' : 'tab-list-item'

    return (
        <AppThemeProvider>
            <Item className={className} $rd={rd} $active={activeTab === label} onClick={handleClick}
                {...(rd ? { tabIndex: activeTab === label ? 0 : -1, role: 'tab', 'aria-selected': activeTab === label,
                    onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); handleClick() } } } : {})}>
                {label}
            </Item>
        </AppThemeProvider>
    )
}
