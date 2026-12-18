import React, { Component } from 'react';
import {Tab} from './Tab';
import styled from 'styled-components';
import { scrollbar } from '../../../utils/scrollbar';
import { copyPropsExcluding } from '../../../utils';

const TabContainer = styled.div`
  display: block;
  height: ${props => props.buttonBar ? 'calc(100% - 7.7vh)' : '100%'};
`

const List = styled.ol`
    padding-left: 0;
    height: 6.66vh; // 11/12 of 80%;
    padding:0;
    margin:0;
    border-bottom: 1px solid;
`

const Content = styled.div`
    width: 100%;
    height:  calc(100% - 6.66vh);
    min-height:  calc(100% - 6.66vh);

    ${scrollbar}
`;

export class Tabs extends Component {

  onClickTabItem = (tab) => {
    if (this.props.onChangeTab) this.props.onChangeTab(tab);
 
  }

  // arrow keys, Home and End move between tabs (and select them)
  onKeyDown = (e, children, active) => {
    const labels = (children??[]).map(c=>c?.props?.label).filter(l=>l!==undefined)
    if (labels.length===0) return
    const idx = Math.max(labels.indexOf(active),0)
    let next
    if (e.key==='ArrowRight') next = labels[(idx+1)%labels.length]
    else if (e.key==='ArrowLeft') next = labels[(idx-1+labels.length)%labels.length]
    else if (e.key==='Home') next = labels[0]
    else if (e.key==='End') next = labels[labels.length-1]
    if (next===undefined) return
    e.preventDefault()
    this.onClickTabItem(next)
    const items = e.currentTarget.querySelectorAll('[role=tab]')
    items[labels.indexOf(next)]?.focus()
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
        <List className="tab-list" role="tablist" onKeyDown={(e)=>this.onKeyDown(e,children,active)}>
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