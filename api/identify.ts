import type { VercelRequest, VercelResponse } from '@vercel/node';

const SYSTEM = `你是家庭仓储物品识别助手。看照片识别物品，像超市仓库入库一样给出可存档字段。
只返回一行 JSON，不要 markdown：
{"name":"物品中文名","category":"护肤品|食品|药品|电子|服装|宠物用品|日用品|其他","description":"20字内描述","pao":"PAO如6M/12M/24M无则空","expiry":"YYYY-MM-DD无则空","spec":"规格容量","price":"数字无则空","emoji":"一个表情符号"}`;

const DEFAULT_MODELS = 'gemini-2.5-flash-lite,gemini-2.5-flash,gemini-2.0-flash,gemini-1.5-flash-8b';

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

function sleep(ms: number) {
  return new Promise((r) => setTimeout(r, ms));
}

function parseRetryDelayMs(msg: string): number | null {
  const m = msg.match(/retry in ([\d.]+)s/i);
  if (!m) return null;
  const sec = parseFloat(m[1]);
  if (!Number.isFinite(sec) || sec <= 0 || sec > 60) return null;
  return Math.ceil(sec * 1000) + 300;
}

function parseJson(text: string) {
  const cleaned = text.replace(/```json|```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start >= 0 && end > start) return JSON.parse(cleaned.slice(start, end + 1));
  return JSON.parse(cleaned);
}

async function identifyWithGemini(
  model: string,
  key: string,
  image: string,
  mimeType: string
): Promise<Record<string, unknown>> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(key)}`;
  let lastErr = `No response from ${model}`;

  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM }] },
        contents: [{
          role: 'user',
          parts: [
            { text: '识别物品：看包装文字、保质期、PAO 开盖符号、品牌。看不清的字段留空字符串。' },
            { inline_data: { mime_type: mimeType, data: image } },
          ],
        }],
        generationConfig: { maxOutputTokens: 800, temperature: 0.15 },
      }),
    });

    const data = (await res.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      error?: { message?: string };
    };

    if (!res.ok) {
      lastErr = data?.error?.message || `HTTP ${res.status} for ${model}`;
      const delay = parseRetryDelayMs(lastErr);
      if (delay && attempt < 2) {
        await sleep(delay);
        continue;
      }
      throw new Error(lastErr);
    }

    const text = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
    if (!text) throw new Error(`Empty response from ${model}`);
    return parseJson(text);
  }

  throw new Error(lastErr);
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  cors(res);

  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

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

  if (image.length > 4_500_000) {
    return res.status(413).json({
      error: 'Image too large',
      hint: '客户端应先压缩图片再上传',
    });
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

  const quota = /quota|rate limit|429/i.test(lastErr);
  return res.status(quota ? 429 : 500).json({
    error: quota ? 'AI quota exceeded' : 'AI request failed',
    detail: lastErr.slice(0, 200),
    hint: quota
      ? '稍后重试，或更新 GEMINI_API_KEY'
      : 'Check GEMINI_API_KEY at aistudio.google.com/apikey',
  });
}
