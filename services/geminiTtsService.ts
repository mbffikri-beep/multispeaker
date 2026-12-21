import { getSelectedTtsModel, normalizeModelId } from '../utils/modelPreferences';

export interface GenerateSpeechOptions {
    pitch?: number;
    speakingRate?: number;
    style?: string;
    expression?: string;
    model?: string;
}

export const generateSpeech = async (
    text: string,
    voice: string,
    options: GenerateSpeechOptions = {}
): Promise<ArrayBuffer> => {
    const rawModel = options.model ?? getSelectedTtsModel();
    const normalizedModel = normalizeModelId(rawModel);
    const model =
        normalizedModel && normalizedModel.toLowerCase() !== 'auto'
            ? normalizedModel
            : undefined;

    const response = await fetch('/api/tts/generate', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify({
            text,
            voice,
            pitch: options.pitch,
            speakingRate: options.speakingRate,
            style: options.style,
            expression: options.expression,
            model,
        }),
    });

    if (!response.ok) {
        let errorMessage = `API request failed with status ${response.status}`;
        try {
            const errorData = await response.json();
            if (errorData && typeof errorData.error === 'string' && errorData.error.trim()) {
                errorMessage = errorData.error;
            }
        } catch {
            const errorText = await response.text().catch(() => '');
            if (errorText.trim()) {
                errorMessage = `${errorMessage}: ${errorText}`;
            }
        }
        throw new Error(errorMessage);
    }

    return response.arrayBuffer();
};