

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
    editImageWithGemini, analyzeImageFeaturesWithGemini, ImageAnalysisResult, applyCulturalEmotionFilter, copyToClipboard
} from '../../services/geminiService';
import { 
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, CropIcon, UndoIcon, WrenchIcon, CameraIcon, UndoStepIcon, RedoStepIcon, DownloadIcon, PhotoIcon, CopyIcon, CheckIcon
} from '../icons';
import ImageCropper from '../ImageCropper';

interface PhotoEditorProps {
  setError: (error: string | null) => void;
  onOpenCamera: () => void;
  onRegisterCaptureCallback: (callback: ((file: File) => void) | null) => void;
}

const fileToDataUrl = (file: File): Promise<string> =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = (error) => reject(error);
  });
  
const PhotoEditor: React.FC<PhotoEditorProps> = ({ setError, onOpenCamera, onRegisterCaptureCallback }) => {
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState<number>(-1);
    const [prompt, setPrompt] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isCropping, setIsCropping] = useState<boolean>(false);
    const [originalImageAnalysis, setOriginalImageAnalysis] = useState<ImageAnalysisResult | null>(null);
    const [isAnalyzingOriginalFeatures, setIsAnalyzingOriginalFeatures] = useState<boolean>(false);
    const [pendingPrompt, setPendingPrompt] = useState<{ prompt: string, options?: { baseImageIndex?: number } } | null>(null);
    const [suggestedCaption, setSuggestedCaption] = useState<string>('');
    const [isCaptionCopied, setIsCaptionCopied] = useState<boolean>(false);
    const imageInputRef = useRef<HTMLInputElement>(null);
    const resultsRef = useRef<HTMLDivElement>(null);

    const presetEffects = [
        { name: 'Vintage', prompt: 'Apply a warm, faded vintage photo effect with slightly muted colors and a hint of grain to the current image.' },
        { name: 'Cinematic', prompt: 'Give the current image a cinematic look with high contrast, teal and orange color grading, and a slight vignette.' },
        { name: 'Black & White', prompt: 'Convert the current image to a dramatic, high-contrast black and white.' },
        { name: 'Dreamy Glow', prompt: 'Add a soft, dreamy glow effect to the current image, enhancing the highlights and giving it an ethereal feel.' },
        { name: 'Vibrant', prompt: 'Boost the color saturation and vibrance of the current image to make it pop with bright, lively colors.' },
        { name: 'HDR', prompt: 'Apply an HDR (High Dynamic Range) effect to the current image to bring out details in both the shadows and highlights, creating a sharp and detailed look.' },
    ];

    const culturalEmotionFilters = [
        { name: 'Japanese Wabi-sabi', description: 'Embraces imperfection, transience, and a quiet, melancholic beauty.' },
        { name: 'Indian Festive Warmth', description: 'Vibrant, rich colors, celebratory energy, and a sense of community.' },
        { name: 'Nordic Hygge', description: 'Cozy, comfortable, and content. Soft lighting, warm textures, and a feeling of simple pleasures.' },
        { name: 'Brazilian Saudade', description: 'A nostalgic and melancholic longing. Often associated with warm, soft-focus, and slightly faded visuals.' },
        { name: 'Italian Dolce Vita', description: 'The "sweet life". Carefree, glamorous, and joyful. Bright, sun-kissed colors and lively compositions.' },
    ];

    useEffect(() => {
        if (isLoading) {
            resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    }, [isLoading]);

    const processNewPhotoEditorImage = useCallback(async (file: File) => {
        setError(null);
        setPrompt('');
        setOriginalImageAnalysis(null);
        setSuggestedCaption('');
        setIsAnalyzingOriginalFeatures(true);
        try {
            const dataUrl = await fileToDataUrl(file);
            const [header, base64] = dataUrl.split(',');
            const mimeTypeMatch = header.match(/:(.*?);/);
            if (!mimeTypeMatch || !mimeTypeMatch[1]) {
              throw new Error("Could not parse file mime type.");
            }
            const mimeType = mimeTypeMatch[1];
            
            setHistory([dataUrl]);
            setHistoryIndex(0);

            const analysisResult = await analyzeImageFeaturesWithGemini(base64, mimeType);
            setOriginalImageAnalysis(analysisResult);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to process image: ${errorMessage}`);
        } finally {
            setIsAnalyzingOriginalFeatures(false);
        }
    }, [setError]);

    useEffect(() => {
        onRegisterCaptureCallback(processNewPhotoEditorImage);
        return () => onRegisterCaptureCallback(null);
    }, [onRegisterCaptureCallback, processNewPhotoEditorImage]);
    
    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            processNewPhotoEditorImage(file);
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleCropComplete = async (croppedFile: File) => {
        setIsCropping(false);
        setError(null);
        try {
            const newImageUrl = await fileToDataUrl(croppedFile);
            // Append the new image to the current history branch
            const newHistory = [...history.slice(0, historyIndex + 1), newImageUrl];
            setHistory(newHistory);
            setHistoryIndex(newHistory.length - 1);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to process cropped image: ${errorMessage}`);
        }
    };

    const runImageGeneration = useCallback(async (generationPrompt: string, options?: { baseImageIndex?: number }) => {
        if (history.length === 0) {
            setError("Please upload an image first.");
            return;
        }
    
        setError(null);
        setIsLoading(true);
        setSuggestedCaption('');
    
        try {
            // Determine the source image for the AI edit. Defaults to the current image.
            const sourceImageIndex = options?.baseImageIndex !== undefined ? options.baseImageIndex : historyIndex;
            const sourceImageUrl = history[sourceImageIndex];
    
            const [header, base64] = sourceImageUrl.split(',');
            const mimeTypeMatch = header.match(/:(.*?);/);
            if (!mimeTypeMatch || !mimeTypeMatch[1] || !base64) {
              throw new Error("Could not parse image data for editing.");
            }
            const imageToEdit = { base64, mimeType: mimeTypeMatch[1] };
    
            const editedImageBase64 = await editImageWithGemini(imageToEdit, null, generationPrompt, 'original', 'photo');
            const newImageUrl = `data:image/png;base64,${editedImageBase64}`;
    
            // This is the key fix: ALWAYS branch from the current point in history (`historyIndex`)
            // to avoid losing work like crops, even if the source image was from earlier in the history.
            const newHistory = [...history.slice(0, historyIndex + 1), newImageUrl];
            setHistory(newHistory);
            setHistoryIndex(newHistory.length - 1);
            
            setPrompt('');
    
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Generation failed: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    }, [history, historyIndex, setError]);

    useEffect(() => {
        if (pendingPrompt) {
            runImageGeneration(pendingPrompt.prompt, pendingPrompt.options);
            setPendingPrompt(null);
        }
    }, [pendingPrompt, runImageGeneration]);

    const handleGenerateClick = () => {
        if (!prompt.trim()) {
            setError("Please enter a prompt.");
            return;
        }
        setPendingPrompt({ prompt });
    };
    
    const handleColorChange = (originalColorName: string, newHexColor: string) => {
        // FIX: Apply color change to the CURRENT image to respect user edits like cropping.
        const newPrompt = `In the current image, find anything that is the color '${originalColorName}' and change its color to '${newHexColor}'. All other aspects and colors of the image must remain unchanged.`;
        setPrompt(newPrompt);
        // We no longer pass `baseImageIndex: 0`, so the change applies to the current image.
        setPendingPrompt({ prompt: newPrompt });
    };

    const handlePresetEffectClick = (effectPrompt: string) => {
        if (history.length === 0) {
            setError("Please upload an image first.");
            return;
        }
        setPrompt(effectPrompt);
        // FIX: Ensure preset effects are always applied to the current image in history.
        // This is done by not passing any `options`, so it defaults to `historyIndex`.
        setPendingPrompt({ prompt: effectPrompt });
    };

    const handleApplyCulturalFilter = useCallback(async (profileName: string) => {
        if (history.length === 0) {
            setError("Please upload an image first.");
            return;
        }

        setError(null);
        setIsLoading(true);
        setSuggestedCaption(''); // Clear previous caption
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });

        try {
            // Apply the filter to the CURRENT image in the history
            const sourceImageUrl = history[historyIndex]; 

            const [header, base64] = sourceImageUrl.split(',');
            const mimeTypeMatch = header.match(/:(.*?);/);
            if (!mimeTypeMatch || !mimeTypeMatch[1] || !base64) {
                throw new Error("Could not parse image data for filtering.");
            }
            const imageToFilter = { base64, mimeType: mimeTypeMatch[1] };

            const { imageBase64, caption } = await applyCulturalEmotionFilter(imageToFilter, profileName);
            const newImageUrl = `data:image/png;base64,${imageBase64}`;

            // Branch from the current point in history
            const newHistory = [...history.slice(0, historyIndex + 1), newImageUrl];
            setHistory(newHistory);
            setHistoryIndex(newHistory.length - 1);
            setSuggestedCaption(caption);
            
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Cultural filter failed: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    }, [history, historyIndex, setError]);

    const handleHistoryImageClick = (indexToRestore: number) => {
        if (isLoading || indexToRestore === historyIndex) return;
        setHistoryIndex(indexToRestore);
        setError(null);
        setSuggestedCaption('');
    };
    
    const handleRevertToOriginal = () => {
        if (historyIndex > 0) {
            setHistoryIndex(0);
            setError(null);
            setSuggestedCaption('');
        }
    };
    
    const handleUndoStep = () => {
        if (historyIndex > 0) {
            setHistoryIndex(prev => prev - 1);
            setSuggestedCaption('');
        }
    };
    
    const handleRedoStep = () => {
        if (historyIndex < history.length - 1) {
            setHistoryIndex(prev => prev + 1);
            setSuggestedCaption('');
        }
    };
    
    const imageInPreview = history[historyIndex];
    const originalImage = history[0];
    const previewPanelTitle = historyIndex > 0 ? 'Edited' : 'Preview';
    const placeholderText = "e.g., 'change background to a garden', 'make the photo clearer'";

    return (
        <div className="animate-fade-in">
            {isCropping && imageInPreview && (
                <ImageCropper
                    imageUrl={imageInPreview}
                    onCropComplete={handleCropComplete}
                    onCancel={() => setIsCropping(false)}
                />
            )}
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><WrenchIcon className="h-8 w-8 text-brand-blue-light" /> Photo Editor</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">Upload an image and use text prompts to edit it. Add filters, remove objects, change backgrounds, and more.</p>
            </div>
            <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden"/>

            {history.length === 0 ? (
                 <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                     <WrenchIcon className="h-12 w-12 text-gray-500 mb-4" />
                     <h3 className="text-xl font-semibold text-white">Start Editing</h3>
                     <p className="text-gray-400 mt-2">Begin by uploading or taking a photo.</p>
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
                    {/* Left Column: Controls & Original Image */}
                    <div className="space-y-6">
                        <div className="flex flex-col items-center gap-4">
                            <h4 className="text-lg font-semibold text-gray-300">Original</h4>
                            {originalImage && <img src={originalImage} alt="Original" className="rounded-xl shadow-lg w-full object-contain max-h-[400px]" />}
                        </div>
                         <div className="text-center">
                             <button onClick={() => imageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">Change Photo</button>
                         </div>
                        <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700">
                            <h5 className="font-semibold text-brand-blue-light mb-3">Original Image Color Palette</h5>
                            <div>
                                {isAnalyzingOriginalFeatures ? (
                                    <div className="flex items-center gap-2 text-gray-400 text-sm"><LoadingSpinnerIcon className="h-4 w-4 animate-spin"/><span>Analyzing...</span></div>
                                ) : originalImageAnalysis && originalImageAnalysis.dominantColors.length > 0 ? (
                                    <div className="flex flex-wrap gap-2">
                                        {originalImageAnalysis.dominantColors.map((color, index) => (
                                            <div key={`orig-color-${index}`} className="relative group">
                                                <label htmlFor={`color-picker-${index}`} className="block w-8 h-8 rounded-full cursor-pointer border-2 border-gray-900/50 group-hover:border-white transition-all shadow-md" style={{ backgroundColor: color.hex }} title={`Change ${color.name}`}></label>
                                                <input id={`color-picker-${index}`} type="color" defaultValue={color.hex} onInput={(e) => handleColorChange(color.name, e.currentTarget.value)} className="absolute w-0 h-0 opacity-0"/>
                                            </div>
                                        ))}
                                    </div>
                                ) : <p className="text-gray-500 text-sm">No color data.</p>}
                            </div>
                        </div>
                        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 space-y-4">
                            <div>
                                <label htmlFor="image-prompt" className="block text-lg font-medium text-white mb-2">Describe Your Edit</label>
                                <div className="flex flex-col sm:flex-row gap-4">
                                    <input id="image-prompt" type="text" value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={placeholderText} className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light focus:border-brand-blue-light transition"/>
                                    <button onClick={handleGenerateClick} disabled={isLoading} className="flex-shrink-0 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50">
                                        {isLoading ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                                        <span>Generate</span>
                                    </button>
                                </div>
                            </div>
                            <div>
                                <h5 className="text-md font-medium text-gray-300 mb-3">Or Try a Quick Effect</h5>
                                <div className="flex flex-wrap gap-2">
                                    {presetEffects.map(effect => (
                                        <button key={effect.name} onClick={() => handlePresetEffectClick(effect.prompt)} disabled={isLoading} className="px-4 py-2 bg-gray-700 text-sm text-white rounded-full hover:bg-gray-600 transition-colors disabled:opacity-50">
                                            {effect.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 space-y-4">
                            <div>
                                <h3 className="text-lg font-medium text-white mb-3 flex items-center gap-2">
                                    <PhotoIcon className="h-6 w-6 text-brand-blue-light" />
                                    Cultural Emotion Filters
                                </h3>
                                <p className="text-gray-400 text-sm mb-4">Transform your current photo with a distinct cultural aesthetic. Each filter provides a new image and a suggested caption.</p>
                                <div className="flex flex-wrap gap-2">
                                    {culturalEmotionFilters.map(filter => (
                                        <button 
                                            key={filter.name} 
                                            onClick={() => handleApplyCulturalFilter(filter.name)} 
                                            disabled={isLoading} 
                                            className="px-4 py-2 bg-gray-700 text-sm text-white rounded-full hover:bg-gray-600 transition-colors disabled:opacity-50"
                                            title={filter.description}
                                        >
                                            {filter.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </div>
                    </div>
                    {/* Right Column: Result */}
                    <div className="flex flex-col gap-4 w-full" ref={resultsRef}>
                         <div className="w-full flex justify-between items-center">
                            <h4 className="text-lg font-semibold text-gray-300">{previewPanelTitle}</h4>
                            {historyIndex > 0 && !isLoading && (
                                <a
                                    href={imageInPreview}
                                    download={`edited-image-${historyIndex}.png`}
                                    className="flex items-center gap-2 px-4 py-2 bg-green-700 hover:bg-green-600 rounded-lg text-sm transition-colors"
                                    title="Download edited image"
                                >
                                    <DownloadIcon className="h-5 w-5" />
                                    <span>Download</span>
                                </a>
                            )}
                         </div>

                         <div className="w-full flex flex-row items-start gap-4">
                             {/* Image Container */}
                             <div className="relative flex-grow flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                                {imageInPreview && (
                                    <img src={imageInPreview} alt="Preview of current edit" className={`rounded-xl shadow-lg w-full object-contain max-h-[400px] transition-all ${isLoading ? 'blur-sm brightness-50' : ''}`} />
                                )}
                                {isLoading ? (
                                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                                        <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" />
                                        <p className="mt-4 text-gray-200">Generating your edit...</p>
                                    </div>
                                 ) : !imageInPreview && (
                                    <p className="text-gray-500">Your edited image will appear here.</p>
                                 )}
                             </div>
                             {/* Vertical Button Group */}
                             <div className="flex flex-col gap-3">
                                 <button onClick={() => setIsCropping(true)} disabled={isLoading} className="w-28 flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50"><CropIcon className="h-5 w-5" /> Crop</button>
                                 <button onClick={handleUndoStep} disabled={historyIndex <= 0 || isLoading} className="w-28 flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50"><UndoStepIcon className="h-5 w-5" /> Undo</button>
                                 <button onClick={handleRedoStep} disabled={historyIndex >= history.length - 1 || isLoading} className="w-28 flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50"><RedoStepIcon className="h-5 w-5" /> Redo</button>
                                 <button onClick={handleRevertToOriginal} disabled={historyIndex <= 0 || isLoading} className="w-28 flex items-center justify-center gap-2 px-4 py-2 bg-gray-700 hover:bg-gray-600 rounded-lg disabled:opacity-50"><UndoIcon className="h-5 w-5" /> Revert</button>
                             </div>
                         </div>

                        {suggestedCaption && !isLoading && (
                            <div className="w-full mt-4 animate-fade-in">
                                <h4 className="text-md font-semibold text-gray-300 mb-2">Suggested Caption</h4>
                                <div className="relative bg-indigo-900/30 p-4 rounded-xl border border-indigo-700">
                                    <p className="text-gray-200 italic">"{suggestedCaption}"</p>
                                    <button 
                                        onClick={() => copyToClipboard(suggestedCaption, setIsCaptionCopied)} 
                                        className="absolute top-3 right-3 p-2 bg-indigo-700 hover:bg-indigo-600 rounded-lg text-white"
                                        title="Copy caption"
                                    >
                                        {isCaptionCopied ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                                    </button>
                                </div>
                            </div>
                        )}

                        {history.length > 1 && (
                            <div className="w-full mt-4">
                                 <h4 className="text-md font-semibold text-gray-300 mb-2">History</h4>
                                 <div className="flex gap-2 overflow-x-auto p-2 bg-gray-800/50 rounded-lg">
                                     {history.map((imgUrl, index) => (
                                        <div 
                                            key={index} 
                                            onClick={() => handleHistoryImageClick(index)}
                                            title={index === 0 ? 'Original' : `Edit ${index}`}
                                            className={`relative group h-20 w-20 rounded-md cursor-pointer flex-shrink-0 bg-gray-900/50 hover:opacity-80 transition-all ${historyIndex === index ? 'border-4 border-brand-blue-light' : 'border-4 border-transparent'}`}
                                        >
                                            <img 
                                                src={imgUrl} 
                                                alt={index === 0 ? 'Original' : `Edit ${index}`}
                                                className="h-full w-full rounded-sm object-contain"
                                            />
                                            {index > 0 && (
                                                <a
                                                    href={imgUrl}
                                                    download={`edited-image-${index}.png`}
                                                    onClick={(e) => e.stopPropagation()} // Prevent parent onClick from firing
                                                    title="Download this version"
                                                    className="absolute top-1 right-1 p-1 bg-black/50 hover:bg-black/70 rounded-full text-white opacity-0 group-hover:opacity-100 transition-opacity"
                                                >
                                                    <DownloadIcon className="h-4 w-4" />
                                                </a>
                                            )}
                                        </div>
                                     ))}
                                 </div>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default PhotoEditor;