import { AppError } from './githubService.js';

const TASK_CONFIG = {
  analysis: {
    keyEnv: 'GROQ_API_KEY',
    modelEnv: 'GROQ_ANALYSIS_MODEL',
    defaultModel: 'openai/gpt-oss-120b',
  },
  diagrams: {
    keyEnv: 'GROQ_DIAGRAM_API_KEY',
    modelEnv: 'GROQ_DIAGRAM_MODEL',
    defaultModel: 'openai/gpt-oss-120b',
  },
  viva: {
    keyEnv: 'GROQ_VIVA_API_KEY',
    modelEnv: 'GROQ_VIVA_MODEL',
    defaultModel: 'openai/gpt-oss-20b',
  },
  improvements: {
    keyEnv: 'GROQ_IMPROVEMENTS_API_KEY',
    modelEnv: 'GROQ_IMPROVEMENTS_MODEL',
    defaultModel: 'openai/gpt-oss-20b',
  },
  planner: {
    keyEnv: 'GROQ_IMPROVEMENTS_API_KEY',
    modelEnv: 'GROQ_PLANNER_MODEL',
    defaultModel: 'openai/gpt-oss-20b',
  },
};

export function getGroqConfig(task = 'analysis') {
  const cfg = TASK_CONFIG[task] || TASK_CONFIG.analysis;
  const apiKey = process.env[cfg.keyEnv]?.trim() || process.env.GROQ_API_KEY?.trim();
  const model =
    process.env[cfg.modelEnv]?.trim() ||
    cfg.defaultModel ||
    process.env.GROQ_MODEL?.trim() ||
    'openai/gpt-oss-20b';

  if (!apiKey) {
    throw new AppError(
      'GROQ_API_KEY is not set in server/.env. Add your Groq API key to run AI features.',
      500
    );
  }

  return { apiKey, model };
}

function extractJsonObject(rawText) {
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, '')
    .replace(/^```\s*/i, '')
    .replace(/```\s*$/, '')
    .replace(/,\s*([}\]])/g, '$1');

  try {
    return JSON.parse(cleaned);
  } catch {
    const firstBrace = cleaned.indexOf('{');
    const lastBrace = cleaned.lastIndexOf('}');
    if (firstBrace >= 0 && lastBrace > firstBrace) {
      const sliced = cleaned
        .slice(firstBrace, lastBrace + 1)
        .replace(/,\s*([}\]])/g, '$1');
      return JSON.parse(sliced);
    }
    throw new Error('Malformed JSON');
  }
}

async function sendGroqRequest({ apiKey, model, systemInstruction, userPrompt, temperature, useJsonMode }) {
  const body = {
    model,
    temperature,
    messages: [
      { role: 'system', content: systemInstruction },
      { role: 'user', content: userPrompt },
    ],
  };

  if (useJsonMode) {
    body.response_format = { type: 'json_object' };
  }

  return fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify(body),
  });
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterSeconds(retryAfter) {
  if (!retryAfter) return null;
  const seconds = Number(retryAfter);
  if (Number.isFinite(seconds) && seconds > 0) {
    return seconds;
  }
  const dateMs = Date.parse(retryAfter);
  if (Number.isFinite(dateMs)) {
    const diffSec = (dateMs - Date.now()) / 1000;
    return diffSec > 0 ? diffSec : null;
  }
  return null;
}

function parseGroqErrorMessage(rawBody) {
  if (!rawBody) return '';
  try {
    const parsed = JSON.parse(rawBody);
    return String(parsed?.error?.message || rawBody).slice(0, 240);
  } catch {
    return String(rawBody).slice(0, 240);
  }
}

function classifyGroqLimitError({ status, errorMessage, retryAfterSec }) {
  const lower = String(errorMessage || '').toLowerCase();

  if (
    status === 413 ||
    lower.includes('request too large') ||
    lower.includes('reduce your message') ||
    lower.includes('context_length_exceeded')
  ) {
    return {
      kind: 'too_large',
      appError: new AppError(
        'This request is too large for Groq free-tier limits. Try a smaller repository or fewer files.',
        413
      ),
    };
  }

  if (
    lower.includes('tokens per day') ||
    lower.includes('requests per day') ||
    lower.includes('tpd') ||
    lower.includes('rpd') ||
    lower.includes('daily')
  ) {
    return {
      kind: 'daily_limit',
      appError: new AppError(
        'Groq daily free-tier limit (tokens or requests per day) has been reached. Please try again tomorrow.',
        429
      ),
    };
  }

  const waitNote =
    retryAfterSec !== null
      ? ` Please wait about ${Math.ceil(retryAfterSec)} seconds and try again.`
      : ' Please wait a minute and try again.';

  return {
    kind: 'per_minute_limit',
    appError: new AppError(
      `Groq per-minute limit (8,000 tokens/min) was reached.${waitNote}`,
      429
    ),
  };
}

export async function callGroqJson({
  systemInstruction,
  userPrompt,
  temperature = 0.2,
  task = 'analysis',
}) {
  const { apiKey, model: configuredModel } = getGroqConfig(task);
  let activeModel = configuredModel;
  let useJsonMode = true;

  const maxAttempts = 3;

  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    const response = await sendGroqRequest({
      apiKey,
      model: activeModel,
      systemInstruction,
      userPrompt,
      temperature,
      useJsonMode,
    });

    if (response.ok) {
      const payload = await response.json();
      const rawText = payload?.choices?.[0]?.message?.content;

      if (typeof rawText !== 'string' || !rawText.trim()) {
        if (attempt < maxAttempts) {
          continue;
        }
        throw new AppError('Groq returned an empty response. Please try again.', 502);
      }

      try {
        return { data: extractJsonObject(rawText), model: activeModel };
      } catch {
        useJsonMode = false;
        if (attempt < maxAttempts) {
          continue;
        }
        throw new AppError('Groq returned malformed JSON. Please try again.', 502);
      }
    }

    const rawErrBody = await response.text().catch(() => '');
    const errorMessage = parseGroqErrorMessage(rawErrBody);
    const retryAfterHeader = response.headers.get('retry-after');
    const retryAfterSec = parseRetryAfterSeconds(retryAfterHeader);

    // Log status, error message, retry-after header, and model name (never API keys or repo code)
    console.warn(
      `[groq] task=${task} attempt=${attempt}/${maxAttempts} status=${response.status} model=${activeModel} retry-after=${retryAfterHeader || 'none'} error="${errorMessage}"`
    );

    if (response.status === 400) {
      if (
        (errorMessage.includes('json_validate_failed') ||
          errorMessage.includes('Failed to validate JSON')) &&
        useJsonMode &&
        attempt < maxAttempts
      ) {
        useJsonMode = false;
        continue;
      }
      throw new AppError(`Groq API failed (400). ${errorMessage.slice(0, 160)}`.trim(), 502);
    }

    if (response.status === 404) {
      if (errorMessage.includes('model_not_found') && activeModel !== 'openai/gpt-oss-20b' && attempt < maxAttempts) {
        activeModel = 'openai/gpt-oss-20b';
        continue;
      }
      throw new AppError(`Groq model "${activeModel}" was not found.`, 502);
    }

    if (response.status === 401 || response.status === 403) {
      throw new AppError('Groq API key was rejected. Check your Groq key in server/.env.', 502);
    }

    if (response.status === 413 || response.status === 429) {
      const { kind, appError } = classifyGroqLimitError({
        status: response.status,
        errorMessage,
        retryAfterSec,
      });

      // Do not retry if request is too large, daily limit is reached, or retry-after > 10s
      if (
        kind === 'too_large' ||
        kind === 'daily_limit' ||
        (retryAfterSec !== null && retryAfterSec > 10) ||
        attempt >= maxAttempts
      ) {
        throw appError;
      }

      const waitMs =
        retryAfterSec !== null
          ? Math.ceil(retryAfterSec * 1000)
          : 1000 * 2 ** (attempt - 1) + Math.floor(Math.random() * 250);
      await sleep(Math.min(waitMs, 10000));
      continue;
    }

    throw new AppError(`Groq API failed (${response.status}). ${errorMessage.slice(0, 160)}`.trim(), 502);
  }

  throw new AppError('Groq request failed after 3 attempts. Please try again.', 502);
}
