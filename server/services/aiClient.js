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
    defaultModel: 'qwen/qwen3.8-27b',
  },
  improvements: {
    keyEnv: 'GROQ_IMPROVEMENTS_API_KEY',
    modelEnv: 'GROQ_IMPROVEMENTS_MODEL',
    defaultModel: 'qwen/qwen3.8-27b',
  },
  planner: {
    keyEnv: 'GROQ_IMPROVEMENTS_API_KEY',
    modelEnv: 'GROQ_PLANNER_MODEL',
    defaultModel: 'openai/gpt-oss-20b',
  },
};

export function getGroqConfig(task = 'analysis') {
  const cfg = TASK_CONFIG[task] || TASK_CONFIG.analysis;
  const primaryKey = process.env[cfg.keyEnv]?.trim() || process.env.GROQ_API_KEY?.trim();
  const model =
    process.env[cfg.modelEnv]?.trim() ||
    cfg.defaultModel ||
    process.env.GROQ_MODEL?.trim() ||
    'openai/gpt-oss-20b';

  if (!primaryKey) {
    throw new AppError(
      'GROQ_API_KEY is not set in server/.env. Add your Groq API key to run AI features.',
      500
    );
  }

  // Collect distinct fallback keys in case the task's primary key hits a rate limit
  const allConfiguredKeys = [
    primaryKey,
    process.env.GROQ_API_KEY?.trim(),
    process.env.GROQ_VIVA_API_KEY?.trim(),
    process.env.GROQ_DIAGRAM_API_KEY?.trim(),
    process.env.GROQ_IMPROVEMENTS_API_KEY?.trim(),
  ].filter(Boolean);

  return {
    apiKey: primaryKey,
    fallbackKeys: [...new Set(allConfiguredKeys)],
    model,
  };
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

function getRetryDelayMs(response, retryIndex) {
  const retryAfter = response?.headers?.get?.('retry-after');
  if (retryAfter) {
    const seconds = Number(retryAfter);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 6000);
    }
    const dateMs = Date.parse(retryAfter);
    if (Number.isFinite(dateMs)) {
      const diff = dateMs - Date.now();
      if (diff > 0) return Math.min(diff, 6000);
    }
  }
  const base = 1000 * 2 ** retryIndex; // 1s, 2s, 4s
  const jitter = Math.floor(Math.random() * 350);
  return Math.min(base + jitter, 6000);
}

export async function callGroqJson({
  systemInstruction,
  userPrompt,
  temperature = 0.2,
  task = 'analysis',
}) {
  const { fallbackKeys, model } = getGroqConfig(task);
  const modelsToTry =
    model === 'openai/gpt-oss-20b' ? [model] : [model, 'openai/gpt-oss-20b'];

  for (let keyIdx = 0; keyIdx < fallbackKeys.length; keyIdx += 1) {
    const activeKey = fallbackKeys[keyIdx];
    const hasNextKey = keyIdx < fallbackKeys.length - 1;

    for (let mIdx = 0; mIdx < modelsToTry.length; mIdx += 1) {
      const activeModel = modelsToTry[mIdx];
      const hasNextModel = mIdx < modelsToTry.length - 1;

      for (let attempt = 0; attempt < 2; attempt += 1) {
        let response;
        for (let rateRetry = 0; rateRetry < 3; rateRetry += 1) {
          response = await sendGroqRequest({
            apiKey: activeKey,
            model: activeModel,
            systemInstruction,
            userPrompt,
            temperature,
            useJsonMode: attempt === 0,
          });

          if (response.status !== 429) {
            break;
          }

          if (rateRetry < 2) {
            await sleep(getRetryDelayMs(response, rateRetry));
          }
        }

        if (response.status === 400) {
          const errText = await response.text().catch(() => '');
          if (errText.includes('json_validate_failed') || errText.includes('Failed to validate JSON')) {
            response = await sendGroqRequest({
              apiKey: activeKey,
              model: activeModel,
              systemInstruction,
              userPrompt,
              temperature,
              useJsonMode: false,
            });
          } else {
            throw new AppError(
              `Groq API failed (400). ${errText ? errText.slice(0, 160) : ''}`.trim(),
              502
            );
          }
        }

        if (response.status === 404) {
          const errText = await response.text().catch(() => '');
          if (errText.includes('model_not_found') && hasNextModel) {
            break; // Try fallback model
          }
        }

        if (response.status === 429 || response.status === 413) {
          if (hasNextModel) {
            break; // Try lighter fallback model
          }
          if (hasNextKey) {
            break; // Try next configured key
          }
          throw new AppError(
            'Groq API rate or token limit reached on the free tier. Please wait a minute and try again.',
            429
          );
        }

        if (response.status === 401 || response.status === 403) {
          if (hasNextKey) {
            break;
          }
          throw new AppError('Groq API key was rejected. Check your Groq keys in server/.env.', 502);
        }

        if (!response.ok) {
          const errText = await response.text().catch(() => '');
          throw new AppError(
            `Groq API failed (${response.status}). ${errText ? errText.slice(0, 160) : ''}`.trim(),
            502
          );
        }

        const payload = await response.json();
        const rawText = payload?.choices?.[0]?.message?.content;

        if (typeof rawText !== 'string' || !rawText.trim()) {
          if (attempt === 1) {
            throw new AppError('Groq returned an empty response. Please try again.', 502);
          }
          continue;
        }

        try {
          return { data: extractJsonObject(rawText), model: activeModel };
        } catch {
          if (attempt === 1) {
            throw new AppError('Groq returned malformed JSON. Please try again.', 502);
          }
        }
      }
    }
  }

  throw new AppError(
    'Groq API rate or token limit reached on the free tier. Please wait a minute and try again.',
    429
  );
}
