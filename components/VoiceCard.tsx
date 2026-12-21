import React, { useState, useCallback, useEffect, useRef } from 'react';
import type { VoiceOption } from '../types';
import { PlayIcon, StopIcon, LoadingSpinnerIcon, MaleIcon, FemaleIcon, HelpCircleIcon } from './icons/Icons';

interface VoiceCardProps {
    voice: VoiceOption;
}

// Track the currently playing sample across all cards so only one plays at a time.
let activeAudio: HTMLAudioElement | null = null;
let stopActiveCallback: (() => void) | null = null;

function stopActiveSample() {
    if (activeAudio) {
        activeAudio.pause();
        activeAudio.currentTime = 0;
        activeAudio = null;
    }
    if (stopActiveCallback) {
        const cb = stopActiveCallback;
        stopActiveCallback = null;
        cb();
    }
}

const VoiceCard: React.FC<VoiceCardProps> = ({ voice }) => {
    const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
    const [sampleError, setSampleError] = useState<string | null>(null);
    const [tooltipOpen, setTooltipOpen] = useState(false);
    const audioRef = useRef<HTMLAudioElement | null>(null);
    const tooltipRef = useRef<HTMLDivElement | null>(null);

    const sampleUrl = `/sample/${encodeURIComponent(voice.name)}.mp3`;
    const tooltipId = `voice-info-${voice.id.toLowerCase()}`;

    useEffect(() => {
        return () => {
            if (audioRef.current && audioRef.current === activeAudio) {
                stopActiveSample();
            }
        };
    }, []);

    useEffect(() => {
        if (!tooltipOpen) return;
        const handleOutsideClick = (event: MouseEvent) => {
            if (tooltipRef.current && !tooltipRef.current.contains(event.target as Node)) {
                setTooltipOpen(false);
            }
        };
        document.addEventListener('mousedown', handleOutsideClick);
        return () => document.removeEventListener('mousedown', handleOutsideClick);
    }, [tooltipOpen]);

    const handleToggleSample = useCallback(async () => {
        if (status === 'playing' || status === 'loading') {
            stopActiveSample();
            return;
        }

        stopActiveSample();
        setSampleError(null);
        setStatus('loading');

        const audio = new Audio(sampleUrl);
        audioRef.current = audio;
        activeAudio = audio;
        stopActiveCallback = () => setStatus('idle');

        audio.onended = () => {
            if (activeAudio === audio) {
                activeAudio = null;
                stopActiveCallback = null;
            }
            setStatus('idle');
        };

        audio.onerror = () => {
            if (activeAudio === audio) {
                activeAudio = null;
                stopActiveCallback = null;
            }
            setStatus('idle');
            setSampleError(`File sample/${voice.name}.mp3 belum tersedia.`);
        };

        try {
            await audio.play();
            if (activeAudio === audio) {
                setStatus('playing');
            }
        } catch (err) {
            if (activeAudio === audio) {
                activeAudio = null;
                stopActiveCallback = null;
                setStatus('idle');
                setSampleError(`File sample/${voice.name}.mp3 belum tersedia atau gagal diputar.`);
            }
            console.error(`Failed to play local sample ${sampleUrl}:`, err);
        }
    }, [status, sampleUrl, voice.name]);

    const isMale = voice.gender === 'male';

    return (
        <div className="bg-gray-800/90 p-3.5 rounded-xl border border-gray-700 flex flex-col justify-between gap-3 h-full shadow-sm hover:shadow-lg hover:border-purple-500 transition-all duration-200 relative">
            <div className="flex items-center justify-between gap-2 w-full">
                <div className="flex items-center gap-1.5 min-w-0">
                    <h3 className="text-base font-semibold text-white truncate">{voice.name}</h3>
                    <div
                        ref={tooltipRef}
                        className="relative inline-flex items-center"
                        onMouseEnter={() => setTooltipOpen(true)}
                        onMouseLeave={() => setTooltipOpen(false)}
                    >
                        <button
                            type="button"
                            onClick={() => setTooltipOpen((prev) => !prev)}
                            onFocus={() => setTooltipOpen(true)}
                            onBlur={() => setTooltipOpen(false)}
                            aria-label={`Info for ${voice.name}`}
                            aria-describedby={tooltipOpen ? tooltipId : undefined}
                            aria-expanded={tooltipOpen}
                            className="inline-flex items-center justify-center text-gray-400 hover:text-purple-300 focus:text-purple-300 focus:outline-none rounded-full transition-colors"
                        >
                            <HelpCircleIcon className="w-4 h-4" />
                        </button>
                        {tooltipOpen && (
                            <div
                                id={tooltipId}
                                role="tooltip"
                                className="absolute left-0 bottom-full mb-2 z-30 w-52 rounded-lg bg-gray-900 border border-gray-600 px-3 py-2.5 shadow-xl text-left pointer-events-none"
                            >
                                <p className="text-xs text-gray-100 leading-snug">{voice.description}</p>
                                <p className="text-[11px] font-mono text-gray-300 mt-1.5">{voice.pitch}</p>
                                <p className="text-[11px] font-mono text-purple-300 mt-1 truncate">
                                    sample/{voice.name}.mp3
                                </p>
                            </div>
                        )}
                    </div>
                </div>
                <span
                    className={`shrink-0 inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded border ${
                        isMale
                            ? 'text-sky-300 bg-sky-950/60 border-sky-700/60'
                            : 'text-pink-300 bg-pink-950/60 border-pink-700/60'
                    }`}
                    title={isMale ? 'Male voice' : 'Female voice'}
                    aria-label={isMale ? 'Male voice' : 'Female voice'}
                >
                    {isMale ? (
                        <MaleIcon className="w-3 h-3" />
                    ) : (
                        <FemaleIcon className="w-3 h-3" />
                    )}
                    <span>{isMale ? 'Male' : 'Female'}</span>
                </span>
            </div>
            <div className="w-full space-y-1.5">
                <button
                    type="button"
                    onClick={handleToggleSample}
                    className={`w-full flex items-center justify-center gap-2 px-3 py-1.5 text-sm font-medium text-white rounded-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 transition-colors ${
                        status === 'playing'
                            ? 'bg-purple-600 hover:bg-purple-500 focus:ring-purple-500'
                            : 'bg-gray-700/60 hover:bg-purple-600/80 focus:ring-purple-500'
                    }`}
                    aria-label={status === 'playing' ? `Stop sample for ${voice.name}` : `Play sample for ${voice.name}`}
                >
                    {status === 'loading' ? (
                        <>
                            <LoadingSpinnerIcon className="w-4 h-4" />
                            <span>Loading...</span>
                        </>
                    ) : status === 'playing' ? (
                        <>
                            <StopIcon className="w-4 h-4" />
                            <span>Stop</span>
                        </>
                    ) : (
                        <>
                            <PlayIcon className="w-4 h-4" />
                            <span>Sample</span>
                        </>
                    )}
                </button>
                {sampleError && (
                    <p className="text-[11px] text-amber-300 leading-snug text-center">
                        {sampleError}
                    </p>
                )}
            </div>
        </div>
    );
};

export default VoiceCard;