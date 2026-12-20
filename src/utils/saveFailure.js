/**
 * Remembers for the running session that the app is not allowed to write its data, so that the user
 * can be told about it (see SaveFailureWarning).
 */
let state
const listeners = new Set()

export const resetSaveFailure = () => {
    state = { failure: null, dismissed: false, rideNoticeClaimed: false }
}
resetSaveFailure()

const notify = () => { [...listeners].forEach(listener => listener()) }

export const subscribeSaveFailure = (listener) => {
    listeners.add(listener)
    return () => { listeners.delete(listener) }
}

/** Only the first failure of a session is kept */
export const reportSaveFailure = (folder) => {
    if (state.failure)
        return
    state.failure = { folder }
    notify()
}

/** @returns {{folder:string}|null} */
export const getSaveFailure = () => state.failure

/** true as long as there is a failure the user has not yet seen and closed the warning for */
export const isSaveWarningPending = () => state.failure !== null && !state.dismissed

export const dismissSaveWarning = () => {
    state.dismissed = true
    notify()
}

/** @returns {boolean} true for the first caller of a session only */
export const claimRideNotice = () => {
    if (state.rideNoticeClaimed)
        return false
    state.rideNoticeClaimed = true
    return true
}
