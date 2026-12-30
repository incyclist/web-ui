import React from 'react'
import styled from 'styled-components'

const Title = styled.div`
    display: inline-block;
    box-sizing: border-box;
    max-width: 100%;
    padding: 0.2vh 0.8vw;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
    font-size: 2vh;
    line-height: 2.6vh;
    color: white;
    text-shadow: 0 0 0.4vh rgba(0,0,0,0.8);
    pointer-events: none;
`

export const RouteTitle = ({title}) => title ? <Title className='route-title'>{title}</Title> : null
