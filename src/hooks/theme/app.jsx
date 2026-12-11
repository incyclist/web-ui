import { useAppState } from "incyclist-services"
import AppTheme, { newUITheme } from "../../theme"
import { redesignTheme } from "../../themes/redesign"

AppTheme.add('newUI', newUITheme)
AppTheme.add('redesign', redesignTheme)

/**
 * Whether the redesigned UI is switched on (feature toggle NEW_UI).
 *
 * Also selects the matching theme, so that a component rendering a new view never gets the
 * values of the old one.
 */
export const useNewUI = () => {
    const enabled = Boolean(useAppState().hasFeature('NEW_UI'))
    AppTheme.select(enabled ? 'redesign' : 'newUI')
    return enabled
}

export const useInitAppTheme = ()=> { 
    useNewUI()
}
