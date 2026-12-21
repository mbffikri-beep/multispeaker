import React from 'react';

const PlaceholderPage: React.FC = () => {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center text-gray-400">
            <h1 className="text-4xl font-bold text-gray-200 mb-4">Coming Soon</h1>
            <p className="max-w-md">
                This page is under construction. Check back later for more exciting features!
            </p>
        </div>
    );
};

export default PlaceholderPage;
