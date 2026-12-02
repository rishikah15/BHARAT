import { GoogleGenAI } from '@google/genai';
import { onRequest } from 'firebase-functions/v2/https';
import { defineSecret } from 'firebase-functions/params';

const geminiApiKey = defineSecret('GEMINI_API_KEY');

// gemini-3.8-flash is the current stable Flash model. If it is overloaded (HTTP 503/429),
// fall back to a lighter model.
const MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];
const ATTEMPTS_PER_MODEL = 2;
const RETRYABLE_STATUS = new Set([429, 500, 503, 504]);
const FATAL_STATUS = new Set([400, 401, 403]); // bad request or key problem: retrying will not help
const REQUEST_TIMEOUT_MS = 10000;
const TOTAL_BUDGET_MS = 40000; // stays under the function's 60 s timeout
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

const SYSTEM_INSTRUCTION = 'You are BHARAT’s friendly guide to Indian heritage, monuments, festivals, arts, culture, and traditions. Keep answers clear and helpful. Stay focused on these topics. Do not invent dates, historical details, prices, opening hours, or travel information. If uncertain, say so and recommend checking an authoritative source. Be respectful of India’s regional, religious, and cultural diversity.';

// Tries each model in order, retrying temporary failures with exponential backoff and jitter.
async function generateReply(ai, contents) {
  const deadline = Date.now() + TOTAL_BUDGET_MS;
  let busy = false;
  for (const model of MODELS) {
    for (let attempt = 1; attempt <= ATTEMPTS_PER_MODEL; attempt++) {
      const remaining = deadline - Date.now();
      if (remaining < 2000) return { busy };
      try {
        const result = await ai.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: SYSTEM_INSTRUCTION,
            abortSignal: AbortSignal.timeout(Math.min(REQUEST_TIMEOUT_MS, remaining))
          }
        });
        const reply = result.text?.trim();
        if (reply) return { reply };
        console.warn(`Gemini ${model} returned an empty reply`);
        break; // move on to the next model
      } catch (error) {
        const status = Number(error?.status) || undefined;
        console.warn(`Gemini ${model} attempt ${attempt} failed:`, status || error?.name || 'unknown error');
        if (status && FATAL_STATUS.has(status)) return { busy: false };
        busy = busy || !status || RETRYABLE_STATUS.has(status); // timeouts and network errors count as temporary
        if (!busy) break; // e.g. 404: try the next model
        if (attempt < ATTEMPTS_PER_MODEL) await sleep(Math.min(800 * 2 ** (attempt - 1) + Math.random() * 400, Math.max(0, deadline - Date.now() - 2000)));
      }
    }
  }
  return { busy };
}

export const chat = onRequest({
  region: 'asia-east1',
  secrets: [geminiApiKey],
  maxInstances: 5,
  timeoutSeconds: 60
}, async (req, res) => {
  res.set('Cache-Control', 'no-store');
  if (req.method !== 'POST') return res.status(405).json({ error: 'Use POST to send a message.' });

  const messages = req.body?.messages;
  if (!Array.isArray(messages) || messages.length < 1 || messages.length > 10) {
    return res.status(400).json({ error: 'Please send a valid conversation.' });
  }
  const contents = [];
  for (const message of messages) {
    if (!message || !['user', 'assistant'].includes(message.role) || typeof message.text !== 'string' || !message.text.trim() || message.text.length > 1000) {
      return res.status(400).json({ error: 'Messages must be text up to 1,000 characters.' });
    }
    contents.push({ role: message.role === 'assistant' ? 'model' : 'user', parts: [{ text: message.text.trim() }] });
  }
  if (messages[messages.length - 1].role !== 'user') return res.status(400).json({ error: 'The last message must be from you.' });

  try {
    const ai = new GoogleGenAI({ apiKey: geminiApiKey.value() });
    const { reply, busy } = await generateReply(ai, contents);
    if (reply) return res.status(200).json({ reply });
    if (busy) {
      res.set('Retry-After', '10');
      return res.status(503).json({ error: 'The guide is very busy right now. Please try again in a few seconds.' });
    }
    return res.status(502).json({ error: 'I could not create a reply just now. Please try again.' });
  } catch (error) {
    console.error('Chat function failed:', error?.status || error?.name || 'unknown error');
    return res.status(502).json({ error: 'The chat service could not answer just now. Please try again.' });
  }
});

