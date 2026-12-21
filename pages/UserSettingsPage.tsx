import React, { useState, useMemo, useCallback } from 'react';
import { TTS_MODEL_PRESETS } from '../constants';
import {
    getSelectedTtsModel,
    setSelectedTtsModel,
    normalizeModelId,
    validateCustomModelId,
    getModelDisplayLabel,
} from '../utils/modelPreferences';
import { RefreshIcon, UserCircleIcon, SettingsIcon } from '../components/icons/Icons';

const CUSTOM_MODE_ID = '__custom__';

const UserSettingsPage: React.FC = () => {
    const initialSaved = useMemo(() => getSelectedTtsModel(), []);
    const isInitialPreset = useMemo(
        () => TTS_MODEL_PRESETS.some((p) => p.id === initialSaved),
        [initialSaved]
    );

    const [savedModel, setSavedModel] = useState<string>(initialSaved);
    const [selectedOption, setSelectedOption] = useState<string>(
        isInitialPreset ? initialSaved : CUSTOM_MODE_ID
    );
    const [customModel, setCustomModel] = useState<string>(
        isInitialPreset ? '' : initialSaved
    );
    const [error, setError] = useState<string | null>(null);
    const [statusMessage, setStatusMessage] = useState<string | null>(null);

    const effectivePendingModel = useMemo(() => {
        if (selectedOption === CUSTOM_MODE_ID) {
            return normalizeModelId(customModel);
        }
        return selectedOption;
    }, [selectedOption, customModel]);

    const hasUnsavedChanges = effectivePendingModel !== savedModel;

    const handleSave = useCallback(
        (e: React.FormEvent) => {
            e.preventDefault();
            setError(null);
            setStatusMessage(null);

            if (selectedOption === CUSTOM_MODE_ID) {
                const validationError = validateCustomModelId(customModel);
                if (validationError) {
                    setError(validationError);
                    return;
                }
                const normalized = normalizeModelId(customModel);
                setSelectedTtsModel(normalized);
                setSavedModel(normalized);
                setCustomModel(normalized);
                setStatusMessage(`Model saved: ${normalized}`);
                return;
            }

            setSelectedTtsModel(selectedOption);
            setSavedModel(selectedOption);
            setStatusMessage(`Model saved: ${getModelDisplayLabel(selectedOption)}`);
        },
        [selectedOption, customModel]
    );

    const handleReset = useCallback(() => {
        setSelectedTtsModel('auto');
        setSavedModel('auto');
        setSelectedOption('auto');
        setCustomModel('');
        setError(null);
        setStatusMessage('Model reset to Auto (Recommended).');
    }, []);

    return (
        <div className="space-y-8 pb-10">
            <header className="border-b border-gray-800 pb-5">
                <div className="flex items-center gap-3">
                    <UserCircleIcon className="w-8 h-8 text-purple-400" />
                    <div>
                        <h1 className="text-3xl font-bold text-white tracking-tight">User Settings</h1>
                        <p className="text-gray-400 mt-1">
                            Choose or enter the Gemini TTS model used across Single Speaker, Multi Speaker, and Voice Library.
                        </p>
                    </div>
                </div>
            </header>

            <form onSubmit={handleSave} className="space-y-6">
                <section className="bg-gray-800/90 rounded-xl border border-gray-700 p-5 sm:p-6 shadow-sm space-y-5">
                    <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-700/70 pb-4">
                        <div className="flex items-center gap-2.5">
                            <SettingsIcon className="w-5 h-5 text-purple-400" />
                            <div>
                                <h2 className="text-lg font-semibold text-white">Gemini TTS Model</h2>
                                <p className="text-xs text-gray-400">
                                    Select a recommended model preset or specify a custom Gemini model ID.
                                </p>
                            </div>
                        </div>
                        <div className="text-xs font-mono text-purple-200 bg-purple-950/60 border border-purple-700/60 rounded-lg px-3 py-1.5">
                            Active: {getModelDisplayLabel(savedModel)}
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3">
                        {TTS_MODEL_PRESETS.map((preset) => {
                            const isSelected = selectedOption === preset.id;
                            return (
                                <label
                                    key={preset.id}
                                    className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-all ${
                                        isSelected
                                            ? 'bg-purple-950/40 border-purple-500 ring-1 ring-purple-500/40'
                                            : 'bg-gray-900/60 border-gray-700 hover:border-gray-600'
                                    }`}
                                >
                                    <input
                                        type="radio"
                                        name="tts-model-option"
                                        value={preset.id}
                                        checked={isSelected}
                                        onChange={() => {
                                            setSelectedOption(preset.id);
                                            setError(null);
                                            setStatusMessage(null);
                                        }}
                                        className="mt-1 accent-purple-500"
                                    />
                                    <div className="min-w-0 flex-1">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <span className="text-sm font-semibold text-white">{preset.name}</span>
                                            <span
                                                className={`text-[11px] font-medium px-2 py-0.5 rounded border ${
                                                    preset.id === 'auto'
                                                        ? 'bg-emerald-950/60 border-emerald-700/60 text-emerald-300'
                                                        : 'bg-gray-800 border-gray-600 text-gray-300'
                                                }`}
                                            >
                                                {preset.badge}
                                            </span>
                                            {preset.id !== 'auto' && (
                                                <code className="text-xs font-mono text-purple-300">
                                                    {preset.id}
                                                </code>
                                            )}
                                        </div>
                                        <p className="text-xs text-gray-400 mt-1.5 leading-relaxed">
                                            {preset.description}
                                        </p>
                                    </div>
                                </label>
                            );
                        })}

                        <div
                            onClick={() => {
                                if (selectedOption !== CUSTOM_MODE_ID) {
                                    setSelectedOption(CUSTOM_MODE_ID);
                                    setError(null);
                                    setStatusMessage(null);
                                }
                            }}
                            className={`flex flex-col gap-3 p-4 rounded-xl border cursor-pointer transition-all ${
                                selectedOption === CUSTOM_MODE_ID
                                    ? 'bg-purple-950/40 border-purple-500 ring-1 ring-purple-500/40'
                                    : 'bg-gray-900/60 border-gray-700 hover:border-gray-600'
                            }`}
                        >
                            <label className="flex items-start gap-3.5 cursor-pointer">
                                <input
                                    type="radio"
                                    name="tts-model-option"
                                    value={CUSTOM_MODE_ID}
                                    checked={selectedOption === CUSTOM_MODE_ID}
                                    onChange={() => {
                                        setSelectedOption(CUSTOM_MODE_ID);
                                        setError(null);
                                        setStatusMessage(null);
                                    }}
                                    className="mt-1 accent-purple-500"
                                />
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center gap-2">
                                        <span className="text-sm font-semibold text-white">Custom Model ID</span>
                                        <span className="text-[11px] font-medium px-2 py-0.5 rounded border bg-gray-800 border-gray-600 text-gray-300">
                                            Manual
                                        </span>
                                    </div>
                                    <p className="text-xs text-gray-400 mt-1">
                                        Enter a specific Gemini TTS model ID (with or without the <code className="text-gray-300">models/</code> prefix).
                                    </p>
                                </div>
                            </label>

                            {selectedOption === CUSTOM_MODE_ID && (
                                <div className="pl-7 space-y-2">
                                    <label htmlFor="custom-model-input" className="block text-xs font-medium text-gray-300">
                                        Model Name
                                    </label>
                                    <input
                                        id="custom-model-input"
                                        type="text"
                                        value={customModel}
                                        onChange={(e) => {
                                            setCustomModel(e.target.value);
                                            setError(null);
                                            setStatusMessage(null);
                                        }}
                                        placeholder="e.g., gemini-3.8-flash-tts"
                                        maxLength={90}
                                        className="w-full bg-gray-900 border border-gray-600 rounded-lg px-3.5 py-2 text-sm font-mono text-white focus:ring-2 focus:ring-purple-500 focus:border-purple-500 focus:outline-none"
                                    />
                                    <p className="text-[11px] text-gray-500">
                                        Make sure the model supports audio output (<code className="text-gray-400">responseModalities: [&quot;AUDIO&quot;]</code>).
                                    </p>
                                </div>
                            )}
                        </div>
                    </div>

                    {error && (
                        <div className="bg-red-950/60 border border-red-800/80 text-red-300 text-sm rounded-lg px-4 py-3">
                            {error}
                        </div>
                    )}

                    {statusMessage && (
                        <div className="bg-emerald-950/60 border border-emerald-800/80 text-emerald-300 text-sm rounded-lg px-4 py-3">
                            {statusMessage}
                        </div>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-gray-700/70">
                        <button
                            type="button"
                            onClick={handleReset}
                            className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-300 bg-gray-900/70 border border-gray-600 rounded-lg hover:bg-gray-700 transition-colors"
                        >
                            <RefreshIcon className="w-4 h-4" />
                            <span>Reset to Auto</span>
                        </button>
                        <button
                            type="submit"
                            disabled={!hasUnsavedChanges && selectedOption !== CUSTOM_MODE_ID}
                            className="px-6 py-2.5 text-sm font-semibold text-white bg-gradient-to-r from-purple-600 to-blue-600 rounded-lg hover:from-purple-500 hover:to-blue-500 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-gray-800 focus:ring-purple-500 disabled:from-gray-600 disabled:to-gray-700 disabled:cursor-not-allowed transition-all"
                        >
                            Save Model Setting
                        </button>
                    </div>
                </section>
            </form>

            <section className="bg-gray-800/60 rounded-xl border border-gray-700/80 p-5 text-sm text-gray-400 space-y-1.5">
                <h3 className="text-sm font-semibold text-gray-200">Server-Managed API Key</h3>
                <p className="text-xs leading-relaxed">
                    Your Gemini API key is configured automatically on the server and does not need to be entered here. You can view or update it in the <strong className="text-gray-200">Settings &gt; Secrets</strong> panel.
                </p>
            </section>
        </div>
    );
};

export default UserSettingsPage;
