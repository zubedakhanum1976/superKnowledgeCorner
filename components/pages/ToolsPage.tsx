import React, { useState, useRef, useCallback, useEffect } from 'react';
import { Routes, Route, NavLink, Navigate, useLocation } from 'react-router-dom';
import {
    WrenchIcon, VideoCameraIcon, TranslateIcon, MagnifyingGlassIcon,
    ChildIcon, ThumbnailIcon, StylistIcon, PriceTagIcon, MapPinIcon, FaceSmileIcon, FashionIcon, StoreIcon, BriefcaseIcon, HomeModernIcon
} from '../icons';
import { logToolUsage } from '../../services/trackingService';

import CameraCapture from '../CameraCapture';
import PhotoEditor from '../tools/PhotoEditor';
import VirtualStylist from '../tools/VirtualStylist';
import ThumbnailGenerator from '../tools/ThumbnailGenerator';
import VideoSummarizer from '../tools/VideoSummarizer';
import Translator from '../tools/Translator';
import SeoAssistant from '../tools/SeoAssistant';
import Eli5Explainer from '../tools/Eli5Explainer';
import EbayListingHelper from '../tools/EbayListingHelper';
import MapExplorer from '../tools/MapExplorer';
import EmotionMerchAssistant from '../tools/EmotionMerchAssistant';
import FabricAnalyzer from '../tools/FabricAnalyzer';
import SellerDashboard from '../tools/SellerDashboard';
import JobSearchAssistant from '../tools/JobSearchAssistant';
// Fix: Import the PropertyDashboard component to make it available for routing.
import PropertyDashboard from '../tools/PropertyDashboard';

interface ToolsPageProps {
    user: { id: string; name: string; picture: string };
}

const ToolsPage: React.FC<ToolsPageProps> = ({ user }) => {
    const [error, setError] = useState<string | null>(null);
    const [isCapturingPhoto, setIsCapturingPhoto] = useState<boolean>(false);

    const photoCaptureCallback = useRef<((file: File) => void) | null>(null);
    
    const onRegisterCaptureCallback = useCallback((callback: ((file: File) => void) | null) => {
        photoCaptureCallback.current = callback;
    }, []);

    const handlePhotoTaken = (file: File) => {
        if (photoCaptureCallback.current) {
            photoCaptureCallback.current(file);
        }
        setIsCapturingPhoto(false);
    };

    const toolConfig = [
        { id: 'seller-dashboard', name: 'Seller Dashboard', icon: StoreIcon },
        // Fix: Added the Property Dashboard to the tool configuration to make it appear in the UI.
        { id: 'property-dashboard', name: 'Property Dashboard', icon: HomeModernIcon },
        { id: 'photo-editor', name: 'Photo Editor', icon: WrenchIcon },
        { id: 'virtual-stylist', name: 'Virtual Stylist', icon: StylistIcon },
        { id: 'fabric-analyzer', name: 'Fabric Analyzer', icon: FashionIcon },
        { id: 'job-search-assistant', name: 'Job Search Assistant', icon: BriefcaseIcon },
        { id: 'ebay-helper', name: 'eBay Helper', icon: PriceTagIcon },
        { id: 'map-explorer', name: 'Map Explorer', icon: MapPinIcon },
        { id: 'thumbnail-generator', name: 'Thumbnail Generator', icon: ThumbnailIcon },
        { id: 'emotion-merch-assistant', name: 'Emotion Merch Assistant', icon: FaceSmileIcon },
        { id: 'video-summary', name: 'Video Summarizer', icon: VideoCameraIcon },
        { id: 'translator', name: 'Translator', icon: TranslateIcon },
        { id: 'seo-assistant', name: 'SEO Assistant', icon: MagnifyingGlassIcon },
        { id: 'eli5', name: 'ELI5 Explainer', icon: ChildIcon },
    ];

    const location = useLocation();
    useEffect(() => {
        const pathParts = location.pathname.split('/');
        const currentToolId = pathParts[pathParts.length - 1];
        const tool = toolConfig.find(t => t.id === currentToolId);
        
        if (tool) {
            setError(null); // Clear error on tool change
            logToolUsage(user.id, tool.id, tool.name);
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
                    <h2 className="px-4 pt-2 pb-4 text-sm font-semibold text-gray-400 uppercase tracking-wider">Tools</h2>
                    {toolConfig.map(tool => (
                        <NavLink
                            key={tool.id}
                            to={tool.id}
                            className={navLinkClassName}
                        >
                            <tool.icon className="h-5 w-5" />
                            <span>{tool.name}</span>
                        </NavLink>
                    ))}
                </nav>
            </aside>

            <main className="flex-1 p-6 sm:p-8 lg:p-10 overflow-y-auto bg-gray-900/80">
                {isCapturingPhoto && (
                    <CameraCapture
                        onCapture={handlePhotoTaken}
                        onCancel={() => setIsCapturingPhoto(false)}
                    />
                )}

                {error && (
                    <div className="relative bg-red-900/50 text-red-300 border border-red-700 rounded-lg p-4 mb-6 animate-fade-in-down" role="alert">
                        <p className="font-bold">An Error Occurred</p>
                        <p>{error}</p>
                        <button onClick={() => setError(null)} className="absolute top-2 right-2 p-1.5 text-red-300 hover:text-white leading-none">&times;</button>
                    </div>
                )}
                
                <Routes>
                    <Route index element={<Navigate to={toolConfig[0].id} replace />} />
                    <Route path="photo-editor" element={<PhotoEditor setError={setError} onOpenCamera={() => setIsCapturingPhoto(true)} onRegisterCaptureCallback={onRegisterCaptureCallback} />} />
                    <Route path="virtual-stylist" element={<VirtualStylist setError={setError} onOpenCamera={() => setIsCapturingPhoto(true)} onRegisterCaptureCallback={onRegisterCaptureCallback} />} />
                    <Route path="fabric-analyzer" element={<FabricAnalyzer setError={setError} onOpenCamera={() => setIsCapturingPhoto(true)} onRegisterCaptureCallback={onRegisterCaptureCallback} />} />
                    <Route path="seller-dashboard" element={<SellerDashboard setError={setError} onOpenCamera={() => setIsCapturingPhoto(true)} onRegisterCaptureCallback={onRegisterCaptureCallback} />} />
                    {/* Fix: Added a route for the Property Dashboard component to make it accessible. */}
                    <Route path="property-dashboard" element={<PropertyDashboard setError={setError} onOpenCamera={() => setIsCapturingPhoto(true)} onRegisterCaptureCallback={onRegisterCaptureCallback} />} />
                    <Route path="job-search-assistant" element={<JobSearchAssistant setError={setError} />} />
                    <Route path="ebay-helper" element={<EbayListingHelper setError={setError} onOpenCamera={() => setIsCapturingPhoto(true)} onRegisterCaptureCallback={onRegisterCaptureCallback} />} />
                    <Route path="map-explorer" element={<MapExplorer setError={setError} />} />
                    <Route path="thumbnail-generator" element={<ThumbnailGenerator setError={setError} />} />
                    <Route path="emotion-merch-assistant" element={<EmotionMerchAssistant setError={setError} onOpenCamera={() => setIsCapturingPhoto(true)} onRegisterCaptureCallback={onRegisterCaptureCallback} />} />
                    <Route path="video-summary" element={<VideoSummarizer setError={setError} />} />
                    <Route path="translator" element={<Translator setError={setError} />} />
                    <Route path="seo-assistant" element={<SeoAssistant setError={setError} />} />
                    <Route path="eli5" element={<Eli5Explainer setError={setError} />} />
                    <Route path="*" element={<Navigate to={toolConfig[0].id} replace />} />
                </Routes>

            </main>
        </div>
    );
};

export default ToolsPage;
