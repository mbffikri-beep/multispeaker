import fs from 'fs';
import path from 'path';
import { GoogleGenAI } from '@google/genai';
import { Mp3Encoder } from '@breezystack/lamejs';
import { AVAILABLE_VOICES } from '../constants';

const SAMPLE_DIR = path.resolve(process.cwd(), 'public', 'sample');
const DEFAULT_TTS_MODELS = [
    process.env.TTS_MODEL || 'gemini-3.8-flash-lite-tts',
    'gemini-3.8-flash-tts',
].filter((m, i, arr) => arr.indexOf(m) === i);
const DELAY_BETWEEN_REQUESTS_MS = 22000;
const MAX_RETRIES = 3;
const RETRY_BASE_DELAY_MS = 3000;

function extractPcmFromAudioBuffer(buffer: Buffer): Buffer {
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
                const pcm = buffer.subarray(dataStart, Math.min(buffer.length, dataStart + chunkSize));
                return pcm.subarray(0, pcm.length - (pcm.length % 2));
            }
            offset = dataStart + chunkSize + (chunkSize % 2);
        }
        const fallback = buffer.subarray(44);
        return fallback.subarray(0, fallback.length - (fallback.length % 2));
    }
    return buffer.subarray(0, buffer.length - (buffer.length % 2));
}

function pcmToMp3(pcm: Buffer, sampleRate = 24000, kbps = 96): Buffer {
    const samples = new Int16Array(pcm.buffer, pcm.byteOffset, pcm.length / 2);
    const encoder = new Mp3Encoder(1, sampleRate, kbps);
    const chunks: Uint8Array[] = [];

    for (let i = 0; i < samples.length; i += 1152) {
        const out = encoder.encodeBuffer(samples.subarray(i, i + 1152));
        if (out.length > 0) {
            chunks.push(new Uint8Array(out));
        }
    }

    const end = encoder.flush();
    if (end.length > 0) {
        chunks.push(new Uint8Array(end));
    }

    return Buffer.concat(chunks.map((chunk) => Buffer.from(chunk)));
}

const delay = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function isDailyQuotaError(err: unknown): boolean {
    const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message?: unknown }).message) : '';
    return /per day/i.test(msg);
}

function getRetryDelayMs(err: unknown, attempt: number): number {
    const msg = err && typeof err === 'object' && 'message' in err ? String((err as { message?: unknown }).message) : '';
    const match = msg.match(/retry in\s+(\d+)s/i);
    if (match) {
        const secs = Number(match[1]);
        if (Number.isFinite(secs) && secs > 0 && secs <= 90) {
            return (secs + 2) * 1000;
        }
    }
    return RETRY_BASE_DELAY_MS * attempt;
}

function isTransientError(err: unknown): boolean {
    if (isDailyQuotaError(err)) return false;
    if (!err || typeof err !== 'object') return false;
    const anyErr = err as { status?: unknown; code?: unknown; message?: unknown };
    if (anyErr.status === 429 || anyErr.status === 503 || anyErr.status === 500) return true;
    if (anyErr.code === 429 || anyErr.code === 503) return true;
    const msg = typeof anyErr.message === 'string' ? anyErr.message : '';
    return /\b(429|503|RESOURCE_EXHAUSTED|UNAVAILABLE|rate limit)\b/i.test(msg);
}

async function generateVoiceSample(
    audioAi: GoogleGenAI,
    voiceName: string,
    voiceId: string,
    model: string
): Promise<Buffer> {
    let lastError: unknown;
    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
        try {
            const interaction = await audioAi.interactions.create({
                model,
                input: `Halo, perkenalkan nama saya ${voiceName}.`,
                response_format: { type: 'audio' },
                generation_config: {
                    speech_config: [
                        {
                            language: 'id-ID',
                            voice: voiceId,
                        },
                    ],
                },
                store: false,
            });

            const base64Audio = interaction.output_audio?.data;
            if (!base64Audio) {
                throw new Error(`No audio returned for voice ${voiceName}`);
            }

            const pcm = extractPcmFromAudioBuffer(Buffer.from(base64Audio, 'base64'));
            return pcmToMp3(pcm);
        } catch (err) {
            lastError = err;
            if (isTransientError(err) && attempt < MAX_RETRIES) {
                const waitMs = getRetryDelayMs(err, attempt);
                console.warn(`Transient error for ${voiceName} on ${model} (attempt ${attempt}/${MAX_RETRIES}), retrying in ${Math.round(waitMs / 1000)}s...`);
                await delay(waitMs);
                continue;
            }
            throw err;
        }
    }
    throw lastError;
}

async function main() {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'PLACEHOLDER_API_KEY') {
        console.error('GEMINI_API_KEY is not configured. Please set it in Settings > Secrets.');
        process.exit(1);
    }

    fs.mkdirSync(SAMPLE_DIR, { recursive: true });

    const audioAi = new GoogleGenAI({
        apiKey,
        apiVersion: 'v1beta',
        httpOptions: {
            headers: {
                'User-Agent': 'aistudio-build',
            },
        },
    });

    const args = process.argv.slice(2);
    const filterNames =
        args.length > 0 ? new Set(args.map((a) => a.toLowerCase())) : null;

    const voices = filterNames
        ? AVAILABLE_VOICES.filter((v) => filterNames.has(v.name.toLowerCase()))
        : AVAILABLE_VOICES;

    const exhaustedModels = new Set<string>();
    let generated = 0;
    let skipped = 0;
    let failedVoices: string[] = [];

    for (let i = 0; i < voices.length; i++) {
        const voice = voices[i];
        const outPath = path.join(SAMPLE_DIR, `${voice.name}.mp3`);
        if (fs.existsSync(outPath) && fs.statSync(outPath).size > 0) {
            console.log(`Skipping ${voice.name}.mp3 (already exists)`);
            skipped++;
            continue;
        }

        let mp3: Buffer | null = null;
        let lastErr: unknown;

        for (const model of DEFAULT_TTS_MODELS) {
            if (exhaustedModels.has(model)) continue;
            try {
                console.log(`Generating ${voice.name}.mp3 (${model})...`);
                mp3 = await generateVoiceSample(audioAi, voice.name, voice.id, model);
                break;
            } catch (err) {
                lastErr = err;
                if (isDailyQuotaError(err)) {
                    console.warn(`Daily quota reached for ${model}.`);
                    exhaustedModels.add(model);
                    continue;
                }
                throw err;
            }
        }

        if (!mp3) {
            failedVoices = voices.slice(i).map((v) => v.name).filter((name) => {
                const p = path.join(SAMPLE_DIR, `${name}.mp3`);
                return !(fs.existsSync(p) && fs.statSync(p).size > 0);
            });
            console.error(`Stopped: daily quota exhausted on all TTS models. Remaining (${failedVoices.length}): ${failedVoices.join(', ')}`);
            console.error(lastErr instanceof Error ? lastErr.message : lastErr);
            process.exitCode = 1;
            break;
        }

        fs.writeFileSync(outPath, mp3);
        console.log(`Saved ${voice.name}.mp3 (${mp3.length} bytes)`);
        generated++;

        const hasMoreMissing = voices.slice(i + 1).some((v) => {
            const p = path.join(SAMPLE_DIR, `${v.name}.mp3`);
            return !(fs.existsSync(p) && fs.statSync(p).size > 0);
        });
        if (hasMoreMissing) {
            await delay(DELAY_BETWEEN_REQUESTS_MS);
        }
    }

    console.log(`Done. Generated: ${generated}, Skipped: ${skipped}, Remaining: ${failedVoices.length}.`);
}

main().catch((err) => {
    console.error('Sample generation stopped:', err instanceof Error ? err.message : err);
    process.exit(1);
});
