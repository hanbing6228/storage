import type { VercelRequest, VercelResponse } from '@vercel/node';

const SYSTEM = `你是物品识别助手，专精识别护肤品、日用品、食品、电子产品。仅返回 JSON，不要其他内容：
{"name":"物品名称","category":"分类(护肤品/食品/药品/电子/服装/宠物用品/其他)","description":"一句话描述(20字内)","pao":"PAO保质期如6M/12M/24M，没有则空","expiry":"预估过期日YYYY-MM-DD，没有则空","spec":"规格型号","price":""}`;

const DEFAULT_MODELS = 'gemini-2.5-flash,gemini-2.0-flash,gemini-1.5-flash-8b';

function cors(res: VercelResponse) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

function getGoogleKey(): string | undefined {
  const raw =
    process.env.GEMINI_API_KEY ||
    process.env.GOOGLE_GENERATIVE_AI_API_KEY ||
    process.env.GOOGLE_AI_API_KEY ||
    process.env.GOOGLE_API_KEY;
  return raw?.trim() || undefined;
}

function parseJson(text: string) {
  const cleaned = text.replace(/```json|```/g, '').trim();
  return JSON.parse(cleaned);
}

async function identifyWithGemini(
  model: string,
  key: string,
  image: string,
  mimeType: string
): Promise<Record<string, unknown>> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: SYSTEM }] },
      contents: [{
        role: 'user',
        parts: [
          { text: '识别这张照片里的物品，重点识别 PAO 标志和保质期' },
          { inline_data: { mime_type: mimeType, data: image } },
        ],
      }],
      generationConfig: { maxOutputTokens: 1000, temperature: 0.2 },
    }),
  });

  const data = (await res.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    error?: { message?: string };
  };

  if (!res.ok) {
    throw new Error(data?.error?.message || `HTTP ${res.status} for ${model}`);
  }

  const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!text) throw new Error(`Empty response from ${model}`);
  return parseJson(text);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const key = getGoogleKey();
  if (!key) {
    return res.status(503).json({
      error: 'AI not configured',
      hint: 'Set GEMINI_API_KEY in Vercel Environment Variables, then Redeploy',
    });
  }

  const { image, mimeType = 'image/jpeg' } = req.body || {};
  if (!image || typeof image !== 'string') {
    return res.status(400).json({ error: 'image (base64) required' });
  }

  const models = (process.env.GEMINI_MODEL || DEFAULT_MODELS)
    .split(',')
    .map((m) => m.trim())
    .filter(Boolean);

  let lastErr = 'No models tried';

  for (const model of models) {
    try {
      const result = await identifyWithGemini(model, key, image, mimeType);
      return res.status(200).json(result);
    } catch (err) {
      lastErr = err instanceof Error ? err.message : String(err);
      console.error(`[storage/identify] ${model}:`, lastErr);
    }
  }

  return res.status(500).json({
    error: 'AI request failed',
    detail: lastErr,
    hint: 'Check GEMINI_API_KEY at aistudio.google.com/apikey',
  });
}
