import { TTS_MODEL_STORAGE_KEY, TTS_MODEL_PRESETS } from '../constants';

export const DEPRECATED_MODELS = new Set([
    'gemini-1.5-flash',
    'gemini-1.5-pro',
    'gemini-pro',
    'gemini-2.0-flash',
    'gemini-2.0-pro',
    'gemini-2.0-flash-thinking',
]);

const MODEL_ID_PATTERN = /^[a-z0-9][a-z0-9.\-]{2,80}$/i;

export function normalizeModelId(input: string): string {
    return input.trim().replace(/^models\//i, '');
}

export function validateCustomModelId(input: string): string | null {
    const normalized = normalizeModelId(input);
    if (!normalized) {
        return 'Please enter a model name.';
    }
    if (!MODEL_ID_PATTERN.test(normalized)) {
        return 'Model ID can only contain letters, numbers, dots, and hyphens (3–81 characters).';
    }
    if (DEPRECATED_MODELS.has(normalized.toLowerCase())) {
        return `Model "${normalized}" is deprecated. Please use a newer Gemini TTS model such as gemini-3.8-flash-lite-tts or gemini-3.8-flash-tts.`;
    }
    return null;
}

export function getSelectedTtsModel(): string {
    try {
        const stored = window.localStorage.getItem(TTS_MODEL_STORAGE_KEY);
        if (!stored) return 'auto';
        const normalized = normalizeModelId(stored);
        if (!normalized || normalized.toLowerCase() === 'auto') return 'auto';
        if (validateCustomModelId(normalized)) return 'auto';
        return normalized;
    } catch {
        return 'auto';
    }
}

export function setSelectedTtsModel(model: string): void {
    const normalized = normalizeModelId(model);
    const valueToStore = !normalized || normalized.toLowerCase() === 'auto' ? 'auto' : normalized;
    try {
        window.localStorage.setItem(TTS_MODEL_STORAGE_KEY, valueToStore);
    } catch {
        // Ignore storage write failures (e.g. private browsing restrictions).
    }
}

export function getModelDisplayLabel(modelId: string): string {
    const preset = TTS_MODEL_PRESETS.find((p) => p.id === modelId);
    if (preset) {
        return preset.id === 'auto' ? 'Auto (Flash Lite / Flash TTS)' : `${preset.name} (${preset.id})`;
    }
    return modelId;
}
