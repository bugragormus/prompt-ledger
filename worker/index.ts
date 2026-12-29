import { Hono } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { z } from 'zod';
import {
  OAUTH_STATE_COOKIE_NAME,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE,
  randomStateToken,
  signSessionToken,
  verifySessionToken,
} from './auth';
import type { Env, SessionUser } from './types';

type AppContext = {
  Bindings: Env;
  Variables: {
    user: SessionUser | null;
  };
};

const app = new Hono<AppContext>();

const CreateProjectBody = z.object({
  id: z.string().min(1).max(64).optional(),
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(120),
  description: z.string().max(1000).default(''),
  tags: z.array(z.string().max(40)).max(12).default([]),
});

const CreateCardBody = z.object({
  id: z.string().min(1).max(64).optional(),
  modelId: z.string().min(1).max(80),
  name: z.string().min(1).max(120),
  slug: z.string().min(1).max(120),
  roleType: z.enum(['planner', 'worker', 'deep_job', 'router', 'classifier', 'custom']).default('worker'),
  thinkingLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'XHIGH', 'MINIMAL']).default('HIGH'),
  avgInputTokens: z.number().int().min(0).default(4000),
  avgOutputTokens: z.number().int().min(0).default(1000),
  monthlyRequests: z.number().int().min(0).default(10000),
  ownerName: z.string().max(80).default(''),
});

const PatchCardBody = z.object({
  modelId: z.string().min(1).max(80).optional(),
  name: z.string().min(1).max(120).optional(),
  roleType: z.enum(['planner', 'worker', 'deep_job', 'router', 'classifier', 'custom']).optional(),
  thinkingLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'XHIGH', 'MINIMAL']).optional(),
  usesThinkingBudget: z.boolean().optional(),
  status: z.enum(['draft', 'testing', 'production', 'deprecated']).optional(),
  cacheEnabled: z.boolean().optional(),
  structuredOutput: z.boolean().optional(),
  storeEnabled: z.boolean().optional(),
  usesParallelTools: z.boolean().optional(),
  usesContinuation: z.boolean().optional(),
  avgInputTokens: z.number().int().min(0).optional(),
  avgOutputTokens: z.number().int().min(0).optional(),
  monthlyRequests: z.number().int().min(0).optional(),
  cacheHitRate: z.number().min(0).max(1).optional(),
  notes: z.string().max(4000).optional(),
});

const CreatePromptBody = z.object({
  label: z.string().min(1).max(80),
  systemPrompt: z.string().max(50000),
  userTemplate: z.string().max(20000).default(''),
  changeNote: z.string().max(500).default(''),
  activate: z.boolean().default(true),
  evalStatus: z.enum(['untested', 'pass', 'fail']).default('untested'),
  evalScore: z.number().int().min(0).max(100).nullable().default(null),
  evalNote: z.string().max(500).default(''),
});

const PatchPromptEvalBody = z.object({
  evalStatus: z.enum(['untested', 'pass', 'fail']),
  evalScore: z.number().int().min(0).max(100).nullable().optional(),
  evalNote: z.string().max(500).optional(),
});

const CreateModelBody = z.object({
  id: z.string().min(2).max(80).regex(/^[a-z0-9._-]+$/i),
  provider: z.string().min(1).max(40),
  displayName: z.string().min(1).max(80),
  inputPrice1m: z.number().min(0).max(10000),
  outputPrice1m: z.number().min(0).max(10000),
  maxContextTokens: z.number().int().positive().default(128000),
});

const PatchGuardrailBody = z.object({
  status: z.enum(['pass', 'fail', 'skip', 'pending']),
  note: z.string().max(500).optional(),
});

const CreateGuardrailBody = z.object({
  customTitle: z.string().min(1).max(200),
});

const ImportWorkspaceBody = z.object({
  projects: z.array(
    z.object({
      id: z.string().min(1).max(80),
      name: z.string().min(1).max(120),
      slug: z.string().min(1).max(120),
      description: z.string().max(1000),
      tags: z.array(z.string().max(40)).max(20),
    }),
  ).max(50),
  cards: z.array(
    z.object({
      id: z.string().min(1).max(80),
      projectId: z.string().min(1).max(80),
      modelId: z.string().min(1).max(80),
      name: z.string().min(1).max(120),
      slug: z.string().min(1).max(120),
      roleType: z.enum(['planner', 'worker', 'deep_job', 'router', 'classifier', 'custom']),
      thinkingLevel: z.enum(['LOW', 'MEDIUM', 'HIGH', 'XHIGH', 'MINIMAL']),
      usesThinkingBudget: z.boolean().default(false),
      status: z.enum(['draft', 'testing', 'production', 'deprecated']),
      cacheEnabled: z.boolean(),
      structuredOutput: z.boolean(),
      storeEnabled: z.boolean(),
      usesParallelTools: z.boolean(),
      usesContinuation: z.boolean().default(false),
      avgInputTokens: z.number().int().min(0),
      avgOutputTokens: z.number().int().min(0),
      monthlyRequests: z.number().int().min(0),
      cacheHitRate: z.number().min(0).max(1),
      ownerName: z.string().max(80),
      notes: z.string().max(4000),
    }),
  ).max(200),
  prompts: z.array(
    z.object({
      id: z.string().min(1).max(80),
      featureCardId: z.string().min(1).max(80),
      versionNumber: z.number().int().positive(),
      label: z.string().min(1).max(80),
      systemPrompt: z.string().max(50000),
      userTemplate: z.string().max(20000),
      changeNote: z.string().max(500),
      isActive: z.boolean(),
    }),
  ).max(500),
  guardrails: z.array(
    z.object({
      id: z.string().min(1).max(80),
      featureCardId: z.string().min(1).max(80),
      templateId: z.string().nullable(),
      customTitle: z.string().nullable(),
      status: z.enum(['pass', 'fail', 'skip', 'pending']),
      note: z.string().max(500),
    }),
  ).max(500),
});

// Resolve session user on every /api/* request
app.use('/api/*', async (c, next) => {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  const user = await verifySessionToken(token, c.env.SESSION_SECRET);
  c.set('user', user);
  await next();
});

app.get('/api/health', async (c) => {
  try {
    await c.env.DB.prepare('SELECT 1').first();
    return c.json({ ok: true, db: 'connected', authConfigured: Boolean(c.env.GITHUB_CLIENT_ID && c.env.SESSION_SECRET) });
  } catch (err) {
    console.error(JSON.stringify({ event: 'health_check_failed', error: String(err) }));
    return c.json({ ok: false, db: 'error' }, 500);
  }
});

app.get('/api/auth/me', (c) => {
  return c.json({
    user: c.get('user'),
    authConfigured: Boolean(c.env.GITHUB_CLIENT_ID && c.env.GITHUB_CLIENT_SECRET && c.env.SESSION_SECRET),
  });
});

app.get('/api/auth/github', (c) => {
  if (!c.env.GITHUB_CLIENT_ID || !c.env.SESSION_SECRET) {
    return c.json({ error: 'GitHub OAuth is not configured on this environment yet.' }, 501);
  }
  const state = randomStateToken();
  const isSecure = c.env.APP_URL.startsWith('https://');
  setCookie(c, OAUTH_STATE_COOKIE_NAME, state, {
    httpOnly: true,
    secure: isSecure,
    sameSite: 'Lax',
    path: '/',
    maxAge: 600,
  });

  const redirectUri = `${c.env.APP_URL}/api/auth/github/callback`;
  const url = new URL('https://github.com/login/oauth/authorize');
  url.searchParams.set('client_id', c.env.GITHUB_CLIENT_ID);
  url.searchParams.set('redirect_uri', redirectUri);
  url.searchParams.set('scope', 'read:user');
  url.searchParams.set('state', state);
  return c.redirect(url.toString());
});

app.get('/api/auth/github/callback', async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');
  const storedState = getCookie(c, OAUTH_STATE_COOKIE_NAME);
  deleteCookie(c, OAUTH_STATE_COOKIE_NAME, { path: '/' });

  if (!code || !state || !storedState || state !== storedState) {
    return c.redirect('/settings?auth=invalid_state');
  }

  if (!c.env.GITHUB_CLIENT_ID || !c.env.GITHUB_CLIENT_SECRET || !c.env.SESSION_SECRET) {
    return c.redirect('/settings?auth=not_configured');
  }

  const tokenRes = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      client_id: c.env.GITHUB_CLIENT_ID,
      client_secret: c.env.GITHUB_CLIENT_SECRET,
      code,
    }),
  });
  const tokenJson = (await tokenRes.json()) as { access_token?: string };
  if (!tokenJson.access_token) {
    return c.redirect('/settings?auth=token_failed');
  }

  const profileRes = await fetch('https://api.github.com/user', {
    headers: {
      Authorization: `Bearer ${tokenJson.access_token}`,
      'User-Agent': 'PromptLedger',
      Accept: 'application/vnd.github+json',
    },
  });
  if (!profileRes.ok) {
    return c.redirect('/settings?auth=profile_failed');
  }
  const profile = (await profileRes.json()) as {
    id: number;
    login: string;
    name?: string | null;
    avatar_url?: string | null;
  };

  const githubId = String(profile.id);
  const existing = await c.env.DB.prepare('SELECT id FROM users WHERE github_id = ?')
    .bind(githubId)
    .first<{ id: string }>();

  const userId = existing?.id ?? `usr-${crypto.randomUUID().slice(0, 12)}`;
  if (existing) {
    await c.env.DB.prepare('UPDATE users SET username = ?, display_name = ?, avatar_url = ? WHERE id = ?')
      .bind(profile.login, profile.name ?? profile.login, profile.avatar_url ?? null, userId)
      .run();
  } else {
    await c.env.DB.prepare(
      'INSERT INTO users (id, github_id, username, display_name, avatar_url) VALUES (?, ?, ?, ?, ?)',
    )
      .bind(userId, githubId, profile.login, profile.name ?? profile.login, profile.avatar_url ?? null)
      .run();
  }

  const sessionToken = await signSessionToken(
    {
      id: userId,
      username: profile.login,
      displayName: profile.name ?? profile.login,
      avatarUrl: profile.avatar_url ?? null,
    },
    c.env.SESSION_SECRET,
  );

  setCookie(c, SESSION_COOKIE_NAME, sessionToken, {
    httpOnly: true,
    secure: c.env.APP_URL.startsWith('https://'),
    sameSite: 'Lax',
    path: '/',
    maxAge: SESSION_MAX_AGE,
  });

  return c.redirect('/');
});

app.post('/api/auth/logout', (c) => {
  deleteCookie(c, SESSION_COOKIE_NAME, { path: '/' });
  return c.json({ ok: true });
});

app.get('/api/models', async (c) => {
  const user = c.get('user');
  const query = user
    ? c.env.DB.prepare(
        'SELECT * FROM model_catalog WHERE is_custom = 0 OR owner_id = ? ORDER BY is_custom ASC, input_price_1m ASC',
      ).bind(user.id)
    : c.env.DB.prepare('SELECT * FROM model_catalog WHERE is_custom = 0 ORDER BY input_price_1m ASC');
  const { results } = await query.all();
  return c.json({ models: results });
});

app.post('/api/models', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const parsed = CreateModelBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  await c.env.DB.prepare(
    `INSERT INTO model_catalog
      (id, provider, display_name, role_hint, default_thinking, supported_thinking_json,
       max_context_tokens, max_output_tokens, input_price_1m, output_price_1m,
       cached_input_price_1m, cache_min_tokens, notes_en, notes_tr, owner_id, is_custom)
     VALUES (?, ?, ?, 'custom', 'MEDIUM', '["LOW","MEDIUM","HIGH"]', ?, 16384, ?, ?, NULL, NULL, '', '', ?, 1)`,
  )
    .bind(
      parsed.data.id,
      parsed.data.provider,
      parsed.data.displayName,
      parsed.data.maxContextTokens,
      parsed.data.inputPrice1m,
      parsed.data.outputPrice1m,
      user.id,
    )
    .run();

  return c.json({ ok: true, id: parsed.data.id }, 201);
});

app.delete('/api/models/:id', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  await c.env.DB.prepare('DELETE FROM model_catalog WHERE id = ? AND owner_id = ? AND is_custom = 1')
    .bind(c.req.param('id'), user.id)
    .run();
  return c.json({ ok: true });
});

function requireUser(c: { get: (k: 'user') => SessionUser | null }): SessionUser | null {
  return c.get('user');
}

app.get('/api/workspace', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const projectsRes = await c.env.DB.prepare('SELECT * FROM projects WHERE owner_id = ? ORDER BY updated_at DESC')
    .bind(user.id)
    .all<Record<string, unknown>>();
  const projectIds = projectsRes.results.map((p) => String(p.id));

  if (projectIds.length === 0) {
    return c.json({
      version: 1,
      exportedAt: new Date().toISOString(),
      projects: [],
      cards: [],
      prompts: [],
      guardrails: [],
    });
  }

  const pPlaceholders = projectIds.map(() => '?').join(',');
  const cardsRes = await c.env.DB.prepare(
    `SELECT * FROM feature_cards WHERE project_id IN (${pPlaceholders}) ORDER BY updated_at DESC`,
  )
    .bind(...projectIds)
    .all<Record<string, unknown>>();

  const cardIds = cardsRes.results.map((card) => String(card.id));
  let prompts: Record<string, unknown>[] = [];
  let guardrails: Record<string, unknown>[] = [];

  if (cardIds.length > 0) {
    const cPlaceholders = cardIds.map(() => '?').join(',');
    const promptsRes = await c.env.DB.prepare(
      `SELECT * FROM prompt_versions WHERE feature_card_id IN (${cPlaceholders}) ORDER BY version_number ASC`,
    )
      .bind(...cardIds)
      .all<Record<string, unknown>>();
    const guardrailsRes = await c.env.DB.prepare(
      `SELECT * FROM feature_guardrails WHERE feature_card_id IN (${cPlaceholders})`,
    )
      .bind(...cardIds)
      .all<Record<string, unknown>>();
    prompts = promptsRes.results;
    guardrails = guardrailsRes.results;
  }

  return c.json({
    version: 1,
    exportedAt: new Date().toISOString(),
    projects: projectsRes.results.map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      description: p.description,
      tags: JSON.parse(String(p.tags_json || '[]')),
      isDemo: Boolean(p.is_demo),
      createdAt: p.created_at,
      updatedAt: p.updated_at,
    })),
    cards: cardsRes.results.map((card) => ({
      id: card.id,
      projectId: card.project_id,
      modelId: card.model_id,
      name: card.name,
      slug: card.slug,
      roleType: card.role_type,
      thinkingLevel: card.thinking_level,
      usesThinkingBudget: Boolean(card.uses_thinking_budget),
      status: card.status,
      cacheEnabled: Boolean(card.cache_enabled),
      structuredOutput: Boolean(card.structured_output),
      storeEnabled: Boolean(card.store_enabled),
      usesParallelTools: Boolean(card.uses_parallel_tools),
      usesContinuation: Boolean(card.uses_continuation),
      avgInputTokens: Number(card.avg_input_tokens),
      avgOutputTokens: Number(card.avg_output_tokens),
      monthlyRequests: Number(card.monthly_requests),
      cacheHitRate: Number(card.cache_hit_rate),
      ownerName: card.owner_name,
      notes: card.notes,
      updatedAt: card.updated_at,
    })),
    prompts: prompts.map((pr) => ({
      id: pr.id,
      featureCardId: pr.feature_card_id,
      versionNumber: Number(pr.version_number),
      label: pr.label,
      systemPrompt: pr.system_prompt,
      userTemplate: pr.user_template,
      changeNote: pr.change_note,
      isActive: Boolean(pr.is_active),
      evalStatus: pr.eval_status ?? 'untested',
      evalScore: pr.eval_score === null || pr.eval_score === undefined ? null : Number(pr.eval_score),
      evalNote: pr.eval_note ?? '',
      createdAt: pr.created_at,
    })),
    guardrails: guardrails.map((gr) => ({
      id: gr.id,
      featureCardId: gr.feature_card_id,
      templateId: gr.template_id ?? null,
      customTitle: gr.custom_title ?? null,
      status: gr.status,
      note: gr.note,
      checkedAt: gr.checked_at ?? null,
    })),
    customModels: (
      await c.env.DB.prepare('SELECT * FROM model_catalog WHERE is_custom = 1 AND owner_id = ?')
        .bind(user.id)
        .all<Record<string, unknown>>()
    ).results.map((m) => ({
      id: m.id,
      provider: m.provider,
      displayName: m.display_name,
      roleHint: m.role_hint,
      defaultThinking: m.default_thinking,
      supportedThinkingLevels: JSON.parse(String(m.supported_thinking_json || '["LOW","MEDIUM","HIGH"]')),
      maxContextTokens: Number(m.max_context_tokens),
      maxOutputTokens: Number(m.max_output_tokens),
      inputPrice1m: Number(m.input_price_1m),
      outputPrice1m: Number(m.output_price_1m),
      cachedInputPrice1m: m.cached_input_price_1m === null ? null : Number(m.cached_input_price_1m),
      cacheMinTokens: m.cache_min_tokens === null ? null : Number(m.cache_min_tokens),
      notesEn: m.notes_en ?? '',
      notesTr: m.notes_tr ?? '',
      isCustom: true,
    })),
  });
});

app.post('/api/projects', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const parsed = CreateProjectBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const id = parsed.data.id ?? `proj-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  await c.env.DB.prepare(
    'INSERT INTO projects (id, owner_id, name, slug, description, tags_json, is_demo, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
  )
    .bind(id, user.id, parsed.data.name, parsed.data.slug, parsed.data.description, JSON.stringify(parsed.data.tags), now, now)
    .run();

  return c.json({ id, createdAt: now, updatedAt: now }, 201);
});

app.delete('/api/projects/:id', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  await c.env.DB.prepare('DELETE FROM projects WHERE id = ? AND owner_id = ?').bind(c.req.param('id'), user.id).run();
  return c.json({ ok: true });
});

app.post('/api/projects/:id/cards', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const projectId = c.req.param('id');
  const project = await c.env.DB.prepare('SELECT id FROM projects WHERE id = ? AND owner_id = ?')
    .bind(projectId, user.id)
    .first();
  if (!project) return c.json({ error: 'Project not found' }, 404);

  const parsed = CreateCardBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const id = parsed.data.id ?? `card-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();
  await c.env.DB.prepare(
    `INSERT INTO feature_cards
      (id, project_id, model_id, name, slug, role_type, thinking_level, avg_input_tokens, avg_output_tokens, monthly_requests, owner_name, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  )
    .bind(
      id,
      projectId,
      parsed.data.modelId,
      parsed.data.name,
      parsed.data.slug,
      parsed.data.roleType,
      parsed.data.thinkingLevel,
      parsed.data.avgInputTokens,
      parsed.data.avgOutputTokens,
      parsed.data.monthlyRequests,
      parsed.data.ownerName || user.username,
      now,
      now,
    )
    .run();

  return c.json({ id, updatedAt: now }, 201);
});

app.patch('/api/cards/:id', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const cardId = c.req.param('id');
  const owned = await c.env.DB.prepare(
    'SELECT fc.id FROM feature_cards fc JOIN projects p ON fc.project_id = p.id WHERE fc.id = ? AND p.owner_id = ?',
  )
    .bind(cardId, user.id)
    .first();
  if (!owned) return c.json({ error: 'Card not found' }, 404);

  const parsed = PatchCardBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const fieldMap: Array<[keyof z.infer<typeof PatchCardBody>, string, boolean]> = [
    ['modelId', 'model_id', false],
    ['name', 'name', false],
    ['roleType', 'role_type', false],
    ['thinkingLevel', 'thinking_level', false],
    ['usesThinkingBudget', 'uses_thinking_budget', true],
    ['status', 'status', false],
    ['cacheEnabled', 'cache_enabled', true],
    ['structuredOutput', 'structured_output', true],
    ['storeEnabled', 'store_enabled', true],
    ['usesParallelTools', 'uses_parallel_tools', true],
    ['usesContinuation', 'uses_continuation', true],
    ['avgInputTokens', 'avg_input_tokens', false],
    ['avgOutputTokens', 'avg_output_tokens', false],
    ['monthlyRequests', 'monthly_requests', false],
    ['cacheHitRate', 'cache_hit_rate', false],
    ['notes', 'notes', false],
  ];

  const sets: string[] = [];
  const values: unknown[] = [];
  for (const [key, column, isBool] of fieldMap) {
    const val = parsed.data[key];
    if (val !== undefined) {
      sets.push(`${column} = ?`);
      values.push(isBool ? (val ? 1 : 0) : val);
    }
  }
  if (sets.length === 0) return c.json({ ok: true });

  sets.push('updated_at = ?');
  values.push(new Date().toISOString(), cardId);
  await c.env.DB.prepare(`UPDATE feature_cards SET ${sets.join(', ')} WHERE id = ?`)
    .bind(...values)
    .run();

  return c.json({ ok: true });
});

app.delete('/api/cards/:id', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  await c.env.DB.prepare(
    'DELETE FROM feature_cards WHERE id = ? AND project_id IN (SELECT id FROM projects WHERE owner_id = ?)',
  )
    .bind(c.req.param('id'), user.id)
    .run();
  return c.json({ ok: true });
});

app.post('/api/cards/:id/prompts', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const cardId = c.req.param('id');
  const owned = await c.env.DB.prepare(
    'SELECT fc.id FROM feature_cards fc JOIN projects p ON fc.project_id = p.id WHERE fc.id = ? AND p.owner_id = ?',
  )
    .bind(cardId, user.id)
    .first();
  if (!owned) return c.json({ error: 'Card not found' }, 404);

  const parsed = CreatePromptBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const row = await c.env.DB.prepare(
    'SELECT COALESCE(MAX(version_number), 0) AS max_ver FROM prompt_versions WHERE feature_card_id = ?',
  )
    .bind(cardId)
    .first<{ max_ver: number }>();
  const nextVer = Number(row?.max_ver ?? 0) + 1;
  const id = `pmt-${crypto.randomUUID().slice(0, 8)}`;
  const now = new Date().toISOString();

  const statements = [];
  if (parsed.data.activate) {
    statements.push(c.env.DB.prepare('UPDATE prompt_versions SET is_active = 0 WHERE feature_card_id = ?').bind(cardId));
  }
  statements.push(
    c.env.DB.prepare(
      'INSERT INTO prompt_versions (id, feature_card_id, version_number, label, system_prompt, user_template, change_note, is_active, eval_status, eval_score, eval_note, created_by, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ).bind(
      id,
      cardId,
      nextVer,
      parsed.data.label,
      parsed.data.systemPrompt,
      parsed.data.userTemplate,
      parsed.data.changeNote,
      parsed.data.activate ? 1 : 0,
      parsed.data.evalStatus,
      parsed.data.evalScore,
      parsed.data.evalNote,
      user.id,
      now,
    ),
  );
  await c.env.DB.batch(statements);
  return c.json({ id, versionNumber: nextVer, createdAt: now }, 201);
});

app.patch('/api/prompts/:promptId', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const promptId = c.req.param('promptId');
  const owned = await c.env.DB.prepare(
    `SELECT pv.id FROM prompt_versions pv
     JOIN feature_cards fc ON pv.feature_card_id = fc.id
     JOIN projects p ON fc.project_id = p.id
     WHERE pv.id = ? AND p.owner_id = ?`,
  )
    .bind(promptId, user.id)
    .first();
  if (!owned) return c.json({ error: 'Prompt not found' }, 404);

  const parsed = PatchPromptEvalBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  await c.env.DB.prepare(
    'UPDATE prompt_versions SET eval_status = ?, eval_score = ?, eval_note = ? WHERE id = ?',
  )
    .bind(parsed.data.evalStatus, parsed.data.evalScore ?? null, parsed.data.evalNote ?? '', promptId)
    .run();
  return c.json({ ok: true });
});

app.post('/api/cards/:id/prompts/:promptId/activate', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const cardId = c.req.param('id');
  const promptId = c.req.param('promptId');
  const owned = await c.env.DB.prepare(
    'SELECT fc.id FROM feature_cards fc JOIN projects p ON fc.project_id = p.id WHERE fc.id = ? AND p.owner_id = ?',
  )
    .bind(cardId, user.id)
    .first();
  if (!owned) return c.json({ error: 'Card not found' }, 404);

  await c.env.DB.batch([
    c.env.DB.prepare('UPDATE prompt_versions SET is_active = 0 WHERE feature_card_id = ?').bind(cardId),
    c.env.DB.prepare('UPDATE prompt_versions SET is_active = 1 WHERE id = ? AND feature_card_id = ?').bind(promptId, cardId),
  ]);
  return c.json({ ok: true });
});

app.patch('/api/guardrails/:id', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const guardrailId = c.req.param('id');
  const owned = await c.env.DB.prepare(
    `SELECT fg.id FROM feature_guardrails fg
     JOIN feature_cards fc ON fg.feature_card_id = fc.id
     JOIN projects p ON fc.project_id = p.id
     WHERE fg.id = ? AND p.owner_id = ?`,
  )
    .bind(guardrailId, user.id)
    .first();
  if (!owned) return c.json({ error: 'Guardrail not found' }, 404);

  const parsed = PatchGuardrailBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const checkedAt = parsed.data.status === 'pending' ? null : new Date().toISOString();
  if (parsed.data.note !== undefined) {
    await c.env.DB.prepare('UPDATE feature_guardrails SET status = ?, note = ?, checked_at = ? WHERE id = ?')
      .bind(parsed.data.status, parsed.data.note, checkedAt, guardrailId)
      .run();
  } else {
    await c.env.DB.prepare('UPDATE feature_guardrails SET status = ?, checked_at = ? WHERE id = ?')
      .bind(parsed.data.status, checkedAt, guardrailId)
      .run();
  }
  return c.json({ ok: true });
});

app.post('/api/cards/:id/guardrails', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);
  const cardId = c.req.param('id');
  const owned = await c.env.DB.prepare(
    'SELECT fc.id FROM feature_cards fc JOIN projects p ON fc.project_id = p.id WHERE fc.id = ? AND p.owner_id = ?',
  )
    .bind(cardId, user.id)
    .first();
  if (!owned) return c.json({ error: 'Card not found' }, 404);

  const parsed = CreateGuardrailBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const id = `gr-${crypto.randomUUID().slice(0, 8)}`;
  await c.env.DB.prepare(
    "INSERT INTO feature_guardrails (id, feature_card_id, template_id, custom_title, status, note) VALUES (?, ?, NULL, ?, 'pending', '')",
  )
    .bind(id, cardId, parsed.data.customTitle)
    .run();
  return c.json({ id }, 201);
});

app.post('/api/import', async (c) => {
  const user = requireUser(c);
  if (!user) return c.json({ error: 'Unauthorized' }, 401);

  const parsed = ImportWorkspaceBody.safeParse(await c.req.json());
  if (!parsed.success) return c.json({ error: parsed.error.flatten() }, 400);

  const now = new Date().toISOString();
  // Scope imported IDs to this user so demo IDs never collide across accounts.
  const projectIdMap = new Map<string, string>();
  const cardIdMap = new Map<string, string>();
  const statements: D1PreparedStatement[] = [];

  for (const p of parsed.data.projects) {
    const newId = `proj-${crypto.randomUUID().slice(0, 8)}`;
    projectIdMap.set(p.id, newId);
    statements.push(
      c.env.DB.prepare(
        'INSERT OR IGNORE INTO projects (id, owner_id, name, slug, description, tags_json, is_demo, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?)',
      ).bind(newId, user.id, p.name, p.slug, p.description, JSON.stringify(p.tags), now, now),
    );
  }

  for (const card of parsed.data.cards) {
    const mappedProjectId = projectIdMap.get(card.projectId);
    if (!mappedProjectId) continue;
    const newCardId = `card-${crypto.randomUUID().slice(0, 8)}`;
    cardIdMap.set(card.id, newCardId);
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO feature_cards
          (id, project_id, model_id, name, slug, role_type, thinking_level, uses_thinking_budget, status,
           cache_enabled, structured_output, store_enabled, uses_parallel_tools, uses_continuation,
           avg_input_tokens, avg_output_tokens, monthly_requests, cache_hit_rate, owner_name, notes, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        newCardId,
        mappedProjectId,
        card.modelId,
        card.name,
        card.slug,
        card.roleType,
        card.thinkingLevel,
        card.usesThinkingBudget ? 1 : 0,
        card.status,
        card.cacheEnabled ? 1 : 0,
        card.structuredOutput ? 1 : 0,
        card.storeEnabled ? 1 : 0,
        card.usesParallelTools ? 1 : 0,
        card.usesContinuation ? 1 : 0,
        card.avgInputTokens,
        card.avgOutputTokens,
        card.monthlyRequests,
        card.cacheHitRate,
        card.ownerName || user.username,
        card.notes,
        now,
        now,
      ),
    );
  }

  for (const prompt of parsed.data.prompts) {
    const mappedCardId = cardIdMap.get(prompt.featureCardId);
    if (!mappedCardId) continue;
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO prompt_versions
          (id, feature_card_id, version_number, label, system_prompt, user_template, change_note, is_active, created_by, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        `pmt-${crypto.randomUUID().slice(0, 8)}`,
        mappedCardId,
        prompt.versionNumber,
        prompt.label,
        prompt.systemPrompt,
        prompt.userTemplate,
        prompt.changeNote,
        prompt.isActive ? 1 : 0,
        user.id,
        now,
      ),
    );
  }

  for (const g of parsed.data.guardrails) {
    const mappedCardId = cardIdMap.get(g.featureCardId);
    if (!mappedCardId) continue;
    statements.push(
      c.env.DB.prepare(
        `INSERT INTO feature_guardrails
          (id, feature_card_id, template_id, custom_title, status, note, checked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
      ).bind(
        `gr-${crypto.randomUUID().slice(0, 8)}`,
        mappedCardId,
        g.templateId,
        g.customTitle,
        g.status,
        g.note,
        g.status === 'pending' ? null : now,
      ),
    );
  }

  if (statements.length > 0) {
    await c.env.DB.batch(statements);
  }

  return c.json({ ok: true, importedProjects: parsed.data.projects.length, importedCards: parsed.data.cards.length }, 201);
});

// Fallback non-API requests to SPA static assets
app.all('*', (c) => c.env.ASSETS.fetch(c.req.raw));

export default app;
