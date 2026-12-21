import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import { LoadingSpinnerIcon, MagicWandIcon, SettingsIcon } from '../components/icons/Icons';
import AudioPlayer from '../components/AudioPlayer';
import {
    AVAILABLE_VOICES,
    VOICE_CATEGORIES,
    STYLE_PRESETS,
    EXPRESSION_OPTIONS,
    VOCAL_EXPRESSION_TAGS,
} from '../constants';
import { generateSpeech } from '../services/geminiTtsService';
import { createAudioBufferFromPcm, audioBufferToMp3 } from '../utils/audioUtils';
import { buildSrtFromText, createSrtBlob } from '../utils/srtUtils';
import type { VoiceOption } from '../types';

const MAX_TEXT_LENGTH = 3000;

const SingleSpeakerPage: React.FC = () => {
    const [text, setText] = useState<string>('Halo! Anda dapat menggunakan Gemini untuk mengubah teks menjadi ucapan dengan suara alami.');
    const [selectedVoice, setSelectedVoice] = useState<string>(AVAILABLE_VOICES[0].id);
    const [stylePreset, setStylePreset] = useState<string>('');
    const [customStyle, setCustomStyle] = useState<string>('');
    const [expression, setExpression] = useState<string>('');
    const [pitch, setPitch] = useState(0);
    const [speakingRate, setSpeakingRate] = useState(1.0);
    const [showSettings, setShowSettings] = useState(false);

    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
    const [generatedSrtUrl, setGeneratedSrtUrl] = useState<string | null>(null);
    const [generatedDuration, setGeneratedDuration] = useState<number>(0);
    const [error, setError] = useState<string | null>(null);

    const textareaRef = useRef<HTMLTextAreaElement>(null);
    const audioUrlRef = useRef<string | null>(null);
    const srtUrlRef = useRef<string | null>(null);

    useEffect(() => {
        return () => {
            if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
            if (srtUrlRef.current) URL.revokeObjectURL(srtUrlRef.current);
        };
    }, []);

    const currentVoice = useMemo(
        () => AVAILABLE_VOICES.find((v) => v.id === selectedVoice) || AVAILABLE_VOICES[0],
        [selectedVoice]
    );

    const handleStylePresetChange = (value: string) => {
        setStylePreset(value);
        setCustomStyle(value);
    };

    const handleInsertVocalTag = useCallback((tag: string) => {
        const textarea = textareaRef.current;
        if (!textarea) {
            setText((prev) => `${prev}${prev && !prev.endsWith(' ') ? ' ' : ''}${tag} `.slice(0, MAX_TEXT_LENGTH));
            return;
        }

        const start = textarea.selectionStart ?? text.length;
        const end = textarea.selectionEnd ?? text.length;
        const before = text.slice(0, start);
        const after = text.slice(end);
        const prefixSpace = before.length > 0 && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
        const suffixSpace = after.length > 0 && !after.startsWith(' ') && !after.startsWith('\n') ? ' ' : '';
        const inserted = `${prefixSpace}${tag}${suffixSpace}`;
        const nextText = `${before}${inserted}${after}`.slice(0, MAX_TEXT_LENGTH);

        setText(nextText);
        requestAnimationFrame(() => {
            textarea.focus();
            const cursorPos = Math.min(start + inserted.length, nextText.length);
            textarea.setSelectionRange(cursorPos, cursorPos);
        });
    }, [text]);

    const handleGenerate = useCallback(async () => {
        if (!text.trim()) {
            setError('Please enter some text to generate audio.');
            return;
        }

        setIsGenerating(true);
        setError(null);

        try {
            const effectiveStyle = customStyle.trim() || undefined;
            const effectiveExpression = expression.trim() || undefined;
            const pcmData = await generateSpeech(text, selectedVoice, {
                pitch,
                speakingRate,
                style: effectiveStyle,
                expression: effectiveExpression,
            });
            const audioBuffer = createAudioBufferFromPcm(pcmData);
            const mp3Blob = audioBufferToMp3(audioBuffer);
            const mp3Url = URL.createObjectURL(mp3Blob);

            const srtContent = buildSrtFromText(text, audioBuffer.duration);
            const srtUrl = srtContent ? URL.createObjectURL(createSrtBlob(srtContent)) : null;

            if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
            if (srtUrlRef.current) URL.revokeObjectURL(srtUrlRef.current);

            audioUrlRef.current = mp3Url;
            srtUrlRef.current = srtUrl;

            setGeneratedAudioUrl(mp3Url);
            setGeneratedSrtUrl(srtUrl);
            setGeneratedDuration(audioBuffer.duration);
        } catch (err) {
            console.error("Failed to generate audio:", err);
            setError(err instanceof Error ? err.message : "An unknown error occurred.");
        } finally {
            setIsGenerating(false);
        }
    }, [text, selectedVoice, pitch, speakingRate, customStyle, expression]);

    return (
        <div className="space-y-8 pb-10">
            <header className="border-b border-gray-800 pb-5">
                <h1 className="text-3xl font-bold text-white tracking-tight">Single Speaker Studio</h1>
                <p className="text-gray-400 mt-1">
                    Generate expressive single-voice audio with character selection, style directions, and vocal reactions.
                </p>
            </header>

            <div className="bg-gray-800/90 rounded-xl border border-gray-700 p-4 sm:p-6 shadow-sm space-y-5">
                <div className="relative">
                    <div className="flex flex-wrap justify-between items-center gap-2 mb-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-xs text-gray-400 mr-1">Insert Expression:</span>
                            {VOCAL_EXPRESSION_TAGS.map((item) => (
                                <button
                                    key={item.tag}
                                    type="button"
                                    onClick={() => handleInsertVocalTag(item.tag)}
                                    className="px-2 py-0.5 text-xs font-mono bg-gray-700/70 hover:bg-purple-600/80 text-gray-200 rounded border border-gray-600 transition-colors"
                                    title={`Insert ${item.tag} at cursor`}
                                >
                                    {item.tag}
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center text-xs text-gray-400 pr-1 font-mono">
                            <span>{text.length} / {MAX_TEXT_LENGTH}</span>
                            <button
                                type="button"
                                onClick={() => setText('')}
                                className="ml-4 hover:text-white transition-colors font-sans"
                                disabled={!text}
                            >
                                Clear Text
                            </button>
                        </div>
                    </div>
                    <textarea
                        ref={textareaRef}
                        id="text-input"
                        value={text}
                        onChange={(e) => setText(e.target.value)}
                        placeholder="Enter text here... Use tags like <laugh> or <short pause> for inline vocal expressions."
                        rows={7}
                        maxLength={MAX_TEXT_LENGTH}
                        className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3.5 py-2.5 focus:ring-2 focus:ring-purple-500 focus:outline-none resize-y"
                    />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-start">
                    <div className="md:col-span-2">
                        <label htmlFor="voice-select" className="block text-sm font-medium text-gray-300 mb-1">
                            Character Voice
                        </label>
                        <select
                            id="voice-select"
                            value={selectedVoice}
                            onChange={(e) => setSelectedVoice(e.target.value)}
                            className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        >
                            {VOICE_CATEGORIES.map((category) => (
                                <optgroup key={category} label={category}>
                                    {AVAILABLE_VOICES.filter((v: VoiceOption) => v.category === category).map((voice: VoiceOption) => (
                                        <option key={voice.id} value={voice.id}>
                                            {voice.name} — {voice.description} ({voice.pitch})
                                        </option>
                                    ))}
                                </optgroup>
                            ))}
                        </select>
                        <p className="mt-1.5 text-xs text-gray-400">
                            <span className="text-purple-300 font-medium">{currentVoice.category}</span>
                            {' · '}
                            {currentVoice.description}
                            {' · '}
                            {currentVoice.pitch}
                        </p>
                    </div>
                    <div className="md:pt-6">
                        <button
                            type="button"
                            onClick={() => setShowSettings(!showSettings)}
                            className="w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-gray-200 bg-gray-700/60 border border-gray-600 rounded-lg hover:bg-gray-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500 transition-colors"
                        >
                            <SettingsIcon />
                            <span>Settings</span>
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4 border-t border-gray-700/80">
                    <div>
                        <label htmlFor="style-preset-select" className="block text-sm font-medium text-gray-300 mb-1">
                            Style
                        </label>
                        <select
                            id="style-preset-select"
                            value={stylePreset}
                            onChange={(e) => handleStylePresetChange(e.target.value)}
                            className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-none mb-2"
                        >
                            {STYLE_PRESETS.map((preset) => (
                                <option key={preset.label} value={preset.value}>
                                    {preset.label}
                                </option>
                            ))}
                        </select>
                        <input
                            id="custom-style-input"
                            type="text"
                            value={customStyle}
                            onChange={(e) => {
                                setCustomStyle(e.target.value);
                                if (e.target.value !== stylePreset) {
                                    setStylePreset('');
                                }
                            }}
                            maxLength={300}
                            placeholder="Custom style (e.g., whispered, dramatic, fast-paced)"
                            className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        />
                    </div>

                    <div>
                        <label htmlFor="expression-select" className="block text-sm font-medium text-gray-300 mb-1">
                            Expression
                        </label>
                        <select
                            id="expression-select"
                            value={expression}
                            onChange={(e) => setExpression(e.target.value)}
                            className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        >
                            {EXPRESSION_OPTIONS.map((option) => (
                                <option key={option.label} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                        <p className="mt-2 text-xs text-gray-400">
                            Sets the overall emotional tone. Use tags above like <code className="text-purple-300">&lt;laugh&gt;</code> or <code className="text-purple-300">&lt;gasp&gt;</code> inside your text for point-in-time reactions.
                        </p>
                    </div>
                </div>

                {showSettings && (
                    <div className="border-t border-gray-700 pt-4 space-y-4 animate-fade-in">
                        <div>
                            <label htmlFor="pitch-slider" className="flex justify-between text-sm font-medium text-gray-300 mb-1">
                                <span>Pitch</span>
                                <span className="font-mono">{pitch.toFixed(1)}</span>
                            </label>
                            <input
                                id="pitch-slider"
                                type="range"
                                min="-20"
                                max="20"
                                step="0.1"
                                value={pitch}
                                onChange={(e) => setPitch(parseFloat(e.target.value))}
                                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                        <div>
                            <label htmlFor="speed-slider" className="flex justify-between text-sm font-medium text-gray-300 mb-1">
                                <span>Speed</span>
                                <span className="font-mono">{speakingRate.toFixed(2)}x</span>
                            </label>
                            <input
                                id="speed-slider"
                                type="range"
                                min="0.25"
                                max="4"
                                step="0.05"
                                value={speakingRate}
                                onChange={(e) => setSpeakingRate(parseFloat(e.target.value))}
                                className="w-full h-2 bg-gray-600 rounded-lg appearance-none cursor-pointer"
                            />
                        </div>
                    </div>
                )}
            </div>

            <section className="flex flex-col items-center gap-4">
                <button
                    type="button"
                    onClick={handleGenerate}
                    disabled={isGenerating || !text.trim()}
                    className="w-full max-w-sm mx-auto flex items-center justify-center gap-3 px-8 py-3.5 text-base font-bold text-white bg-gradient-to-r from-purple-600 to-blue-600 rounded-xl hover:from-purple-500 hover:to-blue-500 shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed transition-all"
                >
                    {isGenerating ? (
                        <>
                            <LoadingSpinnerIcon />
                            Generating...
                        </>
                    ) : (
                        <>
                            <MagicWandIcon />
                            Generate
                        </>
                    )}
                </button>
                {error && (
                    <div className="w-full max-w-xl bg-red-950/60 border border-red-800/80 text-red-300 text-sm rounded-lg px-4 py-3 text-center">
                        {error}
                    </div>
                )}
            </section>

            {generatedAudioUrl && (
                <section className="flex justify-center py-2 animate-fade-in">
                    <AudioPlayer
                        src={generatedAudioUrl}
                        srtSrc={generatedSrtUrl}
                        mp3Filename="gemini_tts_single_output.mp3"
                        srtFilename="gemini_tts_single_output.srt"
                        duration={generatedDuration}
                        onRegenerate={handleGenerate}
                        isRegenerating={isGenerating}
                    />
                </section>
            )}
        </div>
    );
};

export default SingleSpeakerPage;