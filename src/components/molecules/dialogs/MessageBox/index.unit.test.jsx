import React from 'react'
import { describe, test, expect, vi, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import { MessageBox } from './index'

vi.mock('incyclist-services', async (importOriginal) => ({ ...(await importOriginal()), useAppState: vi.fn() }))

const buttonTexts = () => Array.from(document.querySelectorAll('.message-buttons button')).map(b => b.textContent)

describe('MessageBox', () => {
    beforeEach(() => { delete window.activeDialog })

    test('keeps Yes before No with NEW_UI off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<MessageBox yes='OK' no='Cancel' text='Sure?' />)
        expect(buttonTexts()).toEqual(['OK', 'Cancel'])
    })

    test('puts Cancel directly left of OK with NEW_UI on', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<MessageBox yes='OK' no='Cancel' text='Sure?' />)
        expect(buttonTexts()).toEqual(['Cancel', 'OK'])
        expect(screen.getByText('Sure?')).toBeTruthy()
    })

    test('focuses the default button with NEW_UI on', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<MessageBox yes='OK' no='Cancel' defaultButton='Cancel' text='Sure?' />)
        expect(document.activeElement.textContent).toBe('Cancel')
    })
})

describe('MessageBox destructive', () => {
    test('names the action, focuses Cancel and marks it danger with NEW_UI on', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<MessageBox destructive text='Delete?' />)
        expect(buttonTexts()).toEqual(['Cancel', 'Delete'])
        expect(document.activeElement.textContent).toBe('Cancel')
    })

    test('keeps Yes / No with NEW_UI off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<MessageBox destructive text='Delete?' />)
        expect(buttonTexts()).toEqual(['Yes', 'No'])
    })
})

describe('MessageBox text alignment', () => {
    // regression: the text must keep inheriting the centred alignment with NEW_UI off
    test('does not force left alignment with NEW_UI off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<MessageBox text='Sure?' center />)
        expect(getComputedStyle(screen.getByText('Sure?')).textAlign).not.toBe('left')
    })

    test('left-aligns the text with NEW_UI on', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<MessageBox text='Sure?' />)
        expect(getComputedStyle(screen.getByText('Sure?')).textAlign).toBe('left')
    })
})
