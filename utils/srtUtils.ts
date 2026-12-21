export interface SrtSegment {
    text: string;
    duration: number;
    speaker?: string;
}

const VOCAL_TAGS_REGEX = /<(?:laugh|sigh|gasp|breath|cough|short pause)>/gi;

/**
 * Strips inline vocal expression tags from text so subtitles remain readable.
 */
export function cleanCaptionText(text: string): string {
    return text
        .replace(VOCAL_TAGS_REGEX, ' ')
        .replace(/[ \t]+/g, ' ')
        .replace(/\s+([,.!?;:])/g, '$1')
        .trim();
}

/**
 * Formats seconds into standard SubRip (SRT) timestamp format: HH:MM:SS,mmm
 */
export function formatSrtTimestamp(seconds: number): string {
    const safeSeconds = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
    const totalMs = Math.round(safeSeconds * 1000);
    const ms = totalMs % 1000;
    const totalSecs = Math.floor(totalMs / 1000);
    const secs = totalSecs % 60;
    const totalMins = Math.floor(totalSecs / 60);
    const mins = totalMins % 60;
    const hours = Math.floor(totalMins / 60);

    const pad2 = (n: number) => String(n).padStart(2, '0');
    const pad3 = (n: number) => String(n).padStart(3, '0');

    return `${pad2(hours)}:${pad2(mins)}:${pad2(secs)},${pad3(ms)}`;
}

/**
 * Wraps caption text cleanly to a maximum line length for better readability.
 */
function wrapCaptionLines(text: string, maxCharsPerLine = 42): string {
    const words = text.split(/\s+/).filter(Boolean);
    if (words.length === 0) return '';

    const lines: string[] = [];
    let currentLine = '';

    for (const word of words) {
        if (!currentLine) {
            currentLine = word;
        } else if (currentLine.length + 1 + word.length <= maxCharsPerLine) {
            currentLine = `${currentLine} ${word}`;
        } else {
            lines.push(currentLine);
            currentLine = word;
        }
    }

    if (currentLine) {
        lines.push(currentLine);
    }

    return lines.join('\n');
}

/**
 * Splits long text into natural sentence/phrase caption chunks.
 */
function splitTextIntoChunks(text: string, maxChunkChars = 84): string[] {
    const cleaned = cleanCaptionText(text);
    if (!cleaned) return [];

    const sentences = cleaned
        .split(/(?<=[.!?])\s+|\n+/)
        .map((s) => s.trim())
        .filter(Boolean);

    const chunks: string[] = [];

    for (const sentence of sentences) {
        if (sentence.length <= maxChunkChars) {
            chunks.push(sentence);
            continue;
        }

        const words = sentence.split(/\s+/);
        let current = '';
        for (const word of words) {
            if (!current) {
                current = word;
            } else if (current.length + 1 + word.length <= maxChunkChars) {
                current = `${current} ${word}`;
            } else {
                chunks.push(current);
                current = word;
            }
        }
        if (current) {
            chunks.push(current);
        }
    }

    return chunks;
}

/**
 * Builds an SRT file string from explicit timed segments (ideal for Multi Speaker).
 */
export function buildSrtFromSegments(segments: SrtSegment[]): string {
    const entries: string[] = [];
    let currentTime = 0;
    let index = 1;

    for (const segment of segments) {
        const cleaned = cleanCaptionText(segment.text);
        const duration = Math.max(0, segment.duration);
        if (!cleaned || duration <= 0) {
            currentTime += duration;
            continue;
        }

        const startTime = currentTime;
        const endTime = currentTime + duration;
        currentTime = endTime;

        const captionBody = segment.speaker
            ? `${segment.speaker}: ${cleaned}`
            : cleaned;

        entries.push(
            `${index}\n${formatSrtTimestamp(startTime)} --> ${formatSrtTimestamp(endTime)}\n${wrapCaptionLines(captionBody)}`
        );
        index++;
    }

    return entries.join('\n\n') + (entries.length > 0 ? '\n' : '');
}

/**
 * Builds an SRT file string for single-speaker text distributed proportionally across audio duration.
 */
export function buildSrtFromText(text: string, totalDuration: number): string {
    const chunks = splitTextIntoChunks(text);
    if (chunks.length === 0 || totalDuration <= 0) {
        return '';
    }

    const totalWeight = chunks.reduce((sum, chunk) => sum + Math.max(1, chunk.length), 0);
    const segments: SrtSegment[] = chunks.map((chunk) => ({
        text: chunk,
        duration: (Math.max(1, chunk.length) / totalWeight) * totalDuration,
    }));

    return buildSrtFromSegments(segments);
}

/**
 * Creates a downloadable SRT Blob from an SRT string.
 */
export function createSrtBlob(srtContent: string): Blob {
    return new Blob([srtContent], { type: 'text/plain;charset=utf-8' });
}
