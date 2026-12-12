import { describe, expect, it } from 'vitest'
import { defaultSubstitutionRules } from './defaultSubstitutionRules'
import { Tutorial, ToolSubstitutionRule, type TutorialInput } from './schema'

const frontBangs = (): TutorialInput => ({
  schema_version: 1,
  id: 'front-bangs',
  style: 'front_bangs',
  title: 'Front Bangs',
  steps: [
    {
      id: 'dampen',
      phase: 'preparation',
      title: 'Dampen the fringe area',
      instruction: 'Mist the front section until damp, but not dripping.',
      section_name: 'Fringe triangle',
      required_tool: 'spray_bottle',
      cutting_technique: null,
      elevation_angle: null,
      over_direction: 'none',
      dampness_state: ['damp'],
      common_mistakes: ['Soaking the hair, which hides shrinkage'],
      verification_criteria: ['Hair is evenly damp from root to tip'],
    },
    {
      id: 'part-triangle',
      phase: 'sectioning',
      title: 'Part the fringe triangle',
      instruction:
        'Part a triangle from the crown point to each outer brow. (The wider the section, the thicker the bangs will be!)',
      section_name: 'Fringe triangle',
      required_tool: 'tail_comb',
      supporting_tools: ['sectioning_clips'],
      cutting_technique: null,
      elevation_angle: null,
      over_direction: 'none',
      dampness_state: ['damp', 'dry'],
      common_mistakes: ['Making the triangle too deep'],
      verification_criteria: ['Triangle edges line up with the outer brows'],
    },
    {
      id: 'cut-baseline',
      phase: 'fringe',
      title: 'Cut the baseline',
      instruction: 'Comb straight down and cut 2 cm below the target length.',
      section_name: 'Fringe triangle',
      required_tool: 'haircutting_shears',
      cutting_technique: 'blunt',
      elevation_angle: 0,
      over_direction: 'none',
      dampness_state: ['damp', 'dry'],
      common_mistakes: ['Pulling the hair tight, so it springs up shorter'],
      verification_criteria: ['Line sits level across both brows'],
    },
  ],
})

const issuePaths = (input: unknown) => {
  const result = Tutorial.safeParse(input)
  return result.success ? [] : result.error.issues.map((i) => i.path.join('.'))
}

describe('Tutorial schema', () => {
  it('accepts a valid tutorial and fills defaults', () => {
    const tutorial = Tutorial.parse(frontBangs())
    expect(tutorial.steps[0].supporting_tools).toEqual([])
    expect(tutorial.substitution_rules).toEqual([])
  })

  it('requires every FR-07 step field', () => {
    const fields = [
      'section_name',
      'required_tool',
      'cutting_technique',
      'elevation_angle',
      'over_direction',
      'dampness_state',
      'common_mistakes',
      'verification_criteria',
    ] as const
    for (const field of fields) {
      const input = frontBangs()
      delete (input.steps[2] as Record<string, unknown>)[field]
      expect(issuePaths(input)).toContain(`steps.2.${field}`)
    }
  })

  it('rejects empty mistake and verification lists', () => {
    const input = frontBangs()
    input.steps[2].common_mistakes = []
    input.steps[2].verification_criteria = []
    expect(issuePaths(input)).toEqual(['steps.2.common_mistakes', 'steps.2.verification_criteria'])
  })

  it('rejects unknown tools and techniques', () => {
    const input = frontBangs() as unknown as { steps: Record<string, unknown>[] }
    input.steps[2].required_tool = 'clippers'
    input.steps[2].cutting_technique = 'chop'
    expect(issuePaths(input)).toEqual(['steps.2.required_tool', 'steps.2.cutting_technique'])
  })

  it('limits elevation to whole degrees from 0 to 180', () => {
    for (const bad of [-1, 181, 45.5]) {
      const input = frontBangs()
      input.steps[2].elevation_angle = bad
      expect(issuePaths(input)).toEqual(['steps.2.elevation_angle'])
    }
  })

  it('lets a step work damp or dry', () => {
    const tutorial = Tutorial.parse(frontBangs())
    expect(tutorial.steps[2].dampness_state).toEqual(['damp', 'dry'])
    const dryOnly = frontBangs()
    dryOnly.steps[2].dampness_state = ['dry']
    expect(issuePaths(dryOnly)).toEqual([])
  })

  it('rejects empty or repeated dampness states', () => {
    for (const bad of [[], ['damp', 'damp'], 'damp']) {
      const input = frontBangs() as unknown as { steps: Record<string, unknown>[] }
      input.steps[2].dampness_state = bad
      expect(issuePaths(input)).toEqual(['steps.2.dampness_state'])
    }
  })

  it('can limit a step to one dampness choice', () => {
    const input = frontBangs()
    input.steps[0].only_if_cutting = ['damp']
    expect(Tutorial.parse(input).steps[0].only_if_cutting).toEqual(['damp'])
    input.steps[0].only_if_cutting = []
    expect(issuePaths(input)).toEqual(['steps.0.only_if_cutting'])
  })

  it('rejects steps out of phase order', () => {
    const input = frontBangs()
    input.steps.reverse()
    expect(issuePaths(input)).toEqual(['steps.1.phase', 'steps.2.phase'])
  })

  it('rejects duplicate step ids', () => {
    const input = frontBangs()
    input.steps[1].id = 'dampen'
    expect(issuePaths(input)).toEqual(['steps.1.id'])
  })

  it('requires a length variant for shags', () => {
    const input = { ...frontBangs(), style: 'shag' as const }
    expect(issuePaths(input)).toEqual(['length_variant'])
    expect(issuePaths({ ...input, length_variant: 'medium' })).toEqual([])
  })

  it('rejects other schema versions', () => {
    expect(issuePaths({ ...frontBangs(), schema_version: 2 })).toEqual(['schema_version'])
  })
})

describe('Tool substitution rules', () => {
  it('ships valid default rules covering the FR-04 cases and prep tools', () => {
    const missing = new Set(defaultSubstitutionRules.rules.map((r) => r.missing_tool))
    expect(missing).toEqual(
      new Set([
        'thinning_shears',
        'feather_razor',
        'sectioning_clips',
        'tail_comb',
        'wide_tooth_comb',
        'spray_bottle',
      ]),
    )
  })

  it('rejects a replacement that uses the missing tool', () => {
    const result = ToolSubstitutionRule.safeParse({
      id: 'bad',
      description: 'swaps clips for clips',
      missing_tool: 'sectioning_clips',
      replacement: {
        required_tool: 'haircutting_shears',
        supporting_tools: ['sectioning_clips'],
        instruction: 'Clip it.',
      },
    })
    expect(result.success).toBe(false)
  })

  it('defaults applies_when to always', () => {
    const rule = ToolSubstitutionRule.parse({
      id: 'ok',
      description: 'finger parting',
      missing_tool: 'tail_comb',
      replacement: { required_tool: null, instruction: 'Part with a fingertip.' },
    })
    expect(rule.applies_when).toEqual({})
  })
})
