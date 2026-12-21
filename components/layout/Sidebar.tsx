import React from 'react';
import { DatabaseIcon, UserVoiceIcon, UsersIcon, UserCircleIcon } from '../icons/Icons';
import type { Page } from './Layout';

interface SidebarProps {
    activePage: Page;
    setActivePage: (page: Page) => void;
}

const navItems: { id: Page; name: string; icon: React.ReactNode }[] = [
    { id: 'data-suara', name: 'Data Suara', icon: <DatabaseIcon /> },
    { id: 'single-speaker', name: 'Single Speaker', icon: <UserVoiceIcon /> },
    { id: 'multi-speaker', name: 'Multi Speaker', icon: <UsersIcon /> },
    { id: 'user', name: 'User', icon: <UserCircleIcon /> },
];

const Sidebar: React.FC<SidebarProps> = ({ activePage, setActivePage }) => {
    return (
        <aside className="w-full md:w-64 bg-gray-900 text-gray-200 flex flex-col border-b md:border-b-0 md:border-r border-gray-800 md:fixed md:top-0 md:left-0 md:h-full z-20">
            <div className="px-4 py-3.5 md:p-5 border-b border-gray-800">
                <h1 className="text-xl md:text-2xl font-bold text-white tracking-tight">Gemini TTS Studio</h1>
            </div>
            <nav className="flex-grow p-2 overflow-x-auto md:overflow-visible">
                <ul className="flex md:flex-col gap-1">
                    {navItems.map((item) => (
                         <li key={item.id} className="flex-shrink-0">
                            <a
                                href="#"
                                onClick={(e) => {
                                    e.preventDefault();
                                    setActivePage(item.id);
                                }}
                                className={`w-full text-left flex items-center gap-2.5 md:gap-3 px-3.5 md:px-4 py-2 md:py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                                    activePage === item.id ? 'bg-purple-600 text-white shadow-sm' : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                                }`}
                            >
                                {item.icon}
                                {item.name}
                            </a>
                        </li>
                    ))}
                </ul>
            </nav>
            <div className="hidden md:block p-4 border-t border-gray-800 text-xs text-gray-500">
                <p>&copy; 2024 Gemini TTS</p>
            </div>
        </aside>
    );
};

export default Sidebar;