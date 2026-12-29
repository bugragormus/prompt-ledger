import { z } from 'zod';

export const ThinkingLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'XHIGH', 'MINIMAL']);
export type ThinkingLevel = z.infer<typeof ThinkingLevelSchema>;

export const ValidThinkingLevelSchema = z.enum(['LOW', 'MEDIUM', 'HIGH', 'XHIGH']);
export type ValidThinkingLevel = z.infer<typeof ValidThinkingLevelSchema>;

export const FeatureStatusSchema = z.enum(['draft', 'testing', 'production', 'deprecated']);
export type FeatureStatus = z.infer<typeof FeatureStatusSchema>;

export const RoleTypeSchema = z.enum([
  'planner',
  'worker',
  'deep_job',
  'router',
  'classifier',
  'custom',
]);
export type RoleType = z.infer<typeof RoleTypeSchema>;

export const GuardrailStatusSchema = z.enum(['pass', 'fail', 'skip', 'pending']);
export type GuardrailStatus = z.infer<typeof GuardrailStatusSchema>;

export const GuardrailSeveritySchema = z.enum(['critical', 'warning', 'info']);
export type GuardrailSeverity = z.infer<typeof GuardrailSeveritySchema>;

export const GuardrailCategorySchema = z.enum([
  'http400',
  'caching',
  'structured_output',
  'tools',
  'cost',
  'custom',
]);
export type GuardrailCategory = z.infer<typeof GuardrailCategorySchema>;

export const EvalStatusSchema = z.enum(['untested', 'pass', 'fail']);
export type EvalStatus = z.infer<typeof EvalStatusSchema>;

export const ModelSpecSchema = z.object({
  id: z.string(),
  provider: z.string(),
  displayName: z.string(),
  roleHint: RoleTypeSchema,
  defaultThinking: ValidThinkingLevelSchema,
  supportedThinkingLevels: z.array(ValidThinkingLevelSchema),
  maxContextTokens: z.number().int().positive(),
  maxOutputTokens: z.number().int().positive(),
  inputPrice1m: z.number().nonnegative(),
  outputPrice1m: z.number().nonnegative(),
  cachedInputPrice1m: z.number().nonnegative().nullable(),
  cacheMinTokens: z.number().int().positive().nullable(),
  notesEn: z.string(),
  notesTr: z.string(),
  isCustom: z.boolean().optional(),
});
export type ModelSpec = z.infer<typeof ModelSpecSchema>;

export const PromptVersionSchema = z.object({
  id: z.string(),
  featureCardId: z.string(),
  versionNumber: z.number().int().positive(),
  label: z.string().min(1),
  systemPrompt: z.string(),
  userTemplate: z.string(),
  changeNote: z.string(),
  isActive: z.boolean(),
  evalStatus: EvalStatusSchema.default('untested'),
  evalScore: z.number().int().min(0).max(100).nullable().default(null),
  evalNote: z.string().default(''),
  createdAt: z.string(),
});
export type PromptVersion = z.infer<typeof PromptVersionSchema>;

export const GuardrailTemplateSchema = z.object({
  id: z.string(),
  category: GuardrailCategorySchema,
  severity: GuardrailSeveritySchema,
  titleEn: z.string(),
  titleTr: z.string(),
  descriptionEn: z.string(),
  descriptionTr: z.string(),
  appliesToModels: z.array(z.string()),
});
export type GuardrailTemplate = z.infer<typeof GuardrailTemplateSchema>;

export const FeatureGuardrailSchema = z.object({
  id: z.string(),
  featureCardId: z.string(),
  templateId: z.string().nullable(),
  customTitle: z.string().nullable(),
  status: GuardrailStatusSchema,
  note: z.string(),
  checkedAt: z.string().nullable(),
});
export type FeatureGuardrail = z.infer<typeof FeatureGuardrailSchema>;

export const FeatureCardSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  modelId: z.string(),
  name: z.string().min(1),
  slug: z.string().min(1),
  roleType: RoleTypeSchema,
  thinkingLevel: ThinkingLevelSchema,
  usesThinkingBudget: z.boolean().default(false),
  status: FeatureStatusSchema,
  cacheEnabled: z.boolean(),
  structuredOutput: z.boolean(),
  storeEnabled: z.boolean(),
  usesParallelTools: z.boolean(),
  usesContinuation: z.boolean().default(false),
  avgInputTokens: z.number().int().nonnegative(),
  avgOutputTokens: z.number().int().nonnegative(),
  monthlyRequests: z.number().int().nonnegative(),
  cacheHitRate: z.number().min(0).max(1),
  ownerName: z.string(),
  notes: z.string(),
  updatedAt: z.string(),
});
export type FeatureCard = z.infer<typeof FeatureCardSchema>;

export const ProjectSchema = z.object({
  id: z.string(),
  name: z.string().min(1),
  slug: z.string().min(1),
  description: z.string(),
  tags: z.array(z.string()),
  isDemo: z.boolean(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type Project = z.infer<typeof ProjectSchema>;

export const WorkspaceDataSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  projects: z.array(ProjectSchema),
  cards: z.array(FeatureCardSchema),
  prompts: z.array(PromptVersionSchema),
  guardrails: z.array(FeatureGuardrailSchema),
  customModels: z.array(ModelSpecSchema).default([]),
});
export type WorkspaceData = z.infer<typeof WorkspaceDataSchema>;
