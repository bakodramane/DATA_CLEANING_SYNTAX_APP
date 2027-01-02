import type { OverrideNotInEffect } from '../state/decisions'
import type {
  DecisionReviewItem,
  RemovedDecision,
} from '../state/workflowTypes'
import { DecisionsNotInEffect } from './DecisionsNotInEffect'
import {
  METHODOLOGY_PRESETS,
  getMethodologyPresetDefinition,
  type MethodologyPresetId,
} from '../../rules'
import {
  translateBlockedRuleReason,
  translateRuleDescription,
  translateRuleLabel,
  translateRuleRationale,
  translateRuleWarning,
} from '../../i18n'
import { useI18n } from '../../i18n/useI18n'
import { HelpText } from './HelpText'
import type { ReactNode } from 'react'

interface RuleReviewStepProps {
  items: DecisionReviewItem[]
  notInEffect: OverrideNotInEffect[]
  removedDecisions: RemovedDecision[]
  comparisonRules: ReactNode
  methodologyPreset: MethodologyPresetId
  onSelectMethodologyPreset: (methodologyPreset: MethodologyPresetId) => void
  onToggleRule: (variableId: string, ruleId: string, selected: boolean) => void
  onClearDecision: (variableId: string, ruleId: string) => void
}

export function RuleReviewStep({
  items,
  notInEffect,
  removedDecisions,
  comparisonRules,
  methodologyPreset,
  onSelectMethodologyPreset,
  onToggleRule,
  onClearDecision,
}: RuleReviewStepProps) {
  const { language, t } = useI18n()

  return (
    <div className="step-content">
      <div className="step-heading">
        <p className="eyebrow">{t('workflow.step', { number: 4 })}</p>
        <h2>{t('rules.title')}</h2>
        <HelpText>{t('rules.help')}</HelpText>
      </div>

      <fieldset className="preset-selector">
        <legend>{t('presets.title')}</legend>
        <HelpText>{t('presets.help')}</HelpText>
        <div className="preset-grid">
          {METHODOLOGY_PRESETS.map((preset) => {
            const definition = getMethodologyPresetDefinition(preset)

            return (
              <label className="preset-option" key={preset}>
                <input
                  type="radio"
                  name="methodology-preset"
                  value={preset}
                  checked={methodologyPreset === preset}
                  onChange={() => onSelectMethodologyPreset(preset)}
                />
                <span>
                  <strong>{t(`preset.${preset}.name`)}</strong>
                  <small>{t(`preset.${preset}.description`)}</small>
                  <small>
                    <b>{t('presets.useCase')}:</b>{' '}
                    {t(`preset.${preset}.useCase`)}
                  </small>
                  <small>
                    <b>{t('presets.includes')}:</b>{' '}
                    {definition.includedFamilies
                      .map((family) => t(`ruleFamily.${family}`))
                      .join(', ')}
                  </small>
                  <small>
                    <b>{t('presets.excludes')}:</b>{' '}
                    {definition.excludedFamilies
                      .map((family) => t(`ruleFamily.${family}`))
                      .join(', ')}
                  </small>
                  <small className="inline-warning">
                    {t(`preset.${preset}.caution`)}
                  </small>
                </span>
              </label>
            )
          })}
        </div>
      </fieldset>

      <DecisionsNotInEffect blocked={notInEffect} removed={removedDecisions} />

      {items.length > 0 ? comparisonRules : null}

      {items.length === 0 ? (
        <p className="empty-state">{t('rules.empty')}</p>
      ) : (
        <div className="rule-review-list">
          {items.map((item) => (
            <section className="rule-group" key={item.variableId}>
              <div className="rule-group-heading">
                <h3>
                  <code>{item.variable.name}</code>
                </h3>
                <span>
                  {t('rules.groupSummary', {
                    recommended: item.recommendedRules.length,
                    blocked: item.blockedRules.length,
                  })}
                </span>
              </div>

              <div className="rule-grid">
                {item.recommendedRules.map((rule) => {
                  const inputId = `rule-${item.variableId}-${rule.id}`
                  const decision = item.decisions[rule.id]
                  const checked = item.selectedRuleIds.includes(rule.id)

                  return (
                    <div className="rule-option" key={rule.id}>
                      <label>
                        <input
                          id={inputId}
                          type="checkbox"
                          aria-describedby={`${inputId}-source`}
                          checked={checked}
                          onChange={(event) =>
                            onToggleRule(
                              item.variableId,
                              rule.id,
                              event.target.checked,
                            )
                          }
                        />
                        <span>
                          <strong>{translateRuleLabel(language, rule)}</strong>
                          <small>
                            {translateRuleDescription(language, rule)}
                          </small>
                          <small>
                            {translateRuleRationale(language, rule)}
                          </small>
                          <small>
                            {t('common.citations')}:{' '}
                            {rule.citationKeys.join(', ')}
                          </small>
                          {rule.requiresReview ? (
                            <small className="review-needed">
                              {t('rules.userReviewNeeded')}
                            </small>
                          ) : null}
                          {rule.warnings && rule.warnings.length > 0 ? (
                            <span className="method-warning-group">
                              <small>{t('rules.methodWarnings')}</small>
                              {rule.warnings.map((warning) => (
                                <small
                                  className="inline-warning"
                                  key={warning.code}
                                >
                                  {translateRuleWarning(
                                    language,
                                    rule,
                                    warning,
                                  )}
                                </small>
                              ))}
                            </span>
                          ) : null}
                        </span>
                      </label>
                      <div className="decision-state">
                        <span
                          id={`${inputId}-source`}
                          data-decided={Boolean(decision)}
                        >
                          {t(
                            `decision.${decision ? 'fromAnalyst' : 'fromPreset'}.${checked ? 'selected' : 'deselected'}`,
                          )}
                        </span>
                        {decision ? (
                          <button
                            className="secondary-button"
                            type="button"
                            aria-label={t('decision.resetFor', {
                              rule: translateRuleLabel(language, rule),
                              variable: item.variable.name,
                            })}
                            onClick={() => {
                              // The button disappears: keep focus on the rule.
                              document.getElementById(inputId)?.focus()
                              onClearDecision(item.variableId, rule.id)
                            }}
                          >
                            {t('decision.reset')}
                          </button>
                        ) : null}
                      </div>
                    </div>
                  )
                })}
              </div>

              {item.selectedRuleIds.length === 0 ? (
                <p className="empty-state">{t('rules.noneSelected')}</p>
              ) : null}

              {item.blockedRules.length > 0 ? (
                <details className="blocked-rules">
                  <summary>{t('rules.viewBlocked')}</summary>
                  <ul>
                    {item.blockedRules.map((blockedRule) => (
                      <li key={`${blockedRule.rule.id}-${blockedRule.code}`}>
                        <strong>
                          {translateRuleLabel(language, blockedRule.rule)}:
                        </strong>{' '}
                        {translateBlockedRuleReason(language, blockedRule)}
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                <p className="small-note">{t('rules.noBlocked')}</p>
              )}
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
