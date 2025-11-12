import React, { useState, useRef } from 'react';
import { fileToMimeAndBase64, restoreOldPhoto } from '../../services/geminiService';
import {
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, PhotoIcon, DownloadIcon, InformationCircleIcon
} from '../icons';

interface PhotoRestorerProps {
    setError: (error: string | null) => void;
}

const PhotoRestorer: React.FC<PhotoRestorerProps> = ({ setError }) => {
    const [originalImage, setOriginalImage] = useState<{ url: string; file: File } | null>(null);
    const [restoredImage, setRestoredImage] = useState<string | null>(null);
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setError(null);
            setRestoredImage(null);
            const url = URL.createObjectURL(file);
            setOriginalImage({ url, file });
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleRestorePhoto = async () => {
        if (!originalImage) {
            setError("Please upload a photo to restore.");
            return;
        }
        setError(null);
        setIsLoading(true);
        setRestoredImage(null);
        try {
            const image = await fileToMimeAndBase64(originalImage.file);
            const result = await restoreOldPhoto(image);
            setRestoredImage(`data:image/png;base64,${result}`);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to restore photo: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="animate-fade-in max-w-5xl mx-auto">
            <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden"/>
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3">
                    <PhotoIcon className="h-8 w-8 text-brand-blue-light" />
                    Photo Restoration
                </h2>
                <p className="text-gray-300 mt-2">Bring your old, faded, or damaged photos back to life.</p>
            </div>

            <div className="mb-8 p-4 bg-gray-800 border border-gray-700 rounded-lg flex items-start gap-3 text-gray-300">
                <InformationCircleIcon className="h-6 w-6 text-brand-blue-light flex-shrink-0 mt-1" />
                <div>
                    <h3 className="font-semibold text-white">Why Restore Photos?</h3>
                    <p className="text-sm">
                        Beyond just improving a picture, restoring old photos helps preserve your family's story. For community members, especially those navigating immigration, these photos can be vital for strengthening family bonds, honoring heritage, and even supporting official applications by providing clearer proof of relationships.
                    </p>
                </div>
            </div>

            {!originalImage && (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                    <PhotoIcon className="h-12 w-12 text-gray-500 mb-4" />
                    <h3 className="text-xl font-semibold text-white">Restore a Memory</h3>
                    <p className="text-gray-400 mt-2">Start by uploading a photo you want to enhance.</p>
                    <div className="mt-6">
                        <button onClick={() => imageInputRef.current?.click()} className="flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-light text-white font-semibold py-3 px-6 rounded-lg transition-colors">
                            <UploadIcon className="h-5 w-5" />
                            <span>Upload Photo</span>
                        </button>
                    </div>
                </div>
            )}

            {originalImage && (
                <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                        {/* Before */}
                        <div className="text-center">
                            <h3 className="text-xl font-semibold text-white mb-3">Before</h3>
                            <img src={originalImage.url} alt="Original" className="rounded-xl shadow-lg w-full object-contain max-h-[400px]" />
                        </div>
                        {/* After */}
                        <div className="text-center">
                            <h3 className="text-xl font-semibold text-white mb-3">After</h3>
                            <div className="relative w-full aspect-square max-h-[400px] bg-gray-800/50 rounded-xl flex items-center justify-center mx-auto">
                                {isLoading ? (
                                    <div className="text-center">
                                        <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" />
                                        <p className="mt-4 text-gray-400">Restoring your photo...</p>
                                    </div>
                                ) : restoredImage ? (
                                    <>
                                        <img src={restoredImage} alt="Restored" className="rounded-xl shadow-lg w-full object-contain max-h-[400px]" />
                                        <a
                                            href={restoredImage}
                                            download="restored-photo.png"
                                            className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 bg-green-700/80 hover:bg-green-600 rounded-lg text-xs transition-colors backdrop-blur-sm"
                                            title="Download restored image"
                                        >
                                            <DownloadIcon className="h-4 w-4" />
                                            <span>Download</span>
                                        </a>
                                    </>
                                ) : (
                                    <p className="text-gray-500">The restored image will appear here.</p>
                                )}
                            </div>
                        </div>
                    </div>
                    <div className="flex flex-col sm:flex-row justify-center items-center gap-4 pt-4">
                         <button onClick={() => imageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">
                            Upload a different photo
                        </button>
                        <button onClick={handleRestorePhoto} disabled={isLoading} className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-8 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50">
                            {isLoading ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                            <span>{restoredImage ? 'Restore Again' : 'Restore Photo'}</span>
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default PhotoRestorer;