import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { expect, it } from 'vitest'
import type { CleaningPlan } from '../../src/core'
import { EXEC_LANGUAGES, runScript } from './harness'

it.each(EXEC_LANGUAGES)(
  '%s runs a plan exported by v0.9.0',
  async (language) => {
    const plan = JSON.parse(
      readFileSync(
        join(process.cwd(), 'tests', 'fixtures', 'cleaning-plan-v0.9.0.json'),
        'utf8',
      ),
    ) as CleaningPlan
    const record = (hours_worked: number | null) => ({
      household_id: 'H1',
      employed: 1,
      hours_worked,
      quarterly_farm_sales_total_in_local_currency: 10,
    })
    const result = await runScript(language, {
      plan,
      rows: [40, -1, 81, 99, null].map(record),
    })

    expect(result.ok ? '' : result.error).toBe('')
    expect(result.ok && result.flags.flag_hours_worked_range).toEqual([
      0,
      1,
      1,
      null,
      null,
    ])
  },
)
