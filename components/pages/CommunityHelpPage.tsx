

import React, { useState, useEffect } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import { LifebuoyIcon, PhotoIcon, HeartIcon, PlayCircleIcon } from '../icons';
import ImmigrationAwareness from '../tools/ImmigrationAwareness';
import AiHelpOverview from './AiHelpOverview';
import PhotoRestorer from '../tools/PhotoRestorer';
import InformationalVideos from '../tools/InformationalVideos';
import { logToolUsage } from '../../services/trackingService';

interface AiHelpPageProps {
    user: { id: string; name:string; picture: string };
}

const AiHelpPage: React.FC<AiHelpPageProps> = ({ user }) => {
    const [error, setError] = useState<string | null>(null);

    const helpTopics = [
        { id: 'overview', name: 'Our Mission', icon: HeartIcon },
        { id: 'immigration-awareness', name: 'Immigration Awareness', icon: LifebuoyIcon },
        { id: 'photo-restoration', name: 'Photo Restoration', icon: PhotoIcon },
        { id: 'video-guides', name: 'Informational Videos', icon: PlayCircleIcon },
    ];

    const location = useLocation();
    useEffect(() => {
        const pathParts = location.pathname.split('/');
        const currentToolId = pathParts[pathParts.length - 1];
        const topic = helpTopics.find(t => t.id === currentToolId);
        
        if (topic && topic.id !== 'overview') {
            setError(null); // Clear error on tool change
            logToolUsage(user.id, `ai-help-${topic.id}`, topic.name);
        }
    }, [location.pathname, user.id]);


    const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
        `w-full flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
        isActive ? 'bg-brand-blue text-white' : 'text-gray-300 hover:bg-gray-800 hover:text-white'
        }`;
    
    return (
        <div className="flex h-full">
            <aside className="w-64 bg-gray-900/60 p-4 border-r border-gray-700 flex-shrink-0 hidden md:block">
                <nav className="space-y-2">
                    <h2 className="px-4 pt-2 pb-4 text-sm font-semibold text-gray-400 uppercase tracking-wider">AI Help</h2>
                    {helpTopics.map(topic => (
                        <NavLink
                            key={topic.id}
                            to={topic.id}
                            className={navLinkClassName}
                        >
                            <topic.icon className="h-5 w-5" />
                            <span>{topic.name}</span>
                        </NavLink>
                    ))}
                </nav>
            </aside>

            <main className="flex-1 p-6 sm:p-8 lg:p-10 overflow-y-auto bg-gray-900/80">
                {error && (
                    <div className="relative bg-red-900/50 text-red-300 border border-red-700 rounded-lg p-4 mb-6 animate-fade-in-down" role="alert">
                        <p className="font-bold">An Error Occurred</p>
                        <p>{error}</p>
                        <button onClick={() => setError(null)} className="absolute top-2 right-2 p-1.5 text-red-300 hover:text-white leading-none">&times;</button>
                    </div>
                )}
                
                <Routes>
                    <Route index element={<Navigate to={helpTopics[0].id} replace />} />
                    <Route path="overview" element={<AiHelpOverview />} />
                    <Route path="immigration-awareness" element={<ImmigrationAwareness setError={setError} />} />
                    <Route path="photo-restoration" element={<PhotoRestorer setError={setError} />} />
                    <Route path="video-guides" element={<InformationalVideos setError={setError} />} />
                    <Route path="*" element={<Navigate to={helpTopics[0].id} replace />} />
                </Routes>
            </main>
        </div>
    );
};

export default AiHelpPage;