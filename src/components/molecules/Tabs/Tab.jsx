import React, { Component } from 'react';
import styled from 'styled-components';
import { AppThemeProvider } from '../../../theme';

const Active = styled.li`
    background: ${props => props.theme?.shell?.activeBackground || 'rgba(221, 153, 51, 0.16)'};
    color: ${props => props.theme?.detail?.text || '#f7f5fa'};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    list-style: none;
    margin-bottom: -1px;
    padding: 0 18px;
    font-size: 14px;
    font-weight: 650;
    height: 48px;
    border-bottom: 2.5px solid ${props => props.theme?.colors?.primaryButton || '#dd9933'};
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    box-sizing: border-box;
`

const Inactive = styled.li`
    background: transparent;
    color: ${props => props.theme?.detail?.subtleText || '#bfb6ce'};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    list-style: none;
    margin-bottom: -1px;
    padding: 0 18px;
    font-size: 14px;
    font-weight: 500;
    height: 48px;
    border-bottom: 2.5px solid transparent;
    cursor: pointer;
    white-space: nowrap;
    flex-shrink: 0;
    box-sizing: border-box;
    transition: background-color 150ms ease, color 150ms ease;

    &:hover {
      background: ${props => props.theme?.shell?.hoverBackground || 'rgba(255, 255, 255, 0.08)'};
      color: #ffffff;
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
  