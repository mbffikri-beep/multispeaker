import type { VoiceOption } from './types';

export const AVAILABLE_VOICES: VoiceOption[] = [
    // Tutor
    { id: 'Bodi', name: 'Bodi', category: 'Tutor', description: 'Quiet and intimate.', pitch: 'Low pitch', gender: 'male' },
    { id: 'Lumi', name: 'Lumi', category: 'Tutor', description: 'Warm and approachable.', pitch: 'Low pitch', gender: 'female' },
    { id: 'Sola', name: 'Sola', category: 'Tutor', description: 'Gentle and relaxed.', pitch: 'Very high pitch', gender: 'female' },

    // Commercial Voiceover
    { id: 'Koda', name: 'Koda', category: 'Commercial Voiceover', description: 'Direct and helpful.', pitch: 'Medium-low pitch', gender: 'male' },
    { id: 'Nika', name: 'Nika', category: 'Commercial Voiceover', description: 'Warm and approachable.', pitch: 'Medium pitch', gender: 'female' },
    { id: 'Tavi', name: 'Tavi', category: 'Commercial Voiceover', description: 'Quiet and intimate.', pitch: 'Medium-high pitch', gender: 'female' },

    // Instructional
    { id: 'Kira', name: 'Kira', category: 'Instructional', description: 'Cool and confident.', pitch: 'Medium pitch', gender: 'female' },
    { id: 'Ludo', name: 'Ludo', category: 'Instructional', description: 'Confident and clear.', pitch: 'Low pitch', gender: 'male' },
    { id: 'Mako', name: 'Mako', category: 'Instructional', description: 'Energetic and colorful.', pitch: 'Low pitch', gender: 'male' },

    // Podcast
    { id: 'Brio', name: 'Brio', category: 'Podcast', description: 'Quiet and intimate.', pitch: 'Medium-low pitch', gender: 'male' },
    { id: 'Jori', name: 'Jori', category: 'Podcast', description: 'Warm and approachable.', pitch: 'Medium-low pitch', gender: 'female' },
    { id: 'Rami', name: 'Rami', category: 'Podcast', description: 'Warm and approachable.', pitch: 'Low pitch', gender: 'male' },

    // Storyteller
    { id: 'Enzo', name: 'Enzo', category: 'Storyteller', description: 'Crisp and eager.', pitch: 'Low pitch', gender: 'male' },
    { id: 'Riko', name: 'Riko', category: 'Storyteller', description: 'Confident and clear.', pitch: 'Deep pitch', gender: 'male' },
    { id: 'Sami', name: 'Sami', category: 'Storyteller', description: 'Cool and confident.', pitch: 'Low pitch', gender: 'female' },

    // Digital Assistant
    { id: 'Gero', name: 'Gero', category: 'Digital Assistant', description: 'Clear and friendly.', pitch: 'Low pitch', gender: 'male' },
    { id: 'Neno', name: 'Neno', category: 'Digital Assistant', description: 'Deep and velvety.', pitch: 'Deep pitch', gender: 'male' },
    { id: 'Olin', name: 'Olin', category: 'Digital Assistant', description: 'Light and precise.', pitch: 'Low pitch', gender: 'male' },

    // Call Center
    { id: 'Daro', name: 'Daro', category: 'Call Center', description: 'Confident and clear.', pitch: 'Low pitch', gender: 'male' },
    { id: 'Fola', name: 'Fola', category: 'Call Center', description: 'Clear and friendly.', pitch: 'Medium pitch', gender: 'female' },
    { id: 'Hali', name: 'Hali', category: 'Call Center', description: 'Calm and comforting.', pitch: 'Medium-high pitch', gender: 'female' },

    // Concierge
    { id: 'Arlo', name: 'Arlo', category: 'Concierge', description: 'Confident and clear.', pitch: 'Deep pitch', gender: 'male' },
    { id: 'Cleo', name: 'Cleo', category: 'Concierge', description: 'Warm and engaging.', pitch: 'Medium-high pitch', gender: 'female' },
    { id: 'Finn', name: 'Finn', category: 'Concierge', description: 'Warm and approachable.', pitch: 'Low pitch', gender: 'male' },

    // Tech Support
    { id: 'Enya', name: 'Enya', category: 'Tech Support', description: 'Direct and professional.', pitch: 'Medium pitch', gender: 'female' },
    { id: 'Jett', name: 'Jett', category: 'Tech Support', description: 'Warm and empathetic.', pitch: 'Deep pitch', gender: 'male' },
    { id: 'Knox', name: 'Knox', category: 'Tech Support', description: 'Warm and conversational.', pitch: 'Low pitch', gender: 'male' },

    // Professional
    { id: 'Cruz', name: 'Cruz', category: 'Professional', description: 'Poised and professional.', pitch: 'Deep pitch', gender: 'male' },
    { id: 'Elio', name: 'Elio', category: 'Professional', description: 'Calm and comforting.', pitch: 'Medium pitch', gender: 'male' },
    { id: 'Tova', name: 'Tova', category: 'Professional', description: 'Resonant and soothing.', pitch: 'Medium-low pitch', gender: 'female' },
];

export const VOICE_CATEGORIES: string[] = Array.from(
    new Set(AVAILABLE_VOICES.map((voice) => voice.category))
);

export const STYLE_PRESETS: { label: string; value: string }[] = [
    { label: 'Natural (Default)', value: '' },
    { label: 'Friendly', value: 'friendly, warm, and welcoming delivery' },
    { label: 'Warm & Conversational', value: 'warm, natural conversational delivery' },
    { label: 'Podcast Host', value: 'enthusiastic, engaging podcast host' },
    { label: 'Storyteller', value: 'expressive, immersive storyteller' },
    { label: 'News Anchor', value: 'clear, authoritative news anchor' },
    { label: 'Commercial Promo', value: 'bright, upbeat commercial voiceover' },
    { label: 'Calm & Soothing', value: 'calm, gentle, soothing narration' },
    { label: 'Whispered & Intimate', value: 'soft whispered, intimate delivery' },
];

export const EXPRESSION_OPTIONS: { label: string; value: string }[] = [
    { label: 'Neutral', value: '' },
    { label: 'Cheerful', value: 'cheerful and upbeat' },
    { label: 'Excited', value: 'excited and energetic' },
    { label: 'Warm & Empathetic', value: 'warm and empathetic' },
    { label: 'Calm', value: 'calm and relaxed' },
    { label: 'Serious', value: 'serious and focused' },
    { label: 'Sad', value: 'melancholic and gentle' },
    { label: 'Surprised', value: 'surprised and expressive' },
    { label: 'Dramatic', value: 'dramatic and intense' },
    { label: 'Playful', value: 'playful and light' },
];

export const VOCAL_EXPRESSION_TAGS: { label: string; tag: string }[] = [
    { label: 'Laugh', tag: '<laugh>' },
    { label: 'Sigh', tag: '<sigh>' },
    { label: 'Gasp', tag: '<gasp>' },
    { label: 'Breath', tag: '<breath>' },
    { label: 'Cough', tag: '<cough>' },
    { label: 'Pause', tag: '<short pause>' },
];

export const TTS_MODEL_STORAGE_KEY = 'gemini_tts_selected_model';

export interface TtsModelPreset {
    id: string;
    name: string;
    badge: string;
    description: string;
}

export const TTS_MODEL_PRESETS: TtsModelPreset[] = [
    {
        id: 'auto',
        name: 'Auto',
        badge: 'Recommended',
        description:
            'Uses gemini-3.8-flash-lite-tts for standard text and automatically switches to gemini-3.8-flash-tts when style, expression, or vocal tags are used.',
    },
    {
        id: 'gemini-3.8-flash-lite-tts',
        name: 'Gemini 3.8 Flash Lite TTS',
        badge: 'Fast',
        description:
            'High-efficiency, low-latency model ideal for general narration, quick previews, and high-throughput speech generation.',
    },
    {
        id: 'gemini-3.8-flash-tts',
        name: 'Gemini 3.8 Flash TTS',
        badge: 'Expressive',
        description:
            'Flagship model for rich style directions, emotional delivery, storytelling, and inline vocal reactions like <laugh> or <gasp>.',
    },
];