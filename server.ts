import express from 'express';
import type { Request, Response, NextFunction } from 'express';
import path from 'path';
import { GoogleGenAI } from '@google/genai';

const PORT = Number(process.env.PORT) || 3000;
const STANDARD_TTS_MODEL = 'gemini-3.8-flash-lite-tts';
const EXPRESSIVE_TTS_MODEL = 'gemini-3.8-flash-tts';
const MAX_TEXT_LENGTH = 5000;
const MAX_STYLE_LENGTH = 300;
const MAX_EXPRESSION_LENGTH = 150;
const MAX_RETRIES = 4;
const RETRY_DELAY_MS = 1500;
const MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9.\-]{2,80}$/i;
const DEPRECATED_MODELS = new Set([
  'gemini-1.5-flash',
  'gemini-1.5-pro',
  'gemini-pro',
  'gemini-2.0-flash',
  'gemini-2.0-pro',
  'gemini-2.0-flash-thinking',
]);

const CANONICAL_VOICES = new Map<string, string>([
  // Latest Gemini 3.8 characters
  ['bodi', 'Bodi'],
  ['lumi', 'Lumi'],
  ['sola', 'Sola'],
  ['koda', 'Koda'],
  ['nika', 'Nika'],
  ['tavi', 'Tavi'],
  ['kira', 'Kira'],
  ['ludo', 'Ludo'],
  ['mako', 'Mako'],
  ['brio', 'Brio'],
  ['jori', 'Jori'],
  ['rami', 'Rami'],
  ['enzo', 'Enzo'],
  ['riko', 'Riko'],
  ['sami', 'Sami'],
  ['gero', 'Gero'],
  ['neno', 'Neno'],
  ['olin', 'Olin'],
  ['daro', 'Daro'],
  ['fola', 'Fola'],
  ['hali', 'Hali'],
  ['arlo', 'Arlo'],
  ['cleo', 'Cleo'],
  ['finn', 'Finn'],
  ['enya', 'Enya'],
  ['jett', 'Jett'],
  ['knox', 'Knox'],
  ['cruz', 'Cruz'],
  ['elio', 'Elio'],
  ['tova', 'Tova'],
  // Legacy prebuilt voices (kept for backwards compatibility with imported scripts)
  ['achernar', 'Achernar'],
  ['achird', 'Achird'],
  ['algenib', 'Algenib'],
  ['algieba', 'Algieba'],
  ['alnilam', 'Alnilam'],
  ['aoede', 'Aoede'],
  ['autonoe', 'Autonoe'],
  ['callirrhoe', 'Callirrhoe'],
  ['charon', 'Charon'],
  ['despina', 'Despina'],
  ['enceladus', 'Enceladus'],
  ['erinome', 'Erinome'],
  ['fenrir', 'Fenrir'],
  ['gacrux', 'Gacrux'],
  ['iapetus', 'Iapetus'],
  ['kore', 'Kore'],
  ['laomedeia', 'Laomedeia'],
  ['leda', 'Leda'],
  ['orus', 'Orus'],
  ['puck', 'Puck'],
  ['pulcherrima', 'Pulcherrima'],
  ['rasalgethi', 'Rasalgethi'],
  ['sadachbia', 'Sadachbia'],
  ['sadaltager', 'Sadaltager'],
  ['schedar', 'Schedar'],
  ['sulafat', 'Sulafat'],
  ['umbriel', 'Umbriel'],
  ['vindemiatrix', 'Vindemiatrix'],
  ['zephyr', 'Zephyr'],
  ['zubenelgenubi', 'Zubenelgenubi'],
]);

const VOCAL_TAG_PATTERN = /<(?:laugh|sigh|gasp|breath|cough|short pause)>/i;

// speechMetadata and speechConfig require v1beta (SDK 3.0+ defaults to v1).
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function extractPcmFromAudioBuffer(buffer: Buffer): Buffer {
  // Gemini 3.8 TTS unary generateContent returns a WAV file (RIFF header + PCM).
  // Strip the WAV header so the client receives raw 24kHz mono 16-bit LE PCM.
  if (
    buffer.length >= 44 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WAVE'
  ) {
    let offset = 12;
    while (offset + 8 <= buffer.length) {
      const chunkId = buffer.subarray(offset, offset + 4).toString('ascii');
      const chunkSize = buffer.readUInt32LE(offset + 4);
      const dataStart = offset + 8;
      if (chunkId === 'data') {
        const dataEnd = Math.min(buffer.length, dataStart + chunkSize);
        const pcm = buffer.subarray(dataStart, dataEnd);
        return pcm.subarray(0, pcm.length - (pcm.length % 2));
      }
      offset = dataStart + chunkSize + (chunkSize % 2);
    }
    const fallback = buffer.subarray(44);
    return fallback.subarray(0, fallback.length - (fallback.length % 2));
  }

  return buffer.subarray(0, buffer.length - (buffer.length % 2));
}

function buildSpeechStyle(options: {
  style?: string;
  expression?: string;
  pitch?: number;
  speakingRate?: number;
}): string | undefined {
  const descriptors: string[] = [];

  if (options.style) {
    descriptors.push(options.style);
  }
  if (options.expression) {
    descriptors.push(`expression: ${options.expression}`);
  }

  const { pitch, speakingRate } = options;
  if (typeof pitch === 'number' && Number.isFinite(pitch) && pitch !== 0) {
    if (pitch >= 10) {
      descriptors.push('speak in a noticeably higher-pitched voice');
    } else if (pitch > 0) {
      descriptors.push('speak in a slightly higher-pitched voice');
    } else if (pitch <= -10) {
      descriptors.push('speak in a noticeably deeper, lower-pitched voice');
    } else {
      descriptors.push('speak in a slightly deeper, lower-pitched voice');
    }
  }

  if (typeof speakingRate === 'number' && Number.isFinite(speakingRate) && speakingRate !== 1) {
    if (speakingRate >= 2.0) {
      descriptors.push('at a very fast speaking pace');
    } else if (speakingRate > 1.15) {
      descriptors.push('at a brisk, faster speaking pace');
    } else if (speakingRate <= 0.6) {
      descriptors.push('at a very slow, deliberate speaking pace');
    } else if (speakingRate < 0.9) {
      descriptors.push('at a calm, slower speaking pace');
    }
  }

  return descriptors.length > 0 ? descriptors.join(', ') : undefined;
}

function extractErrorDetails(err: unknown): { status: number; message: string } {
  if (err && typeof err === 'object') {
    const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
    const status =
      typeof anyErr.status === 'number' && anyErr.status >= 400 && anyErr.status < 600
        ? anyErr.status
        : typeof anyErr.code === 'number' && anyErr.code >= 400 && anyErr.code < 600
          ? anyErr.code
          : 500;
    const message =
      typeof anyErr.message === 'string' && anyErr.message.trim()
        ? anyErr.message
        : 'Failed to generate speech.';
    return { status, message };
  }
  return { status: 500, message: 'Failed to generate speech.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/tts/generate', async (req: Request, res: Response) => {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
      res.status(500).json({
        error: 'GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.',
      });
      return;
    }

    const body = req.body as {
      text?: unknown;
      voice?: unknown;
      pitch?: unknown;
      speakingRate?: unknown;
      style?: unknown;
      expression?: unknown;
      model?: unknown;
    } | null;

    if (!body || typeof body !== 'object') {
      res.status(400).json({ error: 'Invalid request body.' });
      return;
    }

    const rawText = typeof body.text === 'string' ? body.text.trim() : '';
    if (!rawText) {
      res.status(400).json({ error: 'Text is required.' });
      return;
    }
    if (rawText.length > MAX_TEXT_LENGTH) {
      res.status(400).json({ error: `Text must be ${MAX_TEXT_LENGTH} characters or fewer.` });
      return;
    }

    const rawVoiceKey = typeof body.voice === 'string' ? body.voice.trim().toLowerCase() : '';
    const canonicalVoice = CANONICAL_VOICES.get(rawVoiceKey);
    if (!canonicalVoice) {
      res.status(400).json({ error: 'A valid voice ID is required.' });
      return;
    }

    let styleText: string | undefined;
    if (body.style !== undefined) {
      if (typeof body.style !== 'string') {
        res.status(400).json({ error: 'Style must be a string.' });
        return;
      }
      const trimmedStyle = body.style.trim();
      if (trimmedStyle.length > MAX_STYLE_LENGTH) {
        res.status(400).json({ error: `Style must be ${MAX_STYLE_LENGTH} characters or fewer.` });
        return;
      }
      if (trimmedStyle) {
        styleText = trimmedStyle;
      }
    }

    let expressionText: string | undefined;
    if (body.expression !== undefined) {
      if (typeof body.expression !== 'string') {
        res.status(400).json({ error: 'Expression must be a string.' });
        return;
      }
      const trimmedExpression = body.expression.trim();
      if (trimmedExpression.length > MAX_EXPRESSION_LENGTH) {
        res.status(400).json({ error: `Expression must be ${MAX_EXPRESSION_LENGTH} characters or fewer.` });
        return;
      }
      if (trimmedExpression) {
        expressionText = trimmedExpression;
      }
    }

    let pitch: number | undefined;
    if (body.pitch !== undefined) {
      if (typeof body.pitch !== 'number' || !Number.isFinite(body.pitch) || body.pitch < -20 || body.pitch > 20) {
        res.status(400).json({ error: 'Pitch must be a number between -20 and 20.' });
        return;
      }
      pitch = body.pitch;
    }

    let speakingRate: number | undefined;
    if (body.speakingRate !== undefined) {
      if (
        typeof body.speakingRate !== 'number' ||
        !Number.isFinite(body.speakingRate) ||
        body.speakingRate < 0.25 ||
        body.speakingRate > 4
      ) {
        res.status(400).json({ error: 'Speaking rate must be a number between 0.25 and 4.' });
        return;
      }
      speakingRate = body.speakingRate;
    }

    const combinedStyle = buildSpeechStyle({
      style: styleText,
      expression: expressionText,
      pitch,
      speakingRate,
    });

    let requestedModel: string | undefined;
    if (body.model !== undefined) {
      if (typeof body.model !== 'string') {
        res.status(400).json({ error: 'Model must be a string.' });
        return;
      }
      const normalizedModel = body.model.trim().replace(/^models\//i, '');
      if (normalizedModel && normalizedModel.toLowerCase() !== 'auto') {
        if (!MODEL_ID_PATTERN.test(normalizedModel)) {
          res.status(400).json({
            error: 'Invalid model ID format. Use letters, numbers, dots, and hyphens (3–81 characters).',
          });
          return;
        }
        if (DEPRECATED_MODELS.has(normalizedModel.toLowerCase())) {
          res.status(400).json({
            error: `Model "${normalizedModel}" is deprecated. Please use gemini-3.8-flash-lite-tts or gemini-3.8-flash-tts.`,
          });
          return;
        }
        requestedModel = normalizedModel;
      }
    }

    const usesExpressiveControls =
      Boolean(styleText || expressionText) || VOCAL_TAG_PATTERN.test(rawText);
    const selectedModel =
      requestedModel || (usesExpressiveControls ? EXPRESSIVE_TTS_MODEL : STANDARD_TTS_MODEL);

    const textPart = combinedStyle
      ? { text: rawText, speechMetadata: { style: combinedStyle } }
      : { text: rawText };

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        const response = await ttsAi.models.generateContent({
          model: selectedModel,
          contents: [
            {
              role: 'user',
              parts: [textPart],
            },
          ],
          config: {
            responseModalities: ['AUDIO'],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: canonicalVoice },
              },
            },
          },
        });

        const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
        if (!base64Audio) {
          res.status(502).json({ error: 'Invalid API response: audio data not found.' });
          return;
        }

        const audioBytes = Buffer.from(base64Audio, 'base64');
        const pcmBytes = extractPcmFromAudioBuffer(audioBytes);

        res.setHeader('Content-Type', 'application/octet-stream');
        res.setHeader('Cache-Control', 'no-store');
        res.send(pcmBytes);
        return;
      } catch (error) {
        const { status, message } = extractErrorDetails(error);
        const isTransient = status === 429 || status === 503;

        if (isTransient && attempt < MAX_RETRIES) {
          await delay(RETRY_DELAY_MS * attempt);
          continue;
        }

        console.error(`TTS generation failed (attempt ${attempt}/${MAX_RETRIES}):`, error);
        res.status(status).json({ error: message });
        return;
      }
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.use((req: Request, res: Response, next: NextFunction) => {
      if (req.method !== 'GET' || req.path.startsWith('/api/')) {
        next();
        return;
      }
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
