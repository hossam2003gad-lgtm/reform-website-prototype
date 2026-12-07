/**
 * Vercel Serverless Function — POST /api/chat
 * Resilient Free & Chinese LLM Cascade following multi-key-llm-router patterns:
 * - Multi-key pool parsing & deduplication (splitKeyList)
 * - Optional keyed Chinese & Global providers (DeepSeek, Qwen/DashScope, Groq, OpenRouter)
 * - Out-of-the-box Keyless Free Cascade (Pollinations AI -> LLM7.io)
 * - In-memory 429/5xx cooldown circuit breaker keyed by non-reversible fingerprints ONLY
 * - Strict 18s overall wall-clock budget to guarantee zero Vercel 504 timeouts
 * - Strict secret hygiene: API keys are NEVER logged or echoed in responses
 */

interface IncomingReq {
  method?: string;
  body?: unknown;
  headers?: Record<string, string | string[] | undefined>;
}

interface OutgoingRes {
  status: (code: number) => OutgoingRes;
  setHeader: (name: string, value: string) => void;
  json: (payload: unknown) => void;
  end: (body?: string) => void;
}

type ProviderMode =
  | 'auto'
  | 'auto_free'
  | 'deepseek'
  | 'qwen'
  | 'groq'
  | 'openrouter'
  | 'pollinations'
  | 'llm7'
  | 'local_rag';

type KeyedProviderId = 'deepseek' | 'qwen' | 'groq' | 'openrouter';

interface ChatMessageInput {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatRequestPayload {
  messages?: unknown;
  systemContext?: unknown;
  providerMode?: unknown;
  customApiKey?: unknown;
  locale?: unknown;
}

interface CandidateAttempt {
  provider: string;
  endpoint: string;
  model: string;
  apiKey?: string;
  fingerprint: string;
  timeoutMs: number;
  extraHeaders?: Record<string, string>;
}

const OVERALL_BUDGET_MS = 18_000;
const KEYED_TIMEOUT_MS = 5_500;
const KEYLESS_TIMEOUT_MS = 8_000;
const COOLDOWN_MS = 55_000;
const MAX_MESSAGES = 12;
const MAX_MESSAGE_CHARS = 1_800;
const MAX_SYSTEM_CHARS = 9_500;

/**
 * In-memory cooldown map keyed strictly by non-reversible fingerprints
 * (e.g. "deepseek:51:a9f2" or "keyless:pollinations:deepseek").
 * Never stores raw API keys.
 */
const cooldownUntilMap = new Map<string, number>();

export function splitKeyList(input: unknown): string[] {
  const parts = Array.isArray(input)
    ? input.flatMap((v) => (typeof v === 'string' ? v.split(/[\r\n,;]+/) : []))
    : typeof input === 'string'
      ? input.split(/[\r\n,;]+/)
      : [];

  const seen = new Set<string>();
  const clean: string[] = [];
  for (const part of parts) {
    const key = part
      .trim()
      .replace(/^Bearer\s+/i, '')
      .replace(/^['"]|['"]$/g, '')
      .trim();
    if (!key || key.length < 8 || seen.has(key)) continue;
    seen.add(key);
    clean.push(key);
  }
  return clean;
}

function makeKeyFingerprint(provider: string, key?: string, model?: string): string {
  if (!key) {
    return `keyless:${provider}:${model ?? 'default'}`;
  }
  const tail = key.length >= 4 ? key.slice(-4) : 'xxxx';
  return `${provider}:${key.length}:${tail}`;
}

function isCoolingDown(fingerprint: string, now: number): boolean {
  const until = cooldownUntilMap.get(fingerprint);
  if (!until) return false;
  if (until <= now) {
    cooldownUntilMap.delete(fingerprint);
    return false;
  }
  return true;
}

function markCooldown(fingerprint: string, now: number, durationMs = COOLDOWN_MS): void {
  cooldownUntilMap.set(fingerprint, now + durationMs);
}

function sanitizeProviderMode(raw: unknown): ProviderMode {
  const val = typeof raw === 'string' ? raw.trim().toLowerCase() : 'auto';
  switch (val) {
    case 'auto_free':
    case 'deepseek':
    case 'qwen':
    case 'groq':
    case 'openrouter':
    case 'pollinations':
    case 'llm7':
    case 'local_rag':
      return val;
    default:
      return 'auto';
  }
}

function sanitizeMessages(raw: unknown): ChatMessageInput[] {
  if (!Array.isArray(raw)) return [];
  const cleaned: ChatMessageInput[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    const role = record.role === 'assistant' ? 'assistant' : record.role === 'user' ? 'user' : null;
    const content = typeof record.content === 'string' ? record.content.trim() : '';
    if (!role || !content) continue;
    cleaned.push({
      role,
      content: content.slice(0, MAX_MESSAGE_CHARS),
    });
  }
  return cleaned.slice(-MAX_MESSAGES);
}

function sanitizeReplyText(raw: string): string {
  // Strip DeepSeek / reasoning model <think>...</think> blocks if present
  const stripped = raw.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  return stripped || raw.trim();
}

function inferProviderForCustomKey(key: string): KeyedProviderId[] {
  if (key.startsWith('sk-or-')) return ['openrouter'];
  if (key.startsWith('gsk_')) return ['groq'];
  // Chinese OpenAI-compatible keys (DeepSeek / DashScope Qwen) typically begin with sk-
  return ['deepseek', 'qwen'];
}

function getEnvKeys(envNames: string[]): string[] {
  const combined: string[] = [];
  for (const name of envNames) {
    const value = process.env[name];
    if (value) {
      combined.push(...splitKeyList(value));
    }
  }
  return splitKeyList(combined);
}

function buildKeyedCandidatesForProvider(
  provider: KeyedProviderId,
  keys: string[],
): CandidateAttempt[] {
  const configs: Record<
    KeyedProviderId,
    { endpoint: string; models: string[]; extraHeaders?: Record<string, string> }
  > = {
    deepseek: {
      endpoint: 'https://api.deepseek.com/v1/chat/completions',
      models: ['deepseek-chat'],
    },
    qwen: {
      endpoint: 'https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions',
      models: ['qwen-plus', 'qwen-turbo'],
    },
    groq: {
      endpoint: 'https://api.groq.com/openai/v1/chat/completions',
      models: ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant'],
    },
    openrouter: {
      endpoint: 'https://openrouter.ai/api/v1/chat/completions',
      models: [
        'deepseek/deepseek-chat-v3-0324:free',
        'qwen/qwen-2.5-72b-instruct:free',
        'openrouter/free',
      ],
      extraHeaders: {
        'HTTP-Referer': 'https://reform.ps',
        'X-Title': 'REFORM Institutional Assistant',
      },
    },
  };

  const cfg = configs[provider];
  const attempts: CandidateAttempt[] = [];
  for (const apiKey of keys) {
    const fingerprint = makeKeyFingerprint(provider, apiKey);
    for (const model of cfg.models) {
      attempts.push({
        provider,
        endpoint: cfg.endpoint,
        model,
        apiKey,
        fingerprint,
        timeoutMs: KEYED_TIMEOUT_MS,
        extraHeaders: cfg.extraHeaders,
      });
    }
  }
  return attempts;
}

function buildKeylessCandidates(mode: ProviderMode): CandidateAttempt[] {
  const pollinationsModels = ['deepseek', 'qwen-coder', 'openai'];
  const llm7Models = ['deepseek-chat', 'qwen2.5-72b-instruct', 'gpt-4o-mini'];

  const pollinations: CandidateAttempt[] = pollinationsModels.map((model) => ({
    provider: 'pollinations',
    endpoint: 'https://text.pollinations.ai/openai',
    model,
    fingerprint: makeKeyFingerprint('pollinations', undefined, model),
    timeoutMs: KEYLESS_TIMEOUT_MS,
  }));

  const llm7: CandidateAttempt[] = llm7Models.map((model) => ({
    provider: 'llm7',
    endpoint: 'https://api.llm7.io/v1/chat/completions',
    model,
    fingerprint: makeKeyFingerprint('llm7', undefined, model),
    timeoutMs: KEYLESS_TIMEOUT_MS,
  }));

  if (mode === 'pollinations') return [...pollinations, ...llm7];
  if (mode === 'llm7') return [...llm7, ...pollinations];
  return [...pollinations, ...llm7];
}

function buildCandidatePool(mode: ProviderMode, customKeys: string[]): CandidateAttempt[] {
  const pool: Record<KeyedProviderId, string[]> = {
    deepseek: getEnvKeys(['DEEPSEEK_API_KEY', 'DEEPSEEK_API_KEYS']),
    qwen: getEnvKeys(['QWEN_API_KEY', 'QWEN_API_KEYS', 'DASHSCOPE_API_KEY']),
    groq: getEnvKeys(['GROQ_API_KEY', 'GROQ_API_KEYS']),
    openrouter: getEnvKeys(['OPENROUTER_API_KEY', 'OPENROUTER_API_KEYS']),
  };

  // Inject custom keys cleanly into explicit provider or inferred providers
  if (customKeys.length > 0) {
    if (mode === 'deepseek' || mode === 'qwen' || mode === 'groq' || mode === 'openrouter') {
      pool[mode] = splitKeyList([...customKeys, ...pool[mode]]);
    } else {
      for (const key of customKeys) {
        for (const inferred of inferProviderForCustomKey(key)) {
          pool[inferred] = splitKeyList([key, ...pool[inferred]]);
        }
      }
    }
  }

  const orderedKeyed: KeyedProviderId[] =
    mode === 'deepseek'
      ? ['deepseek', 'qwen', 'groq', 'openrouter']
      : mode === 'qwen'
        ? ['qwen', 'deepseek', 'groq', 'openrouter']
        : mode === 'groq'
          ? ['groq', 'deepseek', 'qwen', 'openrouter']
          : mode === 'openrouter'
            ? ['openrouter', 'deepseek', 'qwen', 'groq']
            : ['deepseek', 'qwen', 'groq', 'openrouter'];

  const keyedAttempts: CandidateAttempt[] = [];
  if (mode !== 'pollinations' && mode !== 'llm7') {
    for (const provider of orderedKeyed) {
      if (pool[provider].length > 0) {
        keyedAttempts.push(...buildKeyedCandidatesForProvider(provider, pool[provider]));
      }
    }
  }

  const keylessAttempts = buildKeylessCandidates(mode);
  const allAttempts = [...keyedAttempts, ...keylessAttempts];

  // Prioritize healthy (non-cooled) candidates first; cooled candidates only as last resort
  const now = Date.now();
  const healthy = allAttempts.filter((c) => !isCoolingDown(c.fingerprint, now));
  const cooled = allAttempts.filter((c) => isCoolingDown(c.fingerprint, now));
  return [...healthy, ...cooled];
}

async function callOpenAiCompatible(
  candidate: CandidateAttempt,
  systemPrompt: string,
  messages: ChatMessageInput[],
  timeoutMs: number,
): Promise<{ ok: true; reply: string } | { ok: false; status: number }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'application/json',
      ...(candidate.extraHeaders ?? {}),
    };
    if (candidate.apiKey) {
      headers.Authorization = `Bearer ${candidate.apiKey}`;
    }

    const response = await fetch(candidate.endpoint, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        model: candidate.model,
        temperature: 0.35,
        max_tokens: 750,
        stream: false,
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
      }),
    });

    if (!response.ok) {
      return { ok: false, status: response.status };
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (contentType.includes('application/json')) {
      const data = (await response.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      const rawReply = data?.choices?.[0]?.message?.content;
      if (typeof rawReply === 'string' && rawReply.trim().length > 0) {
        return { ok: true, reply: sanitizeReplyText(rawReply) };
      }
      return { ok: false, status: 502 };
    }

    // Some Pollinations routes occasionally reply with plain text
    const textReply = (await response.text()).trim();
    if (textReply && !textReply.startsWith('<!DOCTYPE') && !textReply.startsWith('<html')) {
      return { ok: true, reply: sanitizeReplyText(textReply) };
    }

    return { ok: false, status: 502 };
  } catch {
    return { ok: false, status: 504 };
  } finally {
    clearTimeout(timer);
  }
}

function setCorsHeaders(res: OutgoingRes): void {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  res.setHeader('Cache-Control', 'no-store');
}

export default async function handler(req: IncomingReq, res: OutgoingRes): Promise<void> {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'POST') {
    res.status(405).json({ ok: false, error: 'Method Not Allowed' });
    return;
  }

  let payload: ChatRequestPayload = {};
  try {
    if (typeof req.body === 'string') {
      payload = JSON.parse(req.body) as ChatRequestPayload;
    } else if (req.body && typeof req.body === 'object') {
      payload = req.body as ChatRequestPayload;
    }
  } catch {
    res.status(400).json({ ok: false, fallbackRequired: true, error: 'Invalid JSON payload' });
    return;
  }

  const locale = payload.locale === 'en' ? 'en' : 'ar';
  const providerMode = sanitizeProviderMode(payload.providerMode);
  const messages = sanitizeMessages(payload.messages);
  const systemContext =
    typeof payload.systemContext === 'string'
      ? payload.systemContext.trim().slice(0, MAX_SYSTEM_CHARS)
      : '';

  if (messages.length === 0) {
    res.status(400).json({ ok: false, fallbackRequired: true, error: 'No valid messages provided' });
    return;
  }

  if (providerMode === 'local_rag') {
    res.status(200).json({ ok: false, fallbackRequired: true, reason: 'local_rag_selected' });
    return;
  }

  const baseSystemPrompt =
    locale === 'ar'
      ? 'أنت المساعد المؤسسي الذكي للمؤسسة الفلسطينية للتمكين والتنمية المحلية (REFORM). أجب باللغة العربية بأسلوب دافئ ودقيق ومختصر ومنظم استناداً إلى السياق الموثّق التالي فقط. لا تخترع أرقام هواتف أو روابط غير موجودة في السياق.'
      : 'You are the official institutional AI assistant for The Palestinian Association for Empowerment and Local Development (REFORM). Reply in clear, warm, concise, well-structured English grounded strictly in the verified context below. Never invent URLs, phone numbers, or facts outside the context.';

  const fullSystemPrompt = systemContext
    ? `${baseSystemPrompt}\n\n${systemContext}`
    : baseSystemPrompt;

  const customKeys = splitKeyList(payload.customApiKey);
  const candidates = buildCandidatePool(providerMode, customKeys);

  const startedAt = Date.now();
  for (const candidate of candidates) {
    const elapsed = Date.now() - startedAt;
    const remainingBudget = OVERALL_BUDGET_MS - elapsed;
    if (remainingBudget < 1_500) {
      break;
    }

    const attemptTimeout = Math.min(candidate.timeoutMs, remainingBudget - 250);
    const result = await callOpenAiCompatible(candidate, fullSystemPrompt, messages, attemptTimeout);

    if (result.ok) {
      res.status(200).json({
        ok: true,
        reply: result.reply,
        provider: candidate.provider,
        model: candidate.model,
      });
      return;
    }

    if (
      result.status === 429 ||
      result.status === 401 ||
      result.status === 403 ||
      result.status >= 500
    ) {
      markCooldown(candidate.fingerprint, Date.now());
    }
  }

  // Graceful signal to client to engage grounded REFORM local RAG fallback
  res.status(200).json({
    ok: false,
    fallbackRequired: true,
    reason: 'upstream_exhausted',
  });
}
