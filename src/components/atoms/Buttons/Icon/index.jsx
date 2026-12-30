import React from "react"
import styled from "styled-components"
import { legacyButtonStyle } from "../Button"
import { IconButton } from "../IconButton"
import { useButtonClick } from "../useButtonClick"
import { copyPropsExcluding } from "../../../../utils/props"
import { Svg } from "../../Images/Svg"
import { Text } from "../../Text"
import { AppThemeProvider } from "../../../../theme"
import { useRedesignTheme } from "../../../../hooks/theme"

const LegacyBtn = styled.button`
    ${legacyButtonStyle}
    background: ${props => props.background || 'none'};
    border:none;
    width:${props => props.width};
    ${props => props.height!==undefined ? `min-height:${props.height}; height:${props.height};` : ''}
    display:flex;
    justify-content: center;    
    margin: ${props=>props.margin};
    padding: ${props=>props.padding};
    &:hover {
        background: ${props => props.backgroundHover||props.theme?.button?.hover?.background};
    }


    
}    
`

// The Icon atom keeps its old look (it is also used for labelled tiles of the navigation); icon-only actions
// are drawn by IconButton when the redesign is on.
const View = ({ onClick, id, logContext, children, ...rest }) => {
    const { onClicked, onMouseDown, onMouseUp, onMouseLeave } = useButtonClick({ id, children, onClick, logContext })
    const props = copyPropsExcluding(rest, ['type', 'className', 'style'])
    return <LegacyBtn className='btn' type='button' id={id}
        onClick={onClicked} onMouseDown={onMouseDown} onMouseUp={onMouseUp} onMouseLeave={onMouseLeave}
        primary='false' secondary='false' {...props}>{children}</LegacyBtn>
}

const Label = styled(Text)`
    position:absolute;
    font-size: 15px;
    bottom:0;
    text-align: center;
    width:100%
    margin:0;
    padding:0;
`


export const Icon = ( {image,size,imageFormat='svg',color,margin,padding, label, id,backgroundHover, width,height, background,children,onClick, raw,logContext,ariaLabel,tooltip})=>{

    const rd = useRedesignTheme()

    const src = `${image}`
    const widthStr = width ? (typeof width ==='number' ? `${width}px`: width) : undefined
    const heightStr = typeof height ==='number' ? `${height}px`: height
    const imageSize = size ?? (!label ? 
        heightStr : 
        typeof height ==='number' ? `${height-20}px`: `calc (${heightStr}-20px)`)

    const renderChildren =()=> {
        const childProps = {size:imageSize,background,color,fill:color,onClick}

        if ( Array.isArray(children)) {
            return children.map ( (child,idx) => {
                if (!child)
                    return null
                if (typeof child==='string') {
                    if (child.trim().length===0)
                        return null;
                    return child;
                }
                const Child = child.type;
               
                return <Child key={idx}  {...child.props}  {...childProps}/>;
            })    
        }
        else {
            if (!children)
                return null;
            if (typeof children==='string') {
                if (children.trim().length===0)
                    return null;
                return children;
            }

            const Child = children.type;
          
            return <Child {...children.props} {...childProps}/>;
        }
    }

    if (raw) {
        return (
        <AppThemeProvider>
            {children? 
                renderChildren() : 
                <Svg src={src} fill={color} width={imageSize} height={imageSize} /> 
            }
            {label?<Label color={color} justify='center'>{label}</Label>:null}
        </AppThemeProvider>
        )
    }

    // icon-only action: the redesign draws it as an IconButton
    if (rd && !label) {
        return (
            <AppThemeProvider>
                <IconButton id={id} label={ariaLabel ?? tooltip ?? ''} onClick={onClick} logContext={logContext}>
                    {children ?
                        renderChildren() :
                        <Svg src={src} fill={color} width={imageSize} height={imageSize} />
                    }
                </IconButton>
            </AppThemeProvider>
        )
    }

    return (
        <AppThemeProvider>
            <View onClick={onClick} id={id??label} no3D={true} backgroundHover={backgroundHover} width={widthStr} height={heightStr} background={background} margin={margin} padding={padding} logContext={logContext} aria-label={ariaLabel}>
                {children?
                    renderChildren() :
                    <Svg src={src} fill={color} width={imageSize} height={imageSize} />
                }
                {label?<Label color={color} justify='center'>{label}</Label>:null}
            </View>
        </AppThemeProvider>
    )

}
