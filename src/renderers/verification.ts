// The one record of what has been run, and in what. To enter the owner's SPSS
// or Stata results, change that entry (status `checked_with_kit`, version,
// date) and the table in docs/renderer-support-matrix.md; a test holds the two
// together.
import type { TargetLanguage } from '../core'

export type VerificationStatus =
  /** Generated checks are executed by `npm run test:exec`. */
  | 'executed_by_tests'
  /** Run in PSPP only, which is not IBM SPSS. */
  | 'pspp_only'
  /** Run by a person with the kit in `verification/`. */
  | 'checked_with_kit'
  | 'not_run'

export interface Verification {
  status: VerificationStatus
  /** What it was run in, with versions. */
  version?: string
  /** Date of that run, from the git history. */
  date?: string
}

export const VERIFICATION: Record<TargetLanguage, Verification> = {
  spss18: {
    status: 'pspp_only',
    version: 'GNU PSPP 2.0.0',
    date: '2027-01-01',
  },
  stata14: { status: 'not_run' },
  r: {
    status: 'executed_by_tests',
    version:
      'R 4.3.3, dplyr 1.1.4, haven 2.5.4, labelled 2.12.0, mice 3.16.0',
    date: '2027-01-01',
  },
  python: {
    status: 'executed_by_tests',
    version: 'Python 3.13, numpy 2.5.3, pandas 3.0.5, scikit-learn 1.10.0',
    date: '2027-01-01',
  },
}
