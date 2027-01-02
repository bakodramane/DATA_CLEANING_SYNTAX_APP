import { useState } from 'react'
import type { ConditionProblem, SurveyVariable } from '../../core'
import { useI18n } from '../../i18n/useI18n'
import type { RuleDraft, RuleSaveProblem } from '../state/decisions'
import {
  emptyComparisonDraft,
  type ComparisonDraft,
} from '../state/comparisonDraft'
import { checkRuleCondition } from '../state/recordChecks'
import type { ResolvedRule } from '../state/workflowTypes'
import { HelpText } from './HelpText'

export interface ComparisonActions {
  setDraft: (draft: ComparisonDraft) => void
  save: (values: RuleDraft, editingId?: string) => RuleSaveProblem[]
  remove: (ruleId: string) => void
  select: (ruleId: string, selected: boolean) => void
}

interface ComparisonRulesProps extends ComparisonActions {
  /** Held above, so that a half-filled rule is kept. */
  draft: ComparisonDraft
  rules: ResolvedRule[]
  variables: SurveyVariable[]
}

/** Rules the analyst writes to compare variables. They only ever flag. */
export function ComparisonRules({
  draft,
  rules,
  variables,
  setDraft,
  save,
  remove,
  select,
}: ComparisonRulesProps) {
  const { t } = useI18n()
  const { values, editingId } = draft
  const [problems, setProblems] = useState<RuleSaveProblem[]>([])
  const live = values.condition.trim()
    ? checkRuleCondition(values.condition, variables)
    : undefined
  const explain = ({ code, variable = '' }: ConditionProblem) =>
    t(`ruleForm.problem.${code}`, { variable })

  const update = (field: keyof RuleDraft, value: string) => {
    setProblems([])
    setDraft({ editingId, values: { ...values, [field]: value } })
  }

  const clear = () => {
    setProblems([])
    setDraft(emptyComparisonDraft())
  }

  const submit = () => {
    const found = save(values, editingId)

    if (found.length === 0) {
      clear()
    } else {
      setProblems(found)
    }
  }

  return (
    <section className="comparison-rules" aria-labelledby="comparison-title">
      <h3 id="comparison-title">{t('ruleForm.title')}</h3>
      <HelpText>{t('ruleForm.help')}</HelpText>

      {rules.length > 0 ? (
        <ul className="comparison-list">
          {rules.map(({ rule, problem }) => (
            <li className="rule-option" key={rule.id}>
              <label>
                <input
                  type="checkbox"
                  checked={rule.selected}
                  onChange={(event) => select(rule.id, event.target.checked)}
                />
                <span>
                  <strong>{rule.name}</strong>
                  <small>
                    <code>{rule.condition}</code>
                  </small>
                  <small>{rule.reason}</small>
                  <small>
                    {t(
                      rule.selected
                        ? 'ruleForm.selected'
                        : 'ruleForm.deselected',
                    )}
                  </small>
                  {problem ? (
                    <small className="inline-warning">
                      {t('ruleForm.notApplicable')} {explain(problem)}
                    </small>
                  ) : null}
                </span>
              </label>
              <div className="action-row">
                <button
                  className="secondary-button"
                  type="button"
                  aria-label={t('ruleForm.editRule', { name: rule.name })}
                  onClick={() => {
                    setProblems([])
                    setDraft({
                      editingId: rule.id,
                      values: {
                        name: rule.name,
                        condition: rule.condition,
                        reason: rule.reason,
                      },
                    })
                    document.getElementById('comparison-name')?.focus()
                  }}
                >
                  {t('common.edit')}
                </button>
                <button
                  className="secondary-button"
                  type="button"
                  aria-label={t('ruleForm.removeRule', { name: rule.name })}
                  onClick={() => {
                    if (editingId === rule.id) {
                      clear()
                    }
                    // The button disappears: keep focus on the form.
                    document.getElementById('comparison-name')?.focus()
                    remove(rule.id)
                  }}
                >
                  {t('common.remove')}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="empty-state">{t('ruleForm.none')}</p>
      )}

      <form
        noValidate
        onSubmit={(event) => {
          event.preventDefault()
          submit()
        }}
      >
        <div className="form-grid">
          <label className="wide-field">
            <span>{t('ruleForm.name')}</span>
            <input
              id="comparison-name"
              type="text"
              maxLength={200}
              value={values.name}
              onChange={(event) => update('name', event.target.value)}
            />
          </label>
          <label className="wide-field">
            <span>{t('ruleForm.condition')}</span>
            <input
              type="text"
              maxLength={2000}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              aria-describedby="comparison-examples comparison-check"
              aria-invalid={live ? !live.ok : undefined}
              value={values.condition}
              onChange={(event) => update('condition', event.target.value)}
            />
          </label>
        </div>
        <p className="small-note" id="comparison-examples">
          {t('ruleForm.examples')}{' '}
          <code>harvested_area_ha &gt; planted_area_ha</code>,{' '}
          <code>age &lt; 15 and marital_status == 2</code>,{' '}
          <code>missing(crop_code) and harvested_area_ha &gt; 0</code>
        </p>
        <p id="comparison-check" aria-live="polite">
          {live ? (
            <span className={live.ok ? undefined : 'inline-warning'}>
              {live.ok ? t('ruleForm.runnable') : explain(live.problem)}
            </span>
          ) : null}
        </p>
        <div className="form-grid">
          <label className="wide-field">
            <span>{t('ruleForm.reason')}</span>
            <textarea
              rows={2}
              maxLength={2000}
              value={values.reason}
              onChange={(event) => update('reason', event.target.value)}
            />
          </label>
        </div>
        {problems.length > 0 ? (
          <ul className="inline-warning" role="alert">
            {problems.map((problem) => (
              <li key={problem.code}>
                {problem.code === 'condition'
                  ? `${t('ruleForm.notAccepted')} ${explain(problem.problem)}`
                  : t(`ruleForm.${problem.code}`)}
              </li>
            ))}
          </ul>
        ) : null}
        <div className="action-row">
          <button className="primary-button" type="submit">
            {t(editingId ? 'ruleForm.update' : 'ruleForm.add')}
          </button>
          {editingId ? (
            <button className="secondary-button" type="button" onClick={clear}>
              {t('ruleForm.cancel')}
            </button>
          ) : null}
        </div>
      </form>
    </section>
  )
}
