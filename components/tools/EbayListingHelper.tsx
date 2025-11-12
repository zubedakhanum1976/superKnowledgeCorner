

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { fileToMimeAndBase64, generateEbayListing, EbayListingResult, copyToClipboard } from '../../services/geminiService';
import {
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, CameraIcon, PriceTagIcon, CopyIcon, CheckIcon
} from '../icons';

interface EbayListingHelperProps {
    setError: (error: string | null) => void;
    onOpenCamera: () => void;
    onRegisterCaptureCallback: (callback: ((file: File) => void) | null) => void;
}

const EbayListingHelper: React.FC<EbayListingHelperProps> = ({ setError, onOpenCamera, onRegisterCaptureCallback }) => {
    const [productImageFile, setProductImageFile] = useState<File | null>(null);
    const [productImageUrl, setProductImageUrl] = useState<string>('');
    const [userDescription, setUserDescription] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [listingResult, setListingResult] = useState<EbayListingResult | null>(null);
    const [copiedStatus, setCopiedStatus] = useState({ title: false, description: false, keywords: false });
    const imageInputRef = useRef<HTMLInputElement>(null);

    const processNewImage = useCallback((file: File) => {
        setError(null);
        setProductImageFile(file);
        setListingResult(null);
        setUserDescription('');
    }, [setError]);
    
    useEffect(() => {
        onRegisterCaptureCallback(processNewImage);
        return () => onRegisterCaptureCallback(null);
    }, [onRegisterCaptureCallback, processNewImage]);

    useEffect(() => {
        if (!productImageFile) {
          setProductImageUrl('');
          return;
        }
        const objectUrl = URL.createObjectURL(productImageFile);
        setProductImageUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
      }, [productImageFile]);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            processNewImage(file);
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleGenerateListing = async () => {
        if (!productImageFile) {
            setError("Please upload a product image.");
            return;
        }
        if (!userDescription.trim()) {
            setError("Please provide a basic description of your product.");
            return;
        }
        setError(null);
        setIsLoading(true);
        setListingResult(null);
        try {
            const image = await fileToMimeAndBase64(productImageFile);
            const result = await generateEbayListing(image, userDescription);
            setListingResult(result);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to generate listing: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleCopyToClipboard = (text: string, type: 'title' | 'description' | 'keywords') => {
        copyToClipboard(text, (isCopied) => {
            setCopiedStatus(prev => ({ ...prev, [type]: isCopied }));
        });
    };

    return (
        <div className="animate-fade-in">
            <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden"/>
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><PriceTagIcon className="h-8 w-8 text-brand-blue-light" /> eBay Listing Helper</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">Upload a photo and a brief description of your item to generate a professional eBay listing.</p>
            </div>

            {!productImageFile ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                    <PriceTagIcon className="h-12 w-12 text-gray-500 mb-4" />
                    <h3 className="text-xl font-semibold text-white">Create Your Listing</h3>
                    <p className="text-gray-400 mt-2">Start by uploading or taking a photo of your product.</p>
                    <div className="mt-6 flex flex-col sm:flex-row gap-4">
                        <button onClick={() => imageInputRef.current?.click()} className="flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-light text-white font-semibold py-3 px-6 rounded-lg transition-colors">
                            <UploadIcon className="h-5 w-5" />
                            <span>Upload Photo</span>
                        </button>
                        <button onClick={onOpenCamera} className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-6 rounded-lg transition-colors">
                            <CameraIcon className="h-5 w-5" />
                            <span>Take Photo</span>
                        </button>
                    </div>
                </div>
            ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
                    {/* Left Column: Inputs */}
                    <div className="space-y-6">
                        <div className="flex flex-col items-center gap-4">
                            <h4 className="text-lg font-semibold text-gray-300">Your Product</h4>
                            {productImageUrl && <img src={productImageUrl} alt="Product" className="rounded-xl shadow-lg w-full object-contain max-h-[300px]" />}
                        </div>
                        <div className="text-center">
                            <button onClick={() => imageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">Change Photo</button>
                        </div>
                        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 space-y-4">
                            <div>
                                <label htmlFor="product-description" className="block text-lg font-medium text-white mb-2">Basic Description</label>
                                <textarea 
                                    id="product-description"
                                    value={userDescription}
                                    onChange={(e) => setUserDescription(e.target.value)}
                                    placeholder="e.g., 'Used blue nike sneakers, size 10. Good condition.'"
                                    rows={4}
                                    className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light transition"
                                />
                            </div>
                            <button onClick={handleGenerateListing} disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50">
                                {isLoading ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                                <span>Generate Listing</span>
                            </button>
                        </div>
                    </div>

                    {/* Right Column: Results */}
                    <div className="space-y-6">
                        {isLoading ? (
                            <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                                <div className="text-center">
                                    <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" />
                                    <p className="mt-4 text-gray-400">Generating your listing...</p>
                                </div>
                            </div>
                        ) : listingResult ? (
                            <div className="space-y-6">
                                <div className="relative">
                                    <h4 className="text-lg font-semibold text-white mb-2">Generated Title</h4>
                                    <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 text-gray-200">{listingResult.title}</div>
                                    <button onClick={() => handleCopyToClipboard(listingResult.title, 'title')} className="absolute top-10 right-3 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white">
                                        {copiedStatus.title ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                                    </button>
                                </div>
                                <div className="relative">
                                    <h4 className="text-lg font-semibold text-white mb-2">Generated Description</h4>
                                    <div className="bg-gray-800/50 p-4 rounded-lg border border-gray-700 text-gray-200 whitespace-pre-wrap leading-relaxed max-h-80 overflow-y-auto">{listingResult.description}</div>
                                    <button onClick={() => handleCopyToClipboard(listingResult.description, 'description')} className="absolute top-10 right-3 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white">
                                        {copiedStatus.description ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                                    </button>
                                </div>
                                <div>
                                    <h4 className="text-lg font-semibold text-white mb-2">Suggested Keywords</h4>
                                    <div className="flex flex-wrap gap-2">
                                        {listingResult.keywords.map((keyword, index) => (
                                            <span key={index} className="bg-gray-700 px-3 py-1 rounded-full text-sm text-gray-200">{keyword}</span>
                                        ))}
                                    </div>
                                    <button onClick={() => handleCopyToClipboard(listingResult.keywords.join(', '), 'keywords')} className="mt-3 flex items-center gap-2 text-sm text-brand-blue-light hover:underline">
                                        {copiedStatus.keywords ? <><CheckIcon className="h-4 w-4 text-green-400" /> Copied!</> : <><CopyIcon className="h-4 w-4" /> Copy All Keywords</>}
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                                <p className="text-gray-500">Your generated listing will appear here.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default EbayListingHelper;