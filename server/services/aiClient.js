import { AppError } from './githubService.js';

export function getGroqConfig() {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  const model = process.env.GROQ_MODEL?.trim() || 'openai/gpt-oss-20b';

  if (!apiKey) {
    throw new AppError(
      'GROQ_API_KEY is not set in server/.env. Add your Groq API key to run AI features.',
      500
    );
  }

  return { apiKey, model };
}

export async function callGroqJson({ systemInstruction, userPrompt, temperature = 0.2 }) {
  const { apiKey, model } = getGroqConfig();

  const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model,
      temperature,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemInstruction },
        { role: 'user', content: userPrompt },
      ],
    }),
  });

  if (response.status === 429 || response.status === 413) {
    throw new AppError(
      'Groq API rate or token limit reached on the free tier. Please wait a minute and try again.',
      429
    );
  }

  if (response.status === 401 || response.status === 403) {
    throw new AppError('Groq API key was rejected. Check GROQ_API_KEY in server/.env.', 502);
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
    throw new AppError('Groq returned an empty response. Please try again.', 502);
  }

  try {
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, '')
      .replace(/^```\s*/i, '')
      .replace(/```\s*$/, '');
    return { data: JSON.parse(cleaned), model };
  } catch {
    throw new AppError('Groq returned malformed JSON. Please try again.', 502);
  }
}
