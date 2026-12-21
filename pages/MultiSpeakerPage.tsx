import React, { useState, useCallback, useMemo, useRef, useEffect } from 'react';
import SpeakerEditor from '../components/SpeakerEditor';
import ScriptLineEditor from '../components/ScriptLineEditor';
import AudioPlayer from '../components/AudioPlayer';
import { PlusIcon, LoadingSpinnerIcon, PlayIcon, DownloadIcon, UploadIcon } from '../components/icons/Icons';
import type { Speaker, ScriptLine } from '../types';
import { AVAILABLE_VOICES } from '../constants';
import { generateSpeech } from '../services/geminiTtsService';
import { createAudioBufferFromPcm, mergeAudioBuffers, audioBufferToMp3 } from '../utils/audioUtils';
import { buildSrtFromSegments, createSrtBlob, type SrtSegment } from '../utils/srtUtils';

const initialSpeakers: Speaker[] = [
    {
        id: crypto.randomUUID(),
        name: 'Narrator',
        voice: AVAILABLE_VOICES.find((v) => v.id === 'Riko')?.id || AVAILABLE_VOICES[0].id,
        defaultStyle: 'expressive, immersive storyteller',
    },
    {
        id: crypto.randomUUID(),
        name: 'Hero',
        voice: AVAILABLE_VOICES.find((v) => v.id === 'Lumi')?.id || AVAILABLE_VOICES[1].id,
        defaultStyle: 'friendly, warm, and welcoming delivery',
    },
];

const initialScript: ScriptLine[] = [
    {
        id: 1,
        speakerId: initialSpeakers[0].id,
        text: 'Ceritanya dimulai pada suatu malam yang gelap dan penuh badai.',
        expression: 'dramatic and intense',
    },
    {
        id: 2,
        speakerId: initialSpeakers[1].id,
        text: 'Saya harus menemukan keberanian <breath> untuk menghadapi naga!',
        expression: 'excited and energetic',
    },
];

const MultiSpeakerPage: React.FC = () => {
    const [speakers, setSpeakers] = useState<Speaker[]>(initialSpeakers);
    const [script, setScript] = useState<ScriptLine[]>(initialScript);
    const [isGenerating, setIsGenerating] = useState(false);
    const [generatedAudioUrl, setGeneratedAudioUrl] = useState<string | null>(null);
    const [generatedSrtUrl, setGeneratedSrtUrl] = useState<string | null>(null);
    const [generatedDuration, setGeneratedDuration] = useState<number>(0);
    const [error, setError] = useState<string | null>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const audioUrlRef = useRef<string | null>(null);
    const srtUrlRef = useRef<string | null>(null);

    useEffect(() => {
        return () => {
            if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
            if (srtUrlRef.current) URL.revokeObjectURL(srtUrlRef.current);
        };
    }, []);

    const handleAddSpeaker = useCallback(() => {
        const newSpeaker: Speaker = {
            id: crypto.randomUUID(),
            name: `Speaker ${speakers.length + 1}`,
            voice: AVAILABLE_VOICES[Math.floor(Math.random() * AVAILABLE_VOICES.length)].id,
        };
        setSpeakers((prev) => [...prev, newSpeaker]);
    }, [speakers.length]);

    const handleUpdateSpeaker = useCallback((updatedSpeaker: Speaker) => {
        setSpeakers((prev) => prev.map((s) => (s.id === updatedSpeaker.id ? updatedSpeaker : s)));
    }, []);

    const handleRemoveSpeaker = useCallback((id: string) => {
        setSpeakers((prev) => {
            const newSpeakers = prev.filter((s) => s.id !== id);
            if (newSpeakers.length > 0) {
                setScript((prevScript) =>
                    prevScript.map((line) => (line.speakerId === id ? { ...line, speakerId: newSpeakers[0].id } : line))
                );
            } else {
                setScript([]);
            }
            return newSpeakers;
        });
    }, []);

    const isRemoveSpeakerDisabled = useMemo(() => speakers.length <= 1, [speakers.length]);

    const handleAddScriptLine = useCallback(() => {
        if (speakers.length === 0) return;
        const lastLine = script[script.length - 1];
        const newScriptLine: ScriptLine = {
            id: script.length > 0 ? Math.max(...script.map((l) => l.id)) + 1 : 1,
            speakerId: lastLine?.speakerId || speakers[0].id,
            text: '',
        };
        setScript((prev) => [...prev, newScriptLine]);
    }, [script, speakers]);

    const handleUpdateScriptLine = useCallback((updatedLine: ScriptLine) => {
        setScript((prev) => prev.map((l) => (l.id === updatedLine.id ? updatedLine : l)));
    }, []);

    const handleRemoveScriptLine = useCallback((id: number) => {
        setScript((prev) => prev.filter((l) => l.id !== id));
    }, []);

    const handleExportScript = useCallback(() => {
        const exportData = {
            version: '1.1',
            speakers,
            script,
        };
        const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `script_project_${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
    }, [speakers, script]);

    const handleImportClick = () => {
        fileInputRef.current?.click();
    };

    const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (e) => {
            try {
                const content = e.target?.result as string;
                const data = JSON.parse(content);

                if (data.speakers && Array.isArray(data.speakers) && data.script && Array.isArray(data.script)) {
                    setSpeakers(data.speakers);
                    setScript(data.script);
                    setError(null);
                } else {
                    throw new Error("Invalid JSON structure. Must contain 'speakers' and 'script' arrays.");
                }
            } catch (err) {
                console.error("Failed to import script:", err);
                setError(err instanceof Error ? err.message : "Failed to parse the imported file.");
            }
        };
        reader.readAsText(file);
        event.target.value = '';
    };

    const handleGenerateFullAudio = useCallback(async () => {
        setIsGenerating(true);
        setError(null);

        const audioBuffers: AudioBuffer[] = [];
        const srtSegments: SrtSegment[] = [];

        try {
            for (const line of script) {
                const lineText = line.text.trim();
                if (!lineText) continue;

                const speaker = speakers.find((s) => s.id === line.speakerId);
                if (!speaker) {
                    throw new Error(`Speaker not found for line: "${lineText}"`);
                }

                const effectiveStyle = line.style?.trim() || speaker.defaultStyle?.trim() || undefined;
                const effectiveExpression = line.expression?.trim() || undefined;

                const pcmData = await generateSpeech(lineText, speaker.voice, {
                    style: effectiveStyle,
                    expression: effectiveExpression,
                });
                const audioBuffer = createAudioBufferFromPcm(pcmData);
                audioBuffers.push(audioBuffer);
                srtSegments.push({
                    speaker: speaker.name.trim() || undefined,
                    text: lineText,
                    duration: audioBuffer.duration,
                });
            }

            if (audioBuffers.length > 0) {
                const mergedBuffer = mergeAudioBuffers(audioBuffers);
                const mp3Blob = audioBufferToMp3(mergedBuffer);
                const mp3Url = URL.createObjectURL(mp3Blob);

                const srtContent = buildSrtFromSegments(srtSegments);
                const srtUrl = srtContent ? URL.createObjectURL(createSrtBlob(srtContent)) : null;

                if (audioUrlRef.current) URL.revokeObjectURL(audioUrlRef.current);
                if (srtUrlRef.current) URL.revokeObjectURL(srtUrlRef.current);

                audioUrlRef.current = mp3Url;
                srtUrlRef.current = srtUrl;

                setGeneratedAudioUrl(mp3Url);
                setGeneratedSrtUrl(srtUrl);
                setGeneratedDuration(mergedBuffer.duration);
            } else {
                setError("Script is empty. Nothing to generate.");
            }
        } catch (err) {
            console.error("Failed to generate full audio:", err);
            setError(err instanceof Error ? err.message : "An unknown error occurred during audio generation.");
        } finally {
            setIsGenerating(false);
        }
    }, [script, speakers]);

    const totalDuration = useMemo(() => {
        return script.reduce((acc, line) => acc + (line.duration || 0), 0);
    }, [script]);

    return (
        <div className="space-y-8 pb-10">
            <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-gray-800 pb-5">
                <div>
                    <h1 className="text-3xl font-bold text-white tracking-tight">Multi Speaker Studio</h1>
                    <p className="text-gray-400 mt-1">
                        Craft expressive dialogues with multiple voices, styles, and inline reactions.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <input
                        type="file"
                        ref={fileInputRef}
                        onChange={handleFileChange}
                        accept=".json"
                        className="hidden"
                    />
                    <button
                        type="button"
                        onClick={handleImportClick}
                        className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-200 bg-gray-800 border border-gray-700 rounded-lg hover:bg-gray-700 transition-colors"
                        title="Import script from JSON"
                    >
                        <UploadIcon className="w-4 h-4" />
                        <span>Import</span>
                    </button>
                    <button
                        type="button"
                        onClick={handleExportScript}
                        className="flex items-center gap-2 px-3.5 py-2 text-sm font-medium text-gray-200 bg-gray-800 border border-gray-700 rounded-lg hover:bg-gray-700 transition-colors"
                        title="Export current script to JSON"
                    >
                        <DownloadIcon className="w-4 h-4" />
                        <span>Export</span>
                    </button>
                </div>
            </header>

            <section className="space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-100">Speakers & Voices</h2>
                        <p className="text-xs text-gray-400">Assign character voices and optional default speaking styles.</p>
                    </div>
                    <button
                        type="button"
                        onClick={handleAddSpeaker}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-blue-500 transition-colors"
                    >
                        <PlusIcon />
                        Add Speaker
                    </button>
                </div>
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                    {speakers.map((speaker) => (
                        <SpeakerEditor
                            key={speaker.id}
                            speaker={speaker}
                            onUpdate={handleUpdateSpeaker}
                            onRemove={handleRemoveSpeaker}
                            isRemoveDisabled={isRemoveSpeakerDisabled}
                        />
                    ))}
                </div>
            </section>

            <section className="space-y-4">
                <div className="flex flex-wrap justify-between items-center gap-3">
                    <div>
                        <h2 className="text-xl font-semibold text-gray-100">Script</h2>
                        <p className="text-xs text-gray-400">Customize each line&apos;s dialogue, delivery style, emotion, and vocal expression tags.</p>
                    </div>
                    <div className="flex items-center gap-3">
                        {totalDuration > 0 && (
                            <div
                                className="text-xs font-mono text-gray-300 bg-gray-800 border border-gray-700 rounded-lg px-3 py-2"
                                aria-label={`Total estimated duration: ${totalDuration.toFixed(1)} seconds`}
                            >
                                Total: {totalDuration.toFixed(1)}s
                            </div>
                        )}
                        <button
                            type="button"
                            onClick={handleAddScriptLine}
                            disabled={speakers.length === 0}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-purple-600 rounded-lg hover:bg-purple-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-purple-500 disabled:bg-gray-600 disabled:cursor-not-allowed transition-colors"
                        >
                            <PlusIcon />
                            Add Line
                        </button>
                    </div>
                </div>
                <div className="space-y-4">
                    {script.map((line, index) => (
                        <ScriptLineEditor
                            key={line.id}
                            line={line}
                            index={index}
                            speakers={speakers}
                            onUpdate={handleUpdateScriptLine}
                            onRemove={handleRemoveScriptLine}
                        />
                    ))}
                    {speakers.length === 0 && (
                        <div className="text-center py-6 text-gray-400 bg-gray-800/50 border border-gray-700 rounded-xl">
                            Please add a speaker before adding script lines.
                        </div>
                    )}
                </div>
            </section>

            <section className="pt-2 flex flex-col items-center gap-4">
                <button
                    type="button"
                    onClick={handleGenerateFullAudio}
                    disabled={isGenerating || script.length === 0 || speakers.length === 0}
                    className="w-full max-w-md mx-auto flex items-center justify-center gap-3 px-8 py-3.5 text-base font-bold text-white bg-gradient-to-r from-emerald-600 to-teal-600 rounded-xl hover:from-emerald-500 hover:to-teal-500 shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-900 focus:ring-emerald-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed transition-all"
                >
                    {isGenerating ? (
                        <>
                            <LoadingSpinnerIcon />
                            Generating Audio...
                        </>
                    ) : (
                        <>
                            <PlayIcon />
                            Generate Full Audio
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
                <section className="flex justify-center pt-2 animate-fade-in">
                    <AudioPlayer
                        src={generatedAudioUrl}
                        srtSrc={generatedSrtUrl}
                        mp3Filename="gemini_tts_multi_output.mp3"
                        srtFilename="gemini_tts_multi_output.srt"
                        duration={generatedDuration}
                        onRegenerate={handleGenerateFullAudio}
                        isRegenerating={isGenerating}
                    />
                </section>
            )}
        </div>
    );
};

export default MultiSpeakerPage;
