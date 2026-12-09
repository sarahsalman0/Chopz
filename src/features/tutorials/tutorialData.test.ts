import { describe, expect, it } from 'vitest'
import { defaultSubstitutionRules } from './defaultSubstitutionRules'
import { Tutorial } from './schema'

const files = import.meta.glob<unknown>('./data/*.json', { eager: true, import: 'default' })

describe('tutorial data files', () => {
  it('finds the tutorial files', () => {
    expect(Object.keys(files)).toContain('./data/front-bangs.json')
  })

  for (const [path, data] of Object.entries(files)) {
    describe(path, () => {
      const tutorial = Tutorial.parse(data)

      it('uses its file name as its id', () => {
        expect(path).toBe(`./data/${tutorial.id}.json`)
      })

      it('has a substitution for every tool except standard shears', () => {
        const rules = [...tutorial.substitution_rules, ...defaultSubstitutionRules.rules]
        const tools = new Set(
          tutorial.steps.flatMap((s) => [s.required_tool, ...s.supporting_tools]),
        )
        for (const tool of tools) {
          if (tool === null || tool === 'haircutting_shears') continue
          expect(
            rules.some((r) => r.missing_tool === tool),
            tool,
          ).toBe(true)
        }
      })

      it('has a full set of steps for each dampness the user can choose', () => {
        for (const choice of ['dry', 'damp'] as const) {
          const steps = tutorial.steps.filter(
            (s) => !s.only_if_cutting || s.only_if_cutting.includes(choice),
          )
          expect(steps.some((s) => s.cutting_technique !== null)).toBe(true)
          expect(steps.at(-1)?.phase).toBe('cross_checking')
        }
      })
    })
  }
})
