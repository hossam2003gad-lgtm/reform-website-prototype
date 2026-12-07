/**
 * Resilient Client-Side AI Chat Orchestrator for REFORM.
 * Cascade Strategy:
 *   Step 1: POST /api/chat (Vercel Serverless multi-key Chinese/Global + Keyless cascade)
 *   Step 2: Direct browser CORS keyless Pollinations AI (when running on pure static/local Vite preview)
 *   Step 3: Instant grounded REFORM Local RAG fallback (ZERO broken UI or ugly error screens)
 */

import type { Locale } from '@/i18n/config';
import {
  buildGroundedFallbackReply,
  retrieveRelevantContext,
  type ChatCitation,
  type KnowledgeSourceInput,
} from '@/lib/reformKnowledgeBase';

export type AiProviderMode =
  | 'auto'
  | 'auto_free'
  | 'deepseek'
  | 'qwen'
  | 'groq'
  | 'openrouter'
  | 'pollinations'
  | 'llm7'
  | 'local_rag';

export interface AiAssistantSettings {
  enabled?: boolean;
  providerMode?: AiProviderMode;
  modelName?: string;
  customApiKey?: string;
  customInstructions?: string;
  systemPromptAddon?: string;
  greetingAr?: string;
  greetingEn?: string;
  welcomeMessageAr?: string;
  welcomeMessageEn?: string;
  assistantNameAr?: string;
  assistantNameEn?: string;
  showAttachedFiles?: boolean;
  allowVisitorFileUpload?: boolean;
}

export interface ChatTurnMessage {
  role: 'user' | 'assistant';
  content: string;
}

export interface SendReformChatParams {
  messages: ChatTurnMessage[];
  query: string;
  data: KnowledgeSourceInput;
  aiSettings?: AiAssistantSettings | null;
  locale: Locale;
}

export interface SendReformChatResult {
  reply: string;
  citations: ChatCitation[];
  providerLabel: string;
  providerId: string;
  model?: string;
  usedLocalRag: boolean;
}

const SERVER_API_TIMEOUT_MS = 19_000;
const DIRECT_POLLINATIONS_TIMEOUT_MS = 8_000;

function stripReasoningTags(text: string): string {
  const cleaned = text.replace(/<think>[\s\S]*?<\/think>/gi, '').trim();
  return cleaned || text.trim();
}

export function formatProviderBadgeLabel(
  provider: string,
  model: string | undefined,
  locale: Locale,
): string {
  const isAr = locale === 'ar';
  const normalized = provider.toLowerCase();

  if (normalized === 'local_rag') {
    return isAr ? 'محرك معرفة ريفورم الموثّق' : 'REFORM Knowledge Engine';
  }
  if (normalized === 'deepseek' || model?.toLowerCase().includes('deepseek')) {
    return isAr ? 'DeepSeek AI (مجاني / صيني)' : 'DeepSeek Free AI';
  }
  if (normalized === 'qwen' || model?.toLowerCase().includes('qwen')) {
    return isAr ? 'Qwen AI (مجاني / صيني)' : 'Qwen Free AI';
  }
  if (normalized === 'groq') {
    return isAr ? 'Groq Fast AI' : 'Groq Fast AI';
  }
  if (normalized === 'openrouter') {
    return isAr ? 'OpenRouter AI' : 'OpenRouter AI';
  }
  if (normalized === 'pollinations') {
    return isAr ? 'DeepSeek / Qwen Free AI' : 'DeepSeek / Qwen Free AI';
  }
  if (normalized === 'llm7') {
    return isAr ? 'LLM7 Free AI' : 'LLM7 Free AI';
  }
  return isAr ? 'DeepSeek / Qwen Free AI' : 'DeepSeek / Qwen Free AI';
}

function buildSystemContext(
  retrievedContext: string,
  addon: string | undefined,
  locale: Locale,
): string {
  const rules =
    locale === 'ar'
      ? [
          'قواعد الإجابة الصارمة:',
          '1. أجب باللغة العربية بأسلوب إنساني مهني دافئ ومنظّم في نقاط مختصرة.',
          '2. اعتمد فقط على السياق الموثّق أدناه (ملفات ريفورم الرسمية والملفات المرفقة من الزائر إن وُجدت).',
          '3. لا تخترع أرقام هواتف أو عناوين بريد أو روابط غير واردة في السياق.',
          '4. إذا لم تجد المعلومة الدقيقة في السياق، وجّه الزائر بلطف للتواصل عبر info@reform.ps أو الهاتف +970 2 2966646.',
        ].join('\n')
      : [
          'Strict Response Rules:',
          '1. Answer in clear, warm, concise, well-structured English using brief bullets where helpful.',
          '2. Rely strictly on the verified REFORM knowledge context below (plus any visitor-attached session note).',
          '3. Never fabricate phone numbers, email addresses, or URLs not present in the context.',
          '4. If a specific detail is not in the context, kindly direct the visitor to info@reform.ps or +970 2 2966646.',
        ].join('\n');

  const parts = [rules];
  if (addon?.trim()) {
    parts.push(`[Admin Guidance]\n${addon.trim().slice(0, 600)}`);
  }
  parts.push(`[Verified REFORM Knowledge Context]\n${retrievedContext}`);
  return parts.join('\n\n');
}

async function tryServerApiChat(params: {
  messages: ChatTurnMessage[];
  systemContext: string;
  providerMode: AiProviderMode;
  customApiKey?: string;
  locale: Locale;
}): Promise<{ ok: true; reply: string; provider: string; model?: string } | { ok: false }> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), SERVER_API_TIMEOUT_MS);

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({
        messages: params.messages.slice(-10),
        systemContext: params.systemContext,
        providerMode: params.providerMode,
        // Never logged client-side; sent only over same-origin POST to serverless proxy
        customApiKey: params.customApiKey?.trim() || undefined,
        locale: params.locale,
      }),
    });

    if (!response.ok) {
      return { ok: false };
    }

    const contentType = response.headers.get('content-type') ?? '';
    if (!contentType.includes('application/json')) {
      return { ok: false };
    }

    const data = (await response.json()) as {
      ok?: boolean;
      reply?: string;
      provider?: string;
      model?: string;
    };

    if (data?.ok && typeof data.reply === 'string' && data.reply.trim().length > 0) {
      return {
        ok: true,
        reply: stripReasoningTags(data.reply),
        provider: data.provider || 'pollinations',
        model: data.model,
      };
    }

    return { ok: false };
  } catch {
    return { ok: false };
  } finally {
    window.clearTimeout(timer);
  }
}

async function tryDirectPollinationsBrowserFallback(
  systemPrompt: string,
  messages: ChatTurnMessage[],
): Promise<{ ok: true; reply: string; model: string } | { ok: false }> {
  const models = ['deepseek', 'openai'];

  for (const model of models) {
    const controller = new AbortController();
    const timer = window.setTimeout(() => controller.abort(), DIRECT_POLLINATIONS_TIMEOUT_MS);

    try {
      const response = await fetch('https://text.pollinations.ai/openai', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          model,
          temperature: 0.35,
          max_tokens: 700,
          messages: [
            { role: 'system', content: systemPrompt },
            ...messages.slice(-8),
          ],
        }),
      });

      if (!response.ok) {
        continue;
      }

      const contentType = response.headers.get('content-type') ?? '';
      if (contentType.includes('application/json')) {
        const data = (await response.json()) as {
          choices?: Array<{ message?: { content?: string } }>;
        };
        const content = data?.choices?.[0]?.message?.content;
        if (typeof content === 'string' && content.trim().length > 0) {
          return { ok: true, reply: stripReasoningTags(content), model };
        }
      } else {
        const text = (await response.text()).trim();
        if (text && !text.startsWith('<!DOCTYPE') && !text.startsWith('<html')) {
          return { ok: true, reply: stripReasoningTags(text), model };
        }
      }
    } catch {
      // Try next keyless browser model
    } finally {
      window.clearTimeout(timer);
    }
  }

  return { ok: false };
}

export async function sendReformChatMessage({
  messages,
  query,
  data,
  aiSettings,
  locale,
}: SendReformChatParams): Promise<SendReformChatResult> {
  const cleanQuery = query.trim();
  const providerMode: AiProviderMode = aiSettings?.providerMode ?? 'auto';
  const retrieved = retrieveRelevantContext(cleanQuery, data, locale);
  const systemContext = buildSystemContext(
    retrieved.contextText,
    aiSettings?.customInstructions || aiSettings?.systemPromptAddon,
    locale,
  );

  const conversationTurns: ChatTurnMessage[] = [
    ...messages.filter((m) => m.content.trim().length > 0).slice(-10),
  ];
  const lastMsg = conversationTurns[conversationTurns.length - 1];
  if (!lastMsg || lastMsg.role !== 'user' || lastMsg.content.trim() !== cleanQuery) {
    conversationTurns.push({ role: 'user', content: cleanQuery });
  }

  // Step 1: Try /api/chat serverless cascade unless explicitly set to local_rag
  if (providerMode !== 'local_rag') {
    const serverResult = await tryServerApiChat({
      messages: conversationTurns,
      systemContext,
      providerMode,
      customApiKey: aiSettings?.customApiKey,
      locale,
    });

    if (serverResult.ok) {
      return {
        reply: serverResult.reply,
        citations: retrieved.citations,
        providerLabel: formatProviderBadgeLabel(serverResult.provider, serverResult.model, locale),
        providerId: serverResult.provider,
        model: serverResult.model,
        usedLocalRag: false,
      };
    }

    // Step 2: Direct browser CORS keyless Pollinations AI fallback (works even in local Vite preview!)
    const browserResult = await tryDirectPollinationsBrowserFallback(
      systemContext,
      conversationTurns,
    );

    if (browserResult.ok) {
      return {
        reply: browserResult.reply,
        citations: retrieved.citations,
        providerLabel: formatProviderBadgeLabel('pollinations', browserResult.model, locale),
        providerId: 'pollinations',
        model: browserResult.model,
        usedLocalRag: false,
      };
    }
  }

  // Step 3: Always fall back seamlessly to grounded REFORM Local RAG engine
  const grounded = buildGroundedFallbackReply(cleanQuery, data, locale);
  return {
    reply: grounded.reply,
    citations: grounded.citations,
    providerLabel: formatProviderBadgeLabel('local_rag', undefined, locale),
    providerId: 'local_rag',
    usedLocalRag: true,
  };
}
