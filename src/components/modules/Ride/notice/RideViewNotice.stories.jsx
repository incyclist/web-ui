import { RideViewNotice } from './RideViewNotice'

export default {
    title: 'Components/RideViewNotice',
    component: RideViewNotice,
    parameters: { layout: 'fullscreen', backgrounds: { default: 'dark' } },
}

export const Default = {
    args: {
        notice: { ts: 1 },
        message: 'Disk full – autosave paused. Free up space before you finish your ride.',
    },
}

export const Prominent = {
    args: {
        notice: { ts: 1 },
        message: 'Slow connection: the video is behind you and may skip ahead. Your ride data is correct.',
        prominent: true,
        dismissAfter: 12000,
    },
}
