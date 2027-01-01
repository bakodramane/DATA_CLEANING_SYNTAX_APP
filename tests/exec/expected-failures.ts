// The only tolerated execution failures and differences. Each names the fault that causes it
// (docs/baseline.md). A listed script that runs, or that fails with another
// message, fails the run: remove or update the entry when the fault is fixed.
// This list must be empty when work package 1 closes.

export interface ExpectedFailure {
  dictionary: string
  language: 'r' | 'python'
  presets: string[]
  fault: string
  error: RegExp
}

// Empty since the condition model: every demo script runs.
export const expectedFailures: ExpectedFailure[] = []

/** Flags that R and Python give differently. Empty since the flag rule. */
export interface ExpectedDifference {
  dictionary: string
  presets: string[]
  flags: string[]
  fault: string
  owner: string
}

export const expectedDifferences: ExpectedDifference[] = []
