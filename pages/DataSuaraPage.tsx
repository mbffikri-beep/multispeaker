import React, { useState, useMemo } from 'react';
import VoiceCard from '../components/VoiceCard';
import { MaleIcon, FemaleIcon } from '../components/icons/Icons';
import { AVAILABLE_VOICES, VOICE_CATEGORIES } from '../constants';

type GenderFilter = 'all' | 'male' | 'female';

const DataSuaraPage: React.FC = () => {
    const [genderFilter, setGenderFilter] = useState<GenderFilter>('all');

    const counts = useMemo(() => {
        const male = AVAILABLE_VOICES.filter((v) => v.gender === 'male').length;
        const female = AVAILABLE_VOICES.filter((v) => v.gender === 'female').length;
        return { all: AVAILABLE_VOICES.length, male, female };
    }, []);

    const visibleCategories = useMemo(() => {
        return VOICE_CATEGORIES.map((category) => ({
            category,
            voices: AVAILABLE_VOICES.filter(
                (v) => v.category === category && (genderFilter === 'all' || v.gender === genderFilter)
            ),
        })).filter((group) => group.voices.length > 0);
    }, [genderFilter]);

    return (
        <div className="space-y-8 pb-10">
            <section>
                <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-gray-800 pb-5 mb-6">
                    <div>
                        <h1 className="text-3xl font-bold text-white tracking-tight">Voice Library</h1>
                        <p className="mt-1 text-gray-400">
                            Explore the latest pre-built character voices available with Gemini 3.8 TTS. Sample previews play directly from <code className="text-purple-300 text-xs">public/sample/&lt;Name&gt;.mp3</code> without using API tokens.
                        </p>
                    </div>
                    <div className="flex items-center gap-2" role="group" aria-label="Filter voices by gender">
                        <button
                            type="button"
                            onClick={() => setGenderFilter('all')}
                            className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                                genderFilter === 'all'
                                    ? 'bg-purple-600 border-purple-500 text-white'
                                    : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-700'
                            }`}
                        >
                            All ({counts.all})
                        </button>
                        <button
                            type="button"
                            onClick={() => setGenderFilter('male')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                                genderFilter === 'male'
                                    ? 'bg-sky-600 border-sky-500 text-white'
                                    : 'bg-gray-800 border-gray-700 text-sky-300 hover:bg-gray-700'
                            }`}
                        >
                            <MaleIcon className="w-3.5 h-3.5" />
                            <span>Male ({counts.male})</span>
                        </button>
                        <button
                            type="button"
                            onClick={() => setGenderFilter('female')}
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                                genderFilter === 'female'
                                    ? 'bg-pink-600 border-pink-500 text-white'
                                    : 'bg-gray-800 border-gray-700 text-pink-300 hover:bg-gray-700'
                            }`}
                        >
                            <FemaleIcon className="w-3.5 h-3.5" />
                            <span>Female ({counts.female})</span>
                        </button>
                    </div>
                </header>

                <div className="space-y-6">
                    {visibleCategories.map(({ category, voices }) => (
                        <div key={category}>
                            <h2 className="text-lg font-semibold text-gray-100 mb-3 border-b border-gray-800 pb-2">
                                {category}
                            </h2>
                            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                                {voices.map((voice) => (
                                    <VoiceCard key={voice.id} voice={voice} />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </section>
        </div>
    );
};

export default DataSuaraPage;
