import React from 'react'
import { describe, test, expect, vi } from 'vitest'
import { render, fireEvent, screen } from '@testing-library/react'
import { useAppState } from 'incyclist-services'
import { Tabs } from './Tabs'

vi.mock('incyclist-services', async (importOriginal) => ({ ...(await importOriginal()), useAppState: vi.fn() }))

const Page = () => null

describe('Tabs', () => {
    test('arrow keys move between tabs with NEW_UI on', () => {
        useAppState.mockReturnValue({ hasFeature: () => true })
        const onChangeTab = vi.fn()
        render(<Tabs activeTab='A' onChangeTab={onChangeTab}><Page label='A'/><Page label='B'/><Page label='C'/></Tabs>)
        const tabs = screen.getAllByRole('tab')
        expect(tabs.map(t => t.tabIndex)).toEqual([0, -1, -1])
        fireEvent.keyDown(screen.getByRole('tablist'), { key: 'ArrowRight' })
        expect(onChangeTab).toHaveBeenCalledWith('B')
        fireEvent.keyDown(screen.getByRole('tablist'), { key: 'End' })
        expect(onChangeTab).toHaveBeenCalledWith('C')
    })

    test('tabs keep their old markup with NEW_UI off', () => {
        useAppState.mockReturnValue({ hasFeature: () => false })
        render(<Tabs activeTab='A'><Page label='A'/><Page label='B'/></Tabs>)
        expect(screen.queryAllByRole('tab')).toHaveLength(0)
    })
})
