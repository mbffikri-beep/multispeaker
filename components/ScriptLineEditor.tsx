import React, { memo, useState, useCallback, useMemo, useRef } from 'react';
import type { ScriptLine, Speaker } from '../types';
import { STYLE_PRESETS, EXPRESSION_OPTIONS, VOCAL_EXPRESSION_TAGS } from '../constants';
import { TrashIcon, PlayIcon, DownloadIcon, LoadingSpinnerIcon, SettingsIcon } from './icons/Icons';
import { generateSpeech } from '../services/geminiTtsService';
import { createAudioBufferFromPcm, playAudioBuffer, audioBufferToWav } from '../utils/audioUtils';

interface ScriptLineEditorProps {
    line: ScriptLine;
    index: number;
    speakers: Speaker[];
    onUpdate: (line: ScriptLine) => void;
    onRemove: (id: number) => void;
}

const ScriptLineEditor: React.FC<ScriptLineEditorProps> = ({ line, index, speakers, onUpdate, onRemove }) => {
    const [isProcessing, setIsProcessing] = useState(false);
    const [showSettings, setShowSettings] = useState(false);
    const [lineError, setLineError] = useState<string | null>(null);
    const textareaRef = useRef<HTMLTextAreaElement>(null);

    const assignedSpeaker = useMemo(
        () => speakers.find((s) => s.id === line.speakerId),
        [speakers, line.speakerId]
    );

    const matchedPreset = useMemo(() => {
        const currentStyle = line.style ?? '';
        const found = STYLE_PRESETS.find((p) => p.value === currentStyle);
        return found ? found.value : '';
    }, [line.style]);

    const handleInsertVocalTag = useCallback((tag: string) => {
        const textarea = textareaRef.current;
        if (!textarea) {
            const prefix = line.text && !line.text.endsWith(' ') ? ' ' : '';
            onUpdate({ ...line, text: `${line.text}${prefix}${tag} `, duration: undefined });
            return;
        }

        const start = textarea.selectionStart ?? line.text.length;
        const end = textarea.selectionEnd ?? line.text.length;
        const before = line.text.slice(0, start);
        const after = line.text.slice(end);
        const prefixSpace = before.length > 0 && !before.endsWith(' ') && !before.endsWith('\n') ? ' ' : '';
        const suffixSpace = after.length > 0 && !after.startsWith(' ') && !after.startsWith('\n') ? ' ' : '';
        const inserted = `${prefixSpace}${tag}${suffixSpace}`;
        const nextText = `${before}${inserted}${after}`;

        onUpdate({ ...line, text: nextText, duration: undefined });
        requestAnimationFrame(() => {
            textarea.focus();
            const cursorPos = Math.min(start + inserted.length, nextText.length);
            textarea.setSelectionRange(cursorPos, cursorPos);
        });
    }, [line, onUpdate]);

    const getAudioForLine = useCallback(async (): Promise<AudioBuffer | null> => {
        if (!line.text.trim()) {
            return null;
        }

        if (!assignedSpeaker) {
            setLineError('Speaker not found for this line.');
            return null;
        }

        setIsProcessing(true);
        setLineError(null);
        try {
            const effectiveStyle = line.style?.trim() || assignedSpeaker.defaultStyle?.trim() || undefined;
            const effectiveExpression = line.expression?.trim() || undefined;
            const pcmData = await generateSpeech(line.text, assignedSpeaker.voice, {
                style: effectiveStyle,
                expression: effectiveExpression,
            });
            const audioBuffer = createAudioBufferFromPcm(pcmData);
            onUpdate({ ...line, duration: audioBuffer.duration });
            return audioBuffer;
        } catch (error) {
            console.error("Failed to generate audio for line:", error);
            setLineError(error instanceof Error ? error.message : 'Failed to generate line audio.');
            return null;
        } finally {
            setIsProcessing(false);
        }
    }, [line, assignedSpeaker, onUpdate]);

    const handlePlayLine = useCallback(async () => {
        const audioBuffer = await getAudioForLine();
        if (audioBuffer) {
            playAudioBuffer(audioBuffer);
        }
    }, [getAudioForLine]);

    const handleDownloadLine = useCallback(async () => {
        const audioBuffer = await getAudioForLine();
        if (audioBuffer) {
            const speakerName = assignedSpeaker?.name || 'speaker';
            const wavBlob = audioBufferToWav(audioBuffer);
            const url = URL.createObjectURL(wavBlob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `${speakerName.toLowerCase().replace(/\s/g, '_')}_line.wav`;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        }
    }, [getAudioForLine, assignedSpeaker]);

    return (
        <div className="bg-gray-800/90 border border-gray-700 rounded-xl p-4 sm:p-5 shadow-sm hover:border-gray-600 transition-colors space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 flex-grow sm:flex-grow-0 min-w-[200px]">
                    <span className="text-xs font-mono font-semibold text-gray-400 bg-gray-900/80 border border-gray-700 rounded-md px-2 py-1">
                        #{index + 1}
                    </span>
                    <select
                        value={line.speakerId}
                        onChange={(e) => onUpdate({ ...line, speakerId: e.target.value, duration: undefined })}
                        aria-label={`Speaker for line ${index + 1}`}
                        className="flex-grow sm:w-52 bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                    >
                        {speakers.map((speaker) => (
                            <option key={speaker.id} value={speaker.id}>
                                {speaker.name}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="flex items-center gap-1.5">
                    {line.duration && !isProcessing && (
                        <div
                            className="text-xs font-mono text-gray-300 bg-gray-900/70 border border-gray-600 rounded-md px-2.5 py-1 mr-1"
                            aria-label={`Line duration: ${line.duration.toFixed(1)} seconds`}
                        >
                            {line.duration.toFixed(1)}s
                        </div>
                    )}
                    {isProcessing ? (
                        <>
                            <div className="p-2" aria-label="Processing audio">
                                <LoadingSpinnerIcon />
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowSettings((prev) => !prev)}
                                aria-pressed={showSettings}
                                aria-expanded={showSettings}
                                aria-label="Toggle style settings"
                                title={showSettings ? 'Hide style settings' : 'Show style settings'}
                                className={`p-2 rounded-lg transition-colors ${
                                    showSettings
                                        ? 'bg-purple-600/25 text-purple-300 ring-1 ring-purple-500/50 hover:bg-purple-600/35'
                                        : 'text-gray-300 bg-gray-900/60 hover:bg-purple-600/20 hover:text-purple-300'
                                }`}
                            >
                                <SettingsIcon />
                            </button>
                        </>
                    ) : (
                        <>
                            <button
                                type="button"
                                onClick={handlePlayLine}
                                className="p-2 rounded-lg text-gray-300 bg-gray-900/60 hover:bg-blue-600/20 hover:text-blue-400 transition-colors disabled:text-gray-600 disabled:cursor-not-allowed"
                                aria-label="Play this line"
                                title="Play line"
                                disabled={!line.text.trim()}
                            >
                                <PlayIcon />
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowSettings((prev) => !prev)}
                                aria-pressed={showSettings}
                                aria-expanded={showSettings}
                                aria-label="Toggle style settings"
                                title={showSettings ? 'Hide style settings' : 'Show style settings'}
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
                                onClick={handleDownloadLine}
                                className="p-2 rounded-lg text-gray-300 bg-gray-900/60 hover:bg-emerald-600/20 hover:text-emerald-400 transition-colors disabled:text-gray-600 disabled:cursor-not-allowed"
                                aria-label="Download this line"
                                title="Download line WAV"
                                disabled={!line.text.trim()}
                            >
                                <DownloadIcon />
                            </button>
                        </>
                    )}
                    <button
                        type="button"
                        onClick={() => onRemove(line.id)}
                        className="p-2 rounded-lg text-gray-400 bg-gray-900/60 hover:bg-red-600/20 hover:text-red-400 transition-colors"
                        aria-label="Remove script line"
                        title="Remove line"
                    >
                        <TrashIcon />
                    </button>
                </div>
            </div>

            <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                        <span className="text-xs text-gray-400 mr-0.5">Expression Tags:</span>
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
                </div>
                <textarea
                    ref={textareaRef}
                    value={line.text}
                    onChange={(e) => onUpdate({ ...line, text: e.target.value, duration: undefined })}
                    placeholder="Enter dialogue here... Use tags like <laugh> or <short pause> for inline vocal expressions."
                    rows={2}
                    className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-2 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:outline-none resize-y"
                />
            </div>

            {showSettings && (
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 pt-2 border-t border-gray-700/70">
                    <div className="lg:col-span-2">
                        <label htmlFor={`line-style-preset-${line.id}`} className="block text-xs font-medium text-gray-400 mb-1">
                            Style
                        </label>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                                id={`line-style-preset-${line.id}`}
                                value={matchedPreset}
                                onChange={(e) => onUpdate({ ...line, style: e.target.value || undefined })}
                                className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            >
                                {STYLE_PRESETS.map((preset) => (
                                    <option key={preset.label} value={preset.value}>
                                        {preset.value === ''
                                            ? assignedSpeaker?.defaultStyle
                                                ? `Inherit Speaker (${assignedSpeaker.defaultStyle})`
                                                : 'Natural (Default)'
                                            : preset.label}
                                    </option>
                                ))}
                            </select>
                            <input
                                id={`line-style-custom-${line.id}`}
                                type="text"
                                value={line.style ?? ''}
                                onChange={(e) => onUpdate({ ...line, style: e.target.value || undefined })}
                                maxLength={300}
                                placeholder={
                                    assignedSpeaker?.defaultStyle
                                        ? `Inherited: ${assignedSpeaker.defaultStyle}`
                                        : 'Custom style (e.g., whispered, dramatic)'
                                }
                                className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                            />
                        </div>
                    </div>

                    <div>
                        <label htmlFor={`line-expression-${line.id}`} className="block text-xs font-medium text-gray-400 mb-1">
                            Expression
                        </label>
                        <select
                            id={`line-expression-${line.id}`}
                            value={line.expression ?? ''}
                            onChange={(e) => onUpdate({ ...line, expression: e.target.value || undefined })}
                            className="w-full bg-gray-900/80 border border-gray-600 rounded-lg px-3 py-1.5 text-sm text-white focus:ring-2 focus:ring-purple-500 focus:outline-none"
                        >
                            {EXPRESSION_OPTIONS.map((option) => (
                                <option key={option.label} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>
            )}

            {lineError && <p className="text-xs text-red-400">{lineError}</p>}
        </div>
    );
};

export default memo(ScriptLineEditor);