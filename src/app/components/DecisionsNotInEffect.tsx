import { translateBlockedRuleReason, translateRuleLabel } from '../../i18n'
import { useI18n } from '../../i18n/useI18n'
import { loadDefaultRules } from '../../rules'
import type { OverrideNotInEffect } from '../state/decisions'
import type { RemovedDecision, RuleDecision } from '../state/workflowTypes'

interface DecisionsNotInEffectProps {
  blocked: OverrideNotInEffect[]
  removed: RemovedDecision[]
}

interface Row {
  key: string
  variableName: string
  rule: string
  decision: RuleDecision
  reason: string
}

export function DecisionsNotInEffect({
  blocked,
  removed,
}: DecisionsNotInEffectProps) {
  const { language, t } = useI18n()

  if (blocked.length === 0 && removed.length === 0) {
    return null
  }

  const rules = new Map(loadDefaultRules().map((rule) => [rule.id, rule]))
  const groups: Array<[string, Row[]]> = [
    [
      t('notInEffect.blockedHelp'),
      blocked.map((entry) => ({
        key: `${entry.variableId}|${entry.rule.id}`,
        variableName: entry.variableName,
        rule: translateRuleLabel(language, entry.rule),
        decision: entry.decision,
        reason: translateBlockedRuleReason(language, entry.reason),
      })),
    ],
    [
      t('notInEffect.removedHelp'),
      removed.map((entry) => {
        const rule = rules.get(entry.ruleId)

        return {
          key: `${entry.variableId}|${entry.ruleId}`,
          variableName: entry.variableName,
          rule: rule ? translateRuleLabel(language, rule) : entry.ruleId,
          decision: entry.decision,
          reason: t('notInEffect.removedReason'),
        }
      }),
    ],
  ]

  return (
    <section className="decision-list" aria-label={t('notInEffect.title')}>
      <h3>{t('notInEffect.title')}</h3>
      {groups.map(([help, rows]) =>
        rows.length > 0 ? (
          <div className="table-scroll" key={help}>
            <p>{help}</p>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('table.variable')}</th>
                  <th scope="col">{t('table.rule')}</th>
                  <th scope="col">{t('table.decision')}</th>
                  <th scope="col">{t('table.reason')}</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.key}>
                    <td>
                      <code>{row.variableName}</code>
                    </td>
                    <td>{row.rule}</td>
                    <td>{t(`value.${row.decision}`)}</td>
                    <td>{row.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null,
      )}
    </section>
  )
}
