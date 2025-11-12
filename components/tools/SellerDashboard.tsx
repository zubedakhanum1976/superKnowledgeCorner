import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
    fileToMimeAndBase64, 
    analyzeFashionWithGemini, 
    generateMarketplacePreviews, 
    MarketplacePreviewResult, 
    copyToClipboard,
    createStyledProductImage,
    removeImageBackground,
    changeImageBackground,
    MarketplaceListing,
    addImageReflection,
    addDropShadow,
    adjustImageLighting
} from '../../services/geminiService';
import {
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, CameraIcon, StoreIcon, CopyIcon, 
    CheckIcon, ClipboardDocumentListIcon, EbayIcon, EtsyIcon, AmazonIcon, FacebookIcon,
    HeartIcon, InformationCircleIcon, DownloadIcon, UndoIcon, UndoStepIcon, RedoStepIcon
} from '../icons';

interface SellerDashboardToolProps {
    setError: (error: string | null) => void;
    onOpenCamera: () => void;
    onRegisterCaptureCallback: (callback: ((file: File) => void) | null) => void;
}

const SellerDashboardTool: React.FC<SellerDashboardToolProps> = ({ setError, onOpenCamera, onRegisterCaptureCallback }) => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [isProcessing, setIsProcessing] = useState<boolean>(false);
    const [dashboardResult, setDashboardResult] = useState<MarketplacePreviewResult | null>(null);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const processNewImage = useCallback(async (file: File) => {
        setError(null);
        setImageFile(file);
        setDashboardResult(null);
        setIsProcessing(true);

        try {
            const image = await fileToMimeAndBase64(file);
            const fashionAnalysis = await analyzeFashionWithGemini(image.base64, image.mimeType);
            const previews = await generateMarketplacePreviews(fashionAnalysis, image);
            setDashboardResult(previews);

        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to build dashboard: ${errorMessage}`);
        } finally {
            setIsProcessing(false);
        }
    }, [setError]);
    
    useEffect(() => {
        onRegisterCaptureCallback(processNewImage);
        return () => onRegisterCaptureCallback(null);
    }, [onRegisterCaptureCallback, processNewImage]);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            processNewImage(file);
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    return (
        <div className="animate-fade-in">
            <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden"/>
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><StoreIcon className="h-8 w-8 text-brand-blue-light" /> Seller Dashboard</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">A centralized hub to create professional, platform-optimized, and culturally-intelligent product listings from a single photo.</p>
            </div>

            {!imageFile ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                    <StoreIcon className="h-12 w-12 text-gray-500 mb-4" />
                    <h3 className="text-xl font-semibold text-white">Build Your E-commerce Listing</h3>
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
                <div className="space-y-6">
                    {isProcessing ? (
                        <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                            <div className="text-center">
                                <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" />
                                <p className="mt-4 text-gray-400">Building your seller dashboard...</p>
                            </div>
                        </div>
                    ) : dashboardResult ? (
                        <SellerDashboard previews={dashboardResult} imageFile={imageFile} setError={setError} />
                    ) : (
                        <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                            <p className="text-gray-500">Your generated dashboard will appear here.</p>
                        </div>
                    )}
                     <div className="text-center">
                        <button onClick={() => imageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">
                            Analyze a different product
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Seller Dashboard UI Component ---
const SellerDashboard: React.FC<{ previews: MarketplacePreviewResult, imageFile: File, setError: (error: string | null) => void }> = ({ previews, imageFile, setError }) => {
    const [activeTab, setActiveTab] = useState<'ebay' | 'etsy' | 'amazon' | 'facebook'>('ebay');
    const [isStylingImage, setIsStylingImage] = useState(false);
    const [imageHistory, setImageHistory] = useState<string[]>([]);
    const [currentImageIndex, setCurrentImageIndex] = useState(-1);
    const [selectedOverlay, setSelectedOverlay] = useState('');
    const [selectedEffect, setSelectedEffect] = useState('');
    const [customBgPrompt, setCustomBgPrompt] = useState('');
    
    useEffect(() => {
        if (imageFile) {
            setSelectedOverlay('');
            setSelectedEffect('');
            setCustomBgPrompt('');
    
            const reader = new FileReader();
            reader.readAsDataURL(imageFile);
            reader.onload = () => {
                const dataUrl = reader.result as string;
                setImageHistory([dataUrl]);
                setCurrentImageIndex(0);
            };
            reader.onerror = () => {
                setError("Could not read the uploaded image file.");
                setImageHistory([]);
                setCurrentImageIndex(-1);
            };
        }
    }, [imageFile, setError]);

    const currentImageUrl = imageHistory[currentImageIndex];

    const tabs = [
        { id: 'ebay', name: 'eBay', icon: EbayIcon, color: 'hover:border-red-500', activeColor: 'border-red-500' },
        { id: 'etsy', name: 'Etsy', icon: EtsyIcon, color: 'hover:border-orange-500', activeColor: 'border-orange-500' },
        { id: 'amazon', name: 'Amazon', icon: AmazonIcon, color: 'hover:border-yellow-500', activeColor: 'border-yellow-500' },
        { id: 'facebook', name: 'Facebook', icon: FacebookIcon, color: 'hover:border-blue-500', activeColor: 'border-blue-500' },
    ];

    const platformData = {
        ebay: { data: previews.ebay as MarketplaceListing },
        etsy: { data: previews.etsy as MarketplaceListing },
        amazon: { data: previews.amazon as MarketplaceListing },
        facebook: { data: previews.facebook as MarketplaceListing },
    };
    
    const activePlatform = platformData[activeTab];

    const parseDataUrl = (dataUrl: string): { base64: string, mimeType: string } => {
        const [header, base64] = dataUrl.split(',');
        const mimeTypeMatch = header.match(/:(.*?);/);
        if (!mimeTypeMatch || !mimeTypeMatch[1] || !base64) {
            throw new Error("Could not parse image data URL.");
        }
        return { base64, mimeType: mimeTypeMatch[1] };
    };

    const handleImageModification = async (
        modificationFn: (image: { base64: string; mimeType: string }, prompt?: string) => Promise<string>,
        prompt?: string
    ) => {
        if (currentImageIndex < 0) return;
    
        setIsStylingImage(true);
        setError(null);
        try {
            const currentImage = parseDataUrl(imageHistory[currentImageIndex]);
            const styledBase64 = prompt
                ? await (modificationFn as (image: { base64: string; mimeType: string }, prompt: string) => Promise<string>)(currentImage, prompt)
                : await (modificationFn as (image: { base64: string; mimeType: string }) => Promise<string>)(currentImage);
            
            const newImageUrl = `data:image/png;base64,${styledBase64}`;
    
            const newHistory = [...imageHistory.slice(0, currentImageIndex + 1), newImageUrl];
            setImageHistory(newHistory);
            setCurrentImageIndex(newHistory.length - 1);
    
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to apply visual effect: ${errorMessage}`);
        } finally {
            setIsStylingImage(false);
        }
    };

    const handleApplyOverlay = (stylePrompt: string) => {
        setSelectedOverlay(stylePrompt);
        setSelectedEffect('');
        setCustomBgPrompt('');
        if (!stylePrompt) return;
        handleImageModification(createStyledProductImage, stylePrompt);
    };

    const handleApplyEffect = (effect: string) => {
        setSelectedEffect(effect);
        setSelectedOverlay('');
        setCustomBgPrompt('');
        if (!effect) return;
    
        let effectFn: ((image: { base64: string; mimeType: string }) => Promise<string>) | null = null;
        if (effect === 'remove-background') effectFn = removeImageBackground;
        else if (effect === 'add-reflection') effectFn = addImageReflection;
        else if (effect === 'add-drop-shadow') effectFn = addDropShadow;
        else if (effect === 'natural-lighting') effectFn = adjustImageLighting;
    
        if (effectFn) {
            handleImageModification(effectFn);
        }
    };

    const handleApplyCustomBackground = () => {
        if (!customBgPrompt.trim()) {
            setError("Please enter a custom background prompt.");
            return;
        }
        setSelectedOverlay('');
        setSelectedEffect('');
        handleImageModification(changeImageBackground, customBgPrompt);
    };

    const handleUndoStep = () => {
        if (currentImageIndex > 0) {
            setCurrentImageIndex(prev => prev - 1);
            setSelectedOverlay('');
            setSelectedEffect('');
            setCustomBgPrompt('');
        }
    };
    
    const handleRedoStep = () => {
        if (currentImageIndex < imageHistory.length - 1) {
            setCurrentImageIndex(prev => prev + 1);
            setSelectedOverlay('');
            setSelectedEffect('');
            setCustomBgPrompt('');
        }
    };
    
    const handleRevertToOriginal = () => {
        if (currentImageIndex > 0) {
            setCurrentImageIndex(0);
            setSelectedOverlay('');
            setSelectedEffect('');
            setCustomBgPrompt('');
        }
    };

    const handleHistoryImageClick = (index: number) => {
        if (isStylingImage) return;
        setCurrentImageIndex(index);
        setSelectedOverlay('');
        setSelectedEffect('');
        setCustomBgPrompt('');
    };

    const visualHistoryActions = (
        <div className="flex items-center gap-2">
            <button onClick={handleUndoStep} disabled={currentImageIndex <= 0 || isStylingImage} className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="Undo">
                <UndoStepIcon className="h-5 w-5 text-white" />
            </button>
            <button onClick={handleRedoStep} disabled={currentImageIndex >= imageHistory.length - 1 || isStylingImage} className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="Redo">
                <RedoStepIcon className="h-5 w-5 text-white" />
            </button>
            <button onClick={handleRevertToOriginal} disabled={currentImageIndex <= 0 || isStylingImage} className="p-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed transition-colors" title="Revert to Original">
                <UndoIcon className="h-5 w-5 text-white" />
            </button>
        </div>
    );

    return (
        <div className="space-y-6 animate-fade-in">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Left Column: Visuals & Intelligence */}
                <div className="lg:col-span-1 space-y-6">
                    <DashboardCard title="Product Visuals" headerActions={visualHistoryActions}>
                        <div className="relative group">
                            {isStylingImage && (
                                <div className="absolute inset-0 bg-black/60 flex items-center justify-center rounded-lg z-10">
                                    <LoadingSpinnerIcon className="h-8 w-8 animate-spin text-white" />
                                </div>
                            )}
                            {currentImageUrl && <img src={currentImageUrl} alt="Product for sale" className="rounded-lg shadow-md w-full" />}
                            {!isStylingImage && currentImageUrl && (
                                <a
                                    href={currentImageUrl}
                                    download="product-image.png"
                                    className="absolute top-3 right-3 flex items-center gap-2 px-3 py-1.5 bg-green-700/80 hover:bg-green-600 rounded-lg text-xs transition-colors backdrop-blur-sm text-white opacity-0 group-hover:opacity-100"
                                    title="Download styled image"
                                >
                                    <DownloadIcon className="h-4 w-4" />
                                    <span>Download</span>
                                </a>
                            )}
                        </div>
                        <div className="space-y-3">
                            <div>
                                <label htmlFor="overlay-select" className="text-sm font-medium text-gray-300">Apply Overlay:</label>
                                <select 
                                    id="overlay-select"
                                    value={selectedOverlay}
                                    onChange={(e) => handleApplyOverlay(e.target.value)}
                                    disabled={isStylingImage}
                                    className="w-full bg-gray-900 border border-gray-600 rounded-md p-2 text-white focus:ring-2 focus:ring-brand-blue-light transition mt-1"
                                >
                                    <option value="">None</option>
                                    <option value="New Arrival">New Arrival</option>
                                    <option value="Best Seller">Best Seller</option>
                                    <option value="Limited Edition">Limited Edition</option>
                                    <option value="Sale">Sale</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="effect-select" className="text-sm font-medium text-gray-300">Image Effects:</label>
                                <select 
                                    id="effect-select"
                                    value={selectedEffect}
                                    onChange={(e) => handleApplyEffect(e.target.value)}
                                    disabled={isStylingImage}
                                    className="w-full bg-gray-900 border border-gray-600 rounded-md p-2 text-white focus:ring-2 focus:ring-brand-blue-light transition mt-1"
                                >
                                    <option value="">None</option>
                                    <option value="remove-background">Remove Background</option>
                                    <option value="add-reflection">Add Reflection</option>
                                    <option value="add-drop-shadow">Add Drop Shadow</option>
                                    <option value="natural-lighting">Natural Lighting</option>
                                </select>
                            </div>
                            <div>
                                <label htmlFor="custom-bg-prompt" className="text-sm font-medium text-gray-300">Custom Background Prompt:</label>
                                <div className="flex gap-2 mt-1">
                                    <input 
                                        id="custom-bg-prompt"
                                        type="text"
                                        value={customBgPrompt}
                                        onChange={(e) => setCustomBgPrompt(e.target.value)}
                                        placeholder="e.g., on a wooden table with a plant"
                                        disabled={isStylingImage}
                                        className="flex-grow bg-gray-900 border border-gray-600 rounded-md p-2 text-white placeholder-gray-400 focus:ring-2 focus:ring-brand-blue-light transition"
                                    />
                                    <button 
                                        onClick={handleApplyCustomBackground}
                                        disabled={isStylingImage || !customBgPrompt.trim()}
                                        className="flex-shrink-0 flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-light text-white font-semibold py-2 px-4 rounded-lg disabled:opacity-50 transition-colors"
                                    >
                                        <SparklesIcon className="h-4 w-4" />
                                        Apply
                                    </button>
                                </div>
                            </div>
                        </div>
                        {imageHistory.length > 1 && (
                            <div className="w-full pt-4 border-t border-gray-700">
                                <h4 className="text-sm font-semibold text-gray-300 mb-2">History</h4>
                                <div className="flex gap-2 overflow-x-auto p-1 bg-gray-900/50 rounded-lg">
                                    {imageHistory.map((imgUrl, index) => (
                                        <div 
                                            key={index} 
                                            onClick={() => handleHistoryImageClick(index)}
                                            title={index === 0 ? 'Original' : `Edit ${index}`}
                                            className={`relative group h-16 w-16 rounded-md cursor-pointer flex-shrink-0 bg-gray-900 hover:opacity-80 transition-all ${currentImageIndex === index ? 'border-2 border-brand-blue-light' : 'border-2 border-transparent'}`}
                                        >
                                            <img 
                                                src={imgUrl} 
                                                alt={index === 0 ? 'Original' : `Edit ${index}`}
                                                className="h-full w-full rounded-sm object-contain"
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                    </DashboardCard>

                    <DashboardCard title="AI Style Intelligence">
                        <InfoField icon={ClipboardDocumentListIcon} label="Seller Pitch" text={previews.sellerSummary} />
                        <InfoField icon={HeartIcon} label="Emotional Tone" text={previews.emotionalTone} />
                        {previews.culturalNotes && previews.culturalNotes.toLowerCase() !== 'none' && (
                            <InfoField icon={InformationCircleIcon} label="Cultural Notes" text={previews.culturalNotes} />
                        )}
                    </DashboardCard>
                </div>
                {/* Right Column: Platform Details */}
                <div className="lg:col-span-2">
                    <DashboardCard title="Marketplace Listings">
                        <div className="border-b border-gray-700">
                            <nav className="-mb-px flex gap-4" aria-label="Tabs">
                                {tabs.map(tab => (
                                    <button
                                        key={tab.id}
                                        onClick={() => setActiveTab(tab.id as any)}
                                        className={`flex items-center gap-2 whitespace-nowrap border-b-2 py-3 px-1 text-sm font-medium transition-colors ${
                                            activeTab === tab.id
                                            ? `${tab.activeColor} text-brand-blue-light`
                                            : `border-transparent text-gray-400 ${tab.color}`
                                        }`}
                                    >
                                        <tab.icon className="h-5 w-5" />
                                        {tab.name}
                                    </button>
                                ))}
                            </nav>
                        </div>
                        <div className="py-4 space-y-4">
                            <div className="flex justify-between items-start">
                                <div className="flex-grow">
                                    <DashboardField label="Title" text={activePlatform.data.title} />
                                </div>
                                <div className="text-right ml-4 flex-shrink-0">
                                    <h5 className="text-sm font-semibold text-gray-400">Price</h5>
                                    <p className="text-2xl font-bold text-green-400">{activePlatform.data.price}</p>
                                </div>
                            </div>
                            <DashboardField label="Description" text={activePlatform.data.description} />
                            <DashboardField label="Tags / Keywords" tags={activePlatform.data.tags} />
                        </div>
                    </DashboardCard>
                </div>
            </div>
        </div>
    );
};

const DashboardCard: React.FC<{title: string, children: React.ReactNode, headerActions?: React.ReactNode}> = ({ title, children, headerActions }) => (
    <div className="bg-gray-800/50 rounded-xl border border-gray-700 p-4 space-y-4">
        <div className="flex justify-between items-center">
            <h4 className="text-lg font-bold text-white">{title}</h4>
            {headerActions && <div>{headerActions}</div>}
        </div>
        <div className="space-y-4">{children}</div>
    </div>
);

const InfoField: React.FC<{icon: React.ElementType, label: string, text: string}> = ({ icon: Icon, label, text }) => {
    const [isCopied, setIsCopied] = useState(false);
    return (
        <div className="relative border-t border-gray-700 pt-3">
            <h5 className="font-semibold text-brand-blue-light flex items-center gap-2 mb-1 text-sm">
                <Icon className="h-4 w-4" /> {label}
            </h5>
            <p className="text-gray-300 text-sm pr-8">{text}</p>
            <CopyButton text={text} onCopy={setIsCopied} isCopied={isCopied}/>
        </div>
    );
};

const DashboardField: React.FC<{label: string, text?: string, tags?: string[] | string}> = ({ label, text, tags }) => {
    const [isCopied, setIsCopied] = useState(false);
    const contentToCopy = text || (Array.isArray(tags) ? tags.join(', ') : tags || '');

    return (
        <div className="relative border-t border-gray-700 pt-3">
            <h5 className="text-sm font-semibold text-gray-400">{label}</h5>
            {text && <p className="text-gray-200 text-sm whitespace-pre-wrap mt-1 pr-10">{text}</p>}
            {tags && (
                <div className="flex flex-wrap gap-2 mt-2">
                    {/* Safeguard for tags being a string */}
                    {Array.isArray(tags) ? tags.map((tag, i) => (
                        <span key={i} className="bg-gray-700 px-2 py-1 rounded text-xs text-gray-200">{tag}</span>
                    )) : <span className="bg-gray-700 px-2 py-1 rounded text-xs text-gray-200">{tags}</span>}
                </div>
            )}
            <div className="flex justify-end mt-2">
                <button onClick={() => copyToClipboard(contentToCopy, setIsCopied)} className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition">
                    {isCopied ? <><CheckIcon className="h-3 w-3 text-green-400" />Copied!</> : <><CopyIcon className="h-3 w-3" />Copy</>}
                </button>
            </div>
        </div>
    )
};

const CopyButton: React.FC<{text: string, onCopy: (state: boolean) => void, isCopied: boolean}> = ({ text, onCopy, isCopied }) => (
    <button onClick={() => copyToClipboard(text, onCopy)} className="absolute top-2 right-2 p-1.5 bg-gray-700 hover:bg-gray-600 rounded-lg text-white" title={`Copy ${isCopied ? 'Copied' : ''}`}>
        {isCopied ? <CheckIcon className="h-4 w-4 text-green-400" /> : <CopyIcon className="h-4 w-4" />}
    </button>
);


export default SellerDashboardTool;