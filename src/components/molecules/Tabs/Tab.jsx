import React, { Component } from 'react';
import styled from 'styled-components';
import { AppThemeProvider, getTheme } from '../../../theme';

const Active = styled.li`
    background: ${props => getTheme(props).shell.activeBackground};
    color: ${props => getTheme(props).detail.text};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    list-style: none;
    margin-bottom: -1px;
    padding: 0 18px;
    font-size: ${props => getTheme(props).typography.body};
    font-weight: 650;
    min-height: 48px;
    border-radius: ${props => `${getTheme(props).radius.control} ${getTheme(props).radius.control} 0 0`};
    border-bottom: 2.5px solid ${props => getTheme(props).colors.primaryButton};
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    box-sizing: border-box;
    &:focus-visible {
      outline: 2px solid ${props => getTheme(props).colors.focus};
      outline-offset: -2px;
    }
`

const Inactive = styled.li`
    background: transparent;
    color: ${props => getTheme(props).detail.subtleText};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    list-style: none;
    margin-bottom: -1px;
    padding: 0 18px;
    font-size: ${props => getTheme(props).typography.body};
    font-weight: 500;
    min-height: 48px;
    border-radius: ${props => `${getTheme(props).radius.control} ${getTheme(props).radius.control} 0 0`};
    border-bottom: 2.5px solid transparent;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    box-sizing: border-box;
    transition: background-color 150ms ease, color 150ms ease;

    &:hover {
      background: ${props => getTheme(props).shell.hoverBackground};
      color: ${props => getTheme(props).shell.hoverText};
    }
    &:focus-visible {
      outline: 2px solid ${props => getTheme(props).colors.focus};
      outline-offset: -2px;
    }
`

export class Tab extends Component {
    onClick = () => {
      const { label, onClick } = this.props;
      if (onClick) {
        onClick(label);
      }
    }
  
    render() {
      const { activeTab, label } = this.props;
  
  
      if (activeTab === label) {
        return (
            <AppThemeProvider>
              <Active
                className='tab-list-item tab-list-active'
                onClick={()=>this.onClick()}
              >
                {label}
              </Active>
            </AppThemeProvider>
          );
      }
      else {
        return (
          <AppThemeProvider>
            <Inactive
                className='tab-list-item'
                onClick={()=>this.onClick()}
              >
                {label}
              </Inactive>
            </AppThemeProvider>
          );
    
      }


  
    }
  }
  