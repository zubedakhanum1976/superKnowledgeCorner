
import React, { useState } from 'react';
import { generateThumbnailsWithGemini } from '../../services/geminiService';
import { LoadingSpinnerIcon, SparklesIcon, ThumbnailIcon, MagnifyingGlassIcon, DownloadIcon } from '../icons';

interface ThumbnailGeneratorProps {
    setError: (error: string | null) => void;
}

const ThumbnailGenerator: React.FC<ThumbnailGeneratorProps> = ({ setError }) => {
    const [thumbnailTopic, setThumbnailTopic] = useState<string>('');
    const [isGeneratingThumbnails, setIsGeneratingThumbnails] = useState<boolean>(false);
    const [generatedThumbnails, setGeneratedThumbnails] = useState<string[]>([]);
    const [enlargedImageUrl, setEnlargedImageUrl] = useState<string | null>(null);

    const handleGenerateThumbnails = async () => {
        if (!thumbnailTopic.trim()) {
            setError("Please enter a video topic.");
            return;
        }
        setError(null);
        setIsGeneratingThumbnails(true);
        setGeneratedThumbnails([]);
        try {
            const thumbnails = await generateThumbnailsWithGemini(thumbnailTopic);
            setGeneratedThumbnails(thumbnails);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Thumbnail generation failed: ${errorMessage}`);
        } finally {
            setIsGeneratingThumbnails(false);
        }
    };

    return (
        <div className="animate-fade-in">
            {enlargedImageUrl && (
                <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 p-4" onClick={() => setEnlargedImageUrl(null)}>
                    <img src={enlargedImageUrl} alt="Enlarged thumbnail" className="max-w-full max-h-full rounded-lg" />
                </div>
            )}
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><ThumbnailIcon className="h-8 w-8 text-brand-blue-light" /> Thumbnail Generator</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">Enter a video topic and generate four distinct, professional YouTube thumbnails (16:9 aspect ratio) without any text.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <input type="text" value={thumbnailTopic} onChange={(e) => setThumbnailTopic(e.target.value)} placeholder="e.g., 'How to cook the perfect steak'" className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light"/>
                <button onClick={handleGenerateThumbnails} disabled={isGeneratingThumbnails} className="flex-shrink-0 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50">
                    {isGeneratingThumbnails ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                    <span>Generate</span>
                </button>
            </div>
            {isGeneratingThumbnails ? (
                <div className="text-center p-8"><LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin mx-auto" /><p className="mt-4 text-gray-400">Generating thumbnails...</p></div>
            ) : generatedThumbnails.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {generatedThumbnails.map((base64, index) => (
                        <div key={index} className="group relative overflow-hidden rounded-xl shadow-lg">
                            <img src={`data:image/png;base64,${base64}`} alt={`Thumbnail ${index + 1}`} className="w-full h-full object-cover"/>
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-4">
                                <button onClick={() => setEnlargedImageUrl(`data:image/png;base64,${base64}`)} className="p-3 bg-white/20 hover:bg-white/30 rounded-full text-white"><MagnifyingGlassIcon className="h-6 w-6" /></button>
                                <a href={`data:image/png;base64,${base64}`} download={`thumbnail-${index + 1}.png`} className="p-3 bg-white/20 hover:bg-white/30 rounded-full text-white"><DownloadIcon className="h-6 w-6" /></a>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
};

export default ThumbnailGenerator;
