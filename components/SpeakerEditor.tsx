import React, { memo, useState, useCallback, useMemo } from 'react';
import type { Speaker } from '../types';
import { AVAILABLE_VOICES, VOICE_CATEGORIES, STYLE_PRESETS } from '../constants';
import { TrashIcon, PlayIcon, LoadingSpinnerIcon, SettingsIcon } from './icons/Icons';
import { generateSpeech } from '../services/geminiTtsService';
import { createAudioBufferFromPcm, playAudioBuffer } from '../utils/audioUtils';

interface SpeakerEditorProps {
    speaker: Speaker;
    onUpdate: (speaker: Speaker) => void;
    onRemove: (id: string) => void;
    isRemoveDisabled: boolean;
}

const SpeakerEditor: React.FC<SpeakerEditorProps> = ({ speaker, onUpdate, onRemove, isRemoveDisabled }) => {
    const [isSampling, setIsSampling] = useState(false);
    const [showSettings, setShowSettings] = useState(false);

    const selectedVoiceDetails = useMemo(
        () => AVAILABLE_VOICES.find((v) => v.id === speaker.voice),
        [speaker.voice]
    );

    const matchedPreset = useMemo(() => {
        const currentStyle = speaker.defaultStyle ?? '';
        const found = STYLE_PRESETS.find((p) => p.value === currentStyle);
        return found ? found.value : '';
    }, [speaker.defaultStyle]);

    const handlePlaySample = useCallback(async () => {
        if (!selectedVoiceDetails) return;

        setIsSampling(true);
        try {
            const sampleText = `Halo, selamat datang. Ini adalah suara ${selectedVoiceDetails.name}.`;
            const pcmData = await generateSpeech(sampleText, speaker.voice, {
                style: speaker.defaultStyle?.trim() || undefined,
            });
            const audioBuffer = createAudioBufferFromPcm(pcmData);
            playAudioBuffer(audioBuffer);
        } catch (error) {
            console.error("Failed to play voice sample:", error);
        } finally {
            setIsSampling(false);
        }
    }, [selectedVoiceDetails, speaker.voice, speaker.defaultStyle]);

    const handleNameChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        onUpdate({ ...speaker, name: e.target.value });
    };

    const handleVoiceChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onUpdate({ ...speaker, voice: e.target.value });
    };

    const handleStylePresetChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        onUpdate({ ...speaker, defaultStyle: e.target.value || undefined });
    };

    const handleCustomStyleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const value = e.target.value;
        onUpdate({ ...speaker, defaultStyle: value || undefined });
    };

    const getAvatarColor = () => {
        const colors = ['bg-blue-600', 'bg-purple-600', 'bg-emerald-600', 'bg-rose-600', 'bg-amber-600', 'bg-indigo-600'];
        const hash = speaker.id.split('').reduce((acc, char) => acc + char.charCodeAt(0), 0);
        return colors[hash % colors.length];
    };

    return (
        <div className={`bg-gray-800/90 rounded-xl border border-gray-700 shadow-sm hover:border-gray-600 transition-colors ${showSettings ? 'p-5 space-y-4' : 'p-4'}`}>
            <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-10 h-10 rounded-full flex-shrink-0 flex items-center justify-center text-base font-bold text-white shadow-inner ${getAvatarColor()}`}>
                        {speaker.name.trim().charAt(0).toUpperCase() || '?'}
                    </div>
                    <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                            {speaker.name.trim() || 'Unnamed Speaker'}
                        </p>
                        {selectedVoiceDetails && (
                            <p className="text-xs text-gray-400 truncate">
                                <span className="text-gray-200 font-medium">{selectedVoiceDetails.name}</span>
                                {' · '}
                                <span className="text-purple-300">{selectedVoiceDetails.category}</span>
                                {' · '}
                                {selectedVoiceDetails.description}
                                {' · '}
                                {selectedVoiceDetails.pitch}
                            </p>
                        )}
                    </div>
                </div>
                <div className="flex items-center gap-1 flex-shrink-0">
                    <button
                        type="button"
                        onClick={handlePlaySample}
                        disabled={isSampling}
                        className="p-2 rounded-lg text-gray-300 bg-gray-900/60 hover:bg-blue-600/20 hover:text-blue-400 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                        aria-label="Play voice sample"
                        title="Preview voice"
                    >
                        {isSampling ? <LoadingSpinnerIcon /> : <PlayIcon />}
                    </button>
                    <button
                        type="button"
                        onClick={() => setShowSettings((prev) => !prev)}
                        aria-pressed={showSettings}
                        aria-expanded={showSettings}
                        aria-label="Toggle speaker settings"
                        title={showSettings ? 'Hide speaker settings' : 'Show speaker settings'}
                        className={`p-2 rounded-lg transition-colors ${
                            showSettings
                                ? 'bg-purple-600/25 text-purple-300 ring-1 ring-purple-500/50 hover:bg-purple-600/35'
                                : 'text-gray-300 bg-gray-900/60 hover:bg-purple-600/20 hover:text-purple-300'
                        }`}
                    >
                        <SettingsIcon />
                    </button>
                    <button
                        type="button"
                        onClick={() => onRemove(speaker.id)}
                        disabled={isRemoveDisabled}
                        className="p-2 rounded-lg text-gray-400 bg-gray-900/60 hover:bg-red-600/20 hover:text-red-400 disabled:text-gray-600 disabled:cursor-not-allowed transition-colors"
                        aria-label="Remove speaker"
                        title="Remove speaker"
                    >
                        <TrashIcon />
                    </button>
                </div>
            </div>

            {showSettings && (
                <div className="space-y-4 pt-4 border-t border-gray-700/70">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label htmlFor={`speaker-name-${speaker.id}`} className="block text-xs font-medium text-gray-400 mb-1">
                                Speaker Name
                            </label>
                            <input
                                id={`speaker-name-${speaker.id}`}
                                type="text"
                                value={speaker.name}
                                onChange={handleNameChange}
                                placeholder="e.g., Narrator"
                                className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:outline-none"
                            />
                        </div>
                        <div>
                            <label htmlFor={`speaker-voice-${speaker.id}`} className="block text-xs font-medium text-gray-400 mb-1">
                                Character Voice
                            </label>
                            <select
                                id={`speaker-voice-${speaker.id}`}
                                value={speaker.voice}
                                onChange={handleVoiceChange}
                                className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:outline-none"
                            >
                                {VOICE_CATEGORIES.map((category) => (
                                    <optgroup key={category} label={category}>
                                        {AVAILABLE_VOICES.filter((v) => v.category === category).map((voice) => (
                                            <option key={voice.id} value={voice.id}>
                                                {voice.name} ({voice.pitch})
                                            </option>
                                        ))}
                                    </optgroup>
                                ))}
                            </select>
                        </div>
                    </div>

                    <div className="pt-3 border-t border-gray-700/70">
                        <label htmlFor={`speaker-style-preset-${speaker.id}`} className="block text-xs font-medium text-gray-400 mb-1.5">
                            Default Style <span className="text-gray-500">(optional, inherited by lines)</span>
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                                id={`speaker-style-preset-${speaker.id}`}
                                value={matchedPreset}
                                onChange={handleStylePresetChange}
                                className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            >
                                {STYLE_PRESETS.map((preset) => (
                                    <option key={preset.label} value={preset.value}>
                                        {preset.label}
                                    </option>
                                ))}
                            </select>
                            <input
                                id={`speaker-style-custom-${speaker.id}`}
                                type="text"
                                value={speaker.defaultStyle ?? ''}
                                onChange={handleCustomStyleChange}
                                maxLength={300}
                                placeholder="Or type custom style..."
                                className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default memo(SpeakerEditor);