import type { SurveyVariable } from './variable'

/** Survey design variables, which no script may impute. */
export function isDesignVariable(variable: SurveyVariable): boolean {
  return (
    ['weight', 'stratum', 'psu'].includes(variable.role) ||
    variable.type === 'weight' ||
    variable.type === 'geographic_code'
  )
}
