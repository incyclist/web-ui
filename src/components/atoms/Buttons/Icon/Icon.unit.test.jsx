import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import { Icon } from './index'

vi.mock('incyclist-services', async (importOriginal) => ({ ...(await importOriginal()), useAppState: vi.fn() }))

const Glyph = () => <svg data-testid='glyph' />

describe('Icon', () => {
    test('is borderless and gets a tooltip with NEW_UI on', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        render(<Icon ariaLabel='Edit title'><Glyph /></Icon>)
        const btn = screen.getByLabelText('Edit title')
        expect(btn.getAttribute('title')).toBe('Edit title')
        expect(getComputedStyle(btn).borderRadius).toBe('8px')
    })

    test('has no tooltip added with NEW_UI off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<Icon ariaLabel='Edit title'><Glyph /></Icon>)
        expect(screen.getByLabelText('Edit title').getAttribute('title')).toBeNull()
    })
})
