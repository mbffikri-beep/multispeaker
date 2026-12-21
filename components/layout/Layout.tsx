import React, { useState } from 'react';
import Sidebar from './Sidebar';
import MultiSpeakerPage from '../../pages/MultiSpeakerPage';
import SingleSpeakerPage from '../../pages/SingleSpeakerPage';
import DataSuaraPage from '../../pages/DataSuaraPage';
import UserSettingsPage from '../../pages/UserSettingsPage';

export type Page = 'data-suara' | 'single-speaker' | 'multi-speaker' | 'user';

const Layout: React.FC = () => {
    const [activePage, setActivePage] = useState<Page>('multi-speaker');

    const renderContent = () => {
        switch (activePage) {
            case 'data-suara':
                return <DataSuaraPage />;
            case 'single-speaker':
                return <SingleSpeakerPage />;
            case 'multi-speaker':
                return <MultiSpeakerPage />;
            case 'user':
                return <UserSettingsPage />;
            default:
                return <MultiSpeakerPage />;
        }
    };

    return (
        <div className="min-h-screen flex flex-col md:flex-row bg-gray-900 text-gray-100">
            <Sidebar activePage={activePage} setActivePage={setActivePage} />
            <main className="flex-1 p-4 sm:p-6 lg:p-8 overflow-y-auto md:ml-64">
                <div className="max-w-6xl mx-auto">
                    {renderContent()}
                </div>
            </main>
        </div>
    );
};

export default Layout;
