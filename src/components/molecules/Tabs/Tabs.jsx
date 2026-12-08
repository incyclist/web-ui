import React, { Component } from 'react';
import {Tab} from './Tab';
import styled from 'styled-components';
import { scrollbar } from '../../../utils/scrollbar';
import { copyPropsExcluding } from '../../../utils';
import { getTheme } from '../../../theme';

const TabContainer = styled.div`
  display: flex;
  flex-direction: column;
  height: ${props => props.buttonBar ? 'calc(100% - 64px)' : '100%'};
  min-height: 0;
`

const List = styled.ol`
    display: flex;
    flex-direction: row;
    align-items: center;
    flex: 0 0 auto;
    min-height: 48px;
    padding: 0 12px;
    margin: 0;
    overflow-x: auto;
    overflow-y: hidden;
    border-bottom: 1px solid ${props => getTheme(props).detail.divider};
    box-sizing: border-box;
`

const Content = styled.div`
    width: 100%;
    flex: 1 1 0;
    min-height: 0;
    overflow-y: auto;
    overflow-x: hidden;
    box-sizing: border-box;

    ${scrollbar}
`;

export class Tabs extends Component {

  onClickTabItem = (tab) => {
    if (this.props.onChangeTab) this.props.onChangeTab(tab);
 
  }

  getChildren() {
    const childElements = this.props.children;
    let children;
    if ( Array.isArray(childElements) ) {
      children = childElements.filter(c=>typeof(c)==='object')
    }
    else 
      children = childElements ? [childElements] : undefined;

    return children;

  }

  render() {

    const children = this.getChildren();     
    const active = this.props.activeTab || ((children && children.length>0) ? children[0].props.label : undefined);

    const child = children?.find( child => child?.props?.label===active) || children[0]
    const ChildElement = child?.type
    const buttonBar=this.props.buttonBar && !child?.props?.manageButtons

    const containerProps = copyPropsExcluding(this.props, ['onChangeTab'])

    return (
      <TabContainer className="tabs" {...containerProps} buttonBar={buttonBar}>
        <List className="tab-list">
          {children.map((child) => {
            if (!child) return null;
            const { label } = child.props;
            return (
              <Tab
                activeTab={active}
                key={label}
                label={label}
                onClick={this.onClickTabItem.bind(this)}
              />
            );
          })}
        </List>


        <Content className="tab-content" buttonBar={buttonBar}>
          {/* {children.map((child) => {
            if (!child) return null;
        
            const ChildElement = child.type;
            if (child.props.label !== active) return undefined;
            return <ChildElement key={child.props.label} {...child.props}/>
          })} */}
          {child? <ChildElement key={child.props.label} {...child.props}/> : null}
        </Content>
     
      

      </TabContainer>
    );
  }


}