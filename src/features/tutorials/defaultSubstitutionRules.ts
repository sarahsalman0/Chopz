import rules from './default-substitution-rules.json'
import { ToolSubstitutionRuleSet } from './schema'

/** Shared FR-04 substitution rules, validated when the module loads. */
export const defaultSubstitutionRules = ToolSubstitutionRuleSet.parse(rules)
