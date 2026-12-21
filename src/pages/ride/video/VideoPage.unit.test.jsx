import React from 'react'
import { render } from '@testing-library/react'
import { vi } from 'vitest'
import { VideoRidePage } from './VideoPage'

vi.mock('incyclist-services', () => ({ useUserSettings: () => ({ get: (_key, defValue) => defValue }) }))
vi.mock('../../../components/modules/Ride', () => ({
    StartRideOverlay: () => <div>start overlay</div>,
    VideoRideView: () => null, RidePageItems: () => null, DynamicRideDashboard: () => null, MapOverlay: () => null,
    NearbyRiders: () => null, TotalElevationOverlay: () => null, UpcomingElevationOverlay: () => null, RouteOptions: () => null
}))
vi.mock('../../../components/modules/workout/dashboard/wrapper', () => ({ DynamicWorkoutDashboard: () => null }))
vi.mock('../../../components/modules/workout/control', () => ({ WorkoutControl: () => null }))
vi.mock('../../../components/modules/Ride/lists/PreviousRides', () => ({ PrevRides: () => null }))
vi.mock('../../../components/molecules', () => ({ InfoText: () => null }))
vi.mock('../../../components/modules/shifting/control', () => ({ ShiftingControl: () => null }))
vi.mock('../../../components/atoms', () => ({
    Center: ({ children }) => <div>{children}</div>,
    ErrorBoundary: ({ children }) => <>{children}</>,
    Loader: () => <div>loader</div>
}))
vi.mock('../atoms/MainArea', () => ({ MainArea: ({ children }) => <div>{children}</div> }))

describe('VideoRidePage', () => {
    test.each([
        ['not yet initialized', { initialized: false, state: 'Starting' }, 'loader'],
        ['starting', { initialized: true, state: 'Starting' }, 'start overlay'],
        ['riding', { initialized: true, state: 'Active' }, 'loader'],
    ])('renders while %s', (_name, props, expected) => {
        const { queryAllByText } = render(<VideoRidePage {...props} />)

        expect(queryAllByText(expected).length).toBeGreaterThan(0)
    })
})
