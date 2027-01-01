import React from 'react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { render, screen } from '@testing-library/react'

const { activityRide } = vi.hoisted(() => ({ activityRide: {} }))

vi.mock('incyclist-services', async (importOriginal) => {
    const actual = await importOriginal()
    return { ...actual, useActivityRide: () => activityRide }
})

vi.mock('../../../../utils/electron/integration', () => ({
    hasFeature: () => false, api: {},
}))

vi.mock('../summary/wrapper', () => ({ DynamicActivitySummary: () => <div>summary</div> }))

vi.mock('../../Settings', () => {
    const Empty = () => null
    return { AppsSettings: Empty, UserSettings: Empty, SupportArea: Empty, GearSettings: Empty, RideSettings: Empty, WorkoutSettings: Empty }
})

import { ActiveRideSettings } from './ActiveRideSettings'

describe('ActiveRideSettings - Continue on the tabs next to the summary', () => {

    beforeEach(() => {
        activityRide.getActivity = () => ({ id: '1' })
        delete activityRide.canContinue
    })

    const renderTab = () => render(<ActiveRideSettings area='Gear' hidden={['User', 'Apps', 'Support', 'Workout']} />)

    test('ride not saved: shown', () => {
        activityRide.canContinue = () => true
        renderTab()
        expect(screen.queryByText('Continue')).not.toBeNull()
    })

    test('ride saved: not shown', () => {
        activityRide.canContinue = () => false
        renderTab()
        expect(screen.queryByText('Continue')).toBeNull()
    })

    test('services without canContinue(): shown', () => {
        renderTab()
        expect(screen.queryByText('Continue')).not.toBeNull()
    })
})
