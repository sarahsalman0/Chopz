/**
 * Tutorial data schema, version 1.
 *
 * Every haircut tutorial (hand-authored or Gemini-drafted) and every
 * tool-substitution rule is validated against these schemas before the app
 * uses it (NFR-08: new styles are data, not code).
 *
 * Field names in snake_case match the requirements spec (FR-07) so tutorial
 * JSON reads the same as the spec and the Gemini structured-output prompt.
 */
import { z } from 'zod'

export const TUTORIAL_SCHEMA_VERSION = 1

// ---------------------------------------------------------------------------
// Shared vocabularies
// ---------------------------------------------------------------------------

/** Tools a user can own (FR-03 inventory checklist). */
export const ToolId = z.enum([
  'haircutting_shears',
  'thinning_shears',
  'feather_razor',
  'tail_comb',
  'wide_tooth_comb',
  'sectioning_clips',
  'spray_bottle',
  'hair_elastics',
  'hand_mirror',
])
export type ToolId = z.infer<typeof ToolId>

/** Initial style catalog (FR-02 / FR-07). */
export const StyleId = z.enum([
  'long_layers',
  'butterfly_cut',
  'wolf_cut',
  'curtain_bangs',
  'shag',
  'side_bangs',
  'front_bangs',
  'scene_emo',
  'blunt_lob',
])
export type StyleId = z.infer<typeof StyleId>

/** Length variation, required for shags and optional for fringe styles. */
export const LengthVariant = z.enum(['long', 'medium', 'short'])
export type LengthVariant = z.infer<typeof LengthVariant>

/** Tutorial phases, in the order FR-07 requires them to run. */
export const Phase = z.enum([
  'preparation',
  'sectioning',
  'perimeter',
  'layering',
  'fringe',
  'texturizing',
  'cross_checking',
])
export type Phase = z.infer<typeof Phase>

/**
 * How the hair is cut in a step. FR-07 names blunt, point-cut and slide-cut;
 * thinning and razor cutting are added because the substitution engine
 * (FR-04) has to recognise the steps that need thinning shears or a razor.
 */
export const CuttingTechnique = z.enum(['blunt', 'point_cut', 'slide_cut', 'thinning', 'razor_cut'])
export type CuttingTechnique = z.infer<typeof CuttingTechnique>

/**
 * Direction a section is pulled before cutting. Left and right are always
 * the subject's own left and right, so the value does not change between
 * Self-Cut (mirrored) and Someone Else mode; the UI flips the arrow.
 */
export const OverDirection = z.enum([
  'none',
  'forward',
  'backward',
  'upward',
  'toward_face',
  'away_from_face',
  'subject_left',
  'subject_right',
])
export type OverDirection = z.infer<typeof OverDirection>

export const DampnessState = z.enum(['dry', 'damp', 'wet'])
export type DampnessState = z.infer<typeof DampnessState>

export const CuttingMode = z.enum(['self_cut', 'someone_else'])
export type CuttingMode = z.infer<typeof CuttingMode>

/** Degrees the section is lifted from the head: 0, 45, 90 and 180 are typical. */
export const ElevationAngle = z.number().int().min(0).max(180)

const id = z
  .string()
  .regex(/^[a-z0-9]+(?:[-_][a-z0-9]+)*$/, 'use lowercase letters, digits, - or _')
const text = z.string().trim().min(1)
const nonEmptyList = z.array(text).min(1)
const dampnessList = z
  .array(DampnessState)
  .min(1)
  .refine((states) => new Set(states).size === states.length, 'list each state once')

// ---------------------------------------------------------------------------
// Tutorial step (FR-07 metadata)
// ---------------------------------------------------------------------------

export const TutorialStep = z.object({
  id,
  phase: Phase,
  title: text,
  instruction: text,
  section_name: text,
  /** Main tool for the step; null means hands only (e.g. finger parting). */
  required_tool: ToolId.nullable(),
  /** Other tools the step uses, such as clips while cutting with shears. */
  supporting_tools: z.array(ToolId).default([]),
  /** null for steps that do not cut (preparation, sectioning, checks). */
  cutting_technique: CuttingTechnique.nullable(),
  /** null when the step does not lift a section. */
  elevation_angle: ElevationAngle.nullable(),
  over_direction: OverDirection,
  /**
   * States the hair can be in during this step, e.g. ["damp", "dry"] for a
   * cut that works either way. First entry is the default.
   */
  dampness_state: dampnessList,
  /**
   * The user picks dry or damp for the whole cut. If set, the step only
   * shows for those choices: "dampen the hair" is only_if_cutting ["damp"].
   * The hair can still change state mid-cut (a damp cut is dried before the
   * final check), which is why this is separate from dampness_state.
   * Omitted means the step always shows.
   */
  only_if_cutting: dampnessList.optional(),
  common_mistakes: nonEmptyList,
  verification_criteria: nonEmptyList,
  /** Modes the step applies to. Omitted means both. */
  modes: z.array(CuttingMode).min(1).optional(),
})
export type TutorialStep = z.infer<typeof TutorialStep>

// ---------------------------------------------------------------------------
// Tool-substitution rules (FR-04)
// ---------------------------------------------------------------------------

/**
 * What a rule puts in place of the step's tool fields. Any field left out
 * keeps the original step's value.
 */
export const StepReplacement = z.object({
  required_tool: ToolId.nullable(),
  supporting_tools: z.array(ToolId).optional(),
  cutting_technique: CuttingTechnique.nullable().optional(),
  instruction: text,
  common_mistakes: nonEmptyList.optional(),
  verification_criteria: nonEmptyList.optional(),
})
export type StepReplacement = z.infer<typeof StepReplacement>

/**
 * A rule says: when a step uses `missing_tool` and the user does not own it,
 * rewrite the step with `replacement`.
 *
 * Rules are tried in array order; the engine uses the first rule whose
 * `applies_when` matches and whose replacement tools the user owns. If none
 * fits, the step must not be shown as-is (BR-04).
 */
export const ToolSubstitutionRule = z
  .object({
    id,
    description: text,
    missing_tool: ToolId,
    /** Extra conditions; every listed condition must match. */
    applies_when: z
      .object({
        modes: z.array(CuttingMode).min(1).optional(),
        phases: z.array(Phase).min(1).optional(),
        cutting_techniques: z.array(CuttingTechnique).min(1).optional(),
        styles: z.array(StyleId).min(1).optional(),
      })
      .default({}),
    replacement: StepReplacement,
  })
  .superRefine((rule, ctx) => {
    const { required_tool, supporting_tools = [] } = rule.replacement
    if (required_tool === rule.missing_tool || supporting_tools.includes(rule.missing_tool)) {
      ctx.addIssue({
        code: 'custom',
        path: ['replacement'],
        message: `replacement still uses the missing tool "${rule.missing_tool}"`,
      })
    }
  })
export type ToolSubstitutionRule = z.infer<typeof ToolSubstitutionRule>

export const ToolSubstitutionRuleSet = z
  .object({
    schema_version: z.literal(TUTORIAL_SCHEMA_VERSION),
    rules: z.array(ToolSubstitutionRule),
  })
  .superRefine((set, ctx) => {
    addDuplicateIdIssues(set.rules, ['rules'], ctx)
  })
export type ToolSubstitutionRuleSet = z.infer<typeof ToolSubstitutionRuleSet>

// ---------------------------------------------------------------------------
// Tutorial
// ---------------------------------------------------------------------------

export const Tutorial = z
  .object({
    schema_version: z.literal(TUTORIAL_SCHEMA_VERSION),
    id,
    style: StyleId,
    length_variant: LengthVariant.optional(),
    title: text,
    summary: text.optional(),
    steps: z.array(TutorialStep).min(1),
    /** Style-specific rules, tried before the shared rule set. */
    substitution_rules: z.array(ToolSubstitutionRule).default([]),
  })
  .superRefine((tutorial, ctx) => {
    if (tutorial.style === 'shag' && !tutorial.length_variant) {
      ctx.addIssue({
        code: 'custom',
        path: ['length_variant'],
        message: 'shag tutorials need a length_variant (long, medium or short)',
      })
    }

    addDuplicateIdIssues(tutorial.steps, ['steps'], ctx)
    addDuplicateIdIssues(tutorial.substitution_rules, ['substitution_rules'], ctx)

    const order = Phase.options
    tutorial.steps.forEach((step, i) => {
      if (i === 0) return
      const prev = tutorial.steps[i - 1]
      if (order.indexOf(step.phase) < order.indexOf(prev.phase)) {
        ctx.addIssue({
          code: 'custom',
          path: ['steps', i, 'phase'],
          message: `phase "${step.phase}" comes before "${prev.phase}"; steps must follow the FR-07 phase order`,
        })
      }
    })
  })
export type Tutorial = z.infer<typeof Tutorial>
/** Shape before defaults are applied, e.g. for hand-written JSON. */
export type TutorialInput = z.input<typeof Tutorial>

function addDuplicateIdIssues(
  items: readonly { id: string }[],
  path: (string | number)[],
  ctx: z.RefinementCtx,
) {
  const seen = new Set<string>()
  items.forEach((item, i) => {
    if (seen.has(item.id)) {
      ctx.addIssue({
        code: 'custom',
        path: [...path, i, 'id'],
        message: `duplicate id "${item.id}"`,
      })
    }
    seen.add(item.id)
  })
}
