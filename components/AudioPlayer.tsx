import React, { memo } from 'react';
import { DownloadIcon, RefreshIcon, LoadingSpinnerIcon } from './icons/Icons';

interface AudioPlayerProps {
    src: string;
    srtSrc?: string | null;
    mp3Filename?: string;
    srtFilename?: string;
    duration?: number;
    onRegenerate?: () => void;
    isRegenerating?: boolean;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({
    src,
    srtSrc,
    mp3Filename = 'gemini_tts_output.mp3',
    srtFilename = 'gemini_tts_output.srt',
    duration,
    onRegenerate,
    isRegenerating = false,
}) => {
    return (
        <div className="w-full max-w-xl p-5 bg-gray-800/90 border border-gray-700 rounded-xl shadow-lg space-y-4">
            <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold text-gray-100">Result</span>
                <div className="flex items-center gap-2 text-[11px] font-mono">
                    <span className="px-2 py-0.5 rounded bg-purple-950/60 border border-purple-700/60 text-purple-200">
                        MP3 · 128 kbps
                    </span>
                    {typeof duration === 'number' && duration > 0 && (
                        <span className="px-2 py-0.5 rounded bg-gray-900/80 border border-gray-700 text-gray-300">
                            {duration.toFixed(1)}s
                        </span>
                    )}
                </div>
            </div>

            <div className="flex items-center gap-2.5">
                <audio controls src={src} className="flex-1 min-w-0">
                    Your browser does not support the audio element.
                </audio>
                {onRegenerate && (
                    <button
                        type="button"
                        onClick={onRegenerate}
                        disabled={isRegenerating}
                        title="Regenerate audio"
                        aria-label="Regenerate audio"
                        className="flex-shrink-0 w-11 h-11 flex items-center justify-center rounded-lg bg-blue-600 hover:bg-blue-500 text-white border border-blue-500/40 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-blue-500 disabled:bg-gray-600 disabled:border-gray-600 disabled:cursor-not-allowed transition-colors"
                    >
                        {isRegenerating ? (
                            <LoadingSpinnerIcon className="w-5 h-5" />
                        ) : (
                            <RefreshIcon className="w-5 h-5" />
                        )}
                    </button>
                )}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-gray-700/70">
                <span className="text-xs font-medium text-gray-400">Download</span>
                <div className="flex items-center gap-2">
                    <a
                        href={src}
                        download={mp3Filename}
                        className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-white bg-emerald-600 rounded-lg hover:bg-emerald-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-emerald-500 transition-colors"
                    >
                        <DownloadIcon className="w-4 h-4" />
                        MP3
                    </a>
                    {srtSrc && (
                        <a
                            href={srtSrc}
                            download={srtFilename}
                            className="flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold uppercase tracking-wide text-purple-100 bg-purple-600 rounded-lg hover:bg-purple-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500 transition-colors"
                        >
                            <DownloadIcon className="w-4 h-4" />
                            SRT
                        </a>
                    )}
                </div>
            </div>
        </div>
    );
};

export default memo(AudioPlayer);