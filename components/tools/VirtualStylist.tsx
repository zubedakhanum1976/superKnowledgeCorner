
import React, { useState, useRef, useEffect, useCallback } from 'react';
import { 
    editImageWithGemini, analyzeFashionWithGemini, FashionAnalysisResult, fileToMimeAndBase64
} from '../../services/geminiService';
import { 
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, UndoIcon, StylistIcon, FashionIcon, XIcon, CameraIcon
} from '../icons';

interface VirtualStylistProps {
    setError: (error: string | null) => void;
    onOpenCamera: () => void;
    onRegisterCaptureCallback: (callback: ((file: File) => void) | null) => void;
}

const VirtualStylist: React.FC<VirtualStylistProps> = ({ setError, onOpenCamera, onRegisterCaptureCallback }) => {
    const [fashionImageFile, setFashionImageFile] = useState<File | null>(null);
    const [fashionImageUrl, setFashionImageUrl] = useState<string>('');
    const [clothingImageFile, setClothingImageFile] = useState<File | null>(null);
    const [clothingImageUrl, setClothingImageUrl] = useState<string>('');
    const [isAnalyzingFashion, setIsAnalyzingFashion] = useState<boolean>(false);
    const [fashionAnalysisResult, setFashionAnalysisResult] = useState<FashionAnalysisResult | null>(null);
    const [fashionEditPrompt, setFashionEditPrompt] = useState<string>('');
    const [currentStyledImage, setCurrentStyledImage] = useState<{ url: string; base64: string } | null>(null);
    const [isEditingFashion, setIsEditingFashion] = useState<boolean>(false);
    const [stylePreference, setStylePreference] = useState<'original' | 'tryon'>('original');
    const [editedFashionAnalysisResult, setEditedFashionAnalysisResult] = useState<FashionAnalysisResult | null>(null);
    const [isAnalyzingEditedFashion, setIsAnalyzingEditedFashion] = useState<boolean>(false);
    const [fashionUndoStack, setFashionUndoStack] = useState<{url: string, base64: string}[]>([]);
    const fashionImageInputRef = useRef<HTMLInputElement>(null);
    const clothingImageInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        if (!fashionImageFile) { setFashionImageUrl(''); return; }
        const objectUrl = URL.createObjectURL(fashionImageFile);
        setFashionImageUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [fashionImageFile]);

    useEffect(() => {
        if (!clothingImageFile) { setClothingImageUrl(''); return; }
        const objectUrl = URL.createObjectURL(clothingImageFile);
        setClothingImageUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
    }, [clothingImageFile]);

    const handleStyledImageChange = useCallback(async (newImage: { url: string; base64: string } | null) => {
        setCurrentStyledImage(newImage);
    
        if (!newImage) {
            setEditedFashionAnalysisResult(null);
            return;
        }
    
        setIsAnalyzingEditedFashion(true);
        try {
            const newFashionResult = await analyzeFashionWithGemini(newImage.base64, 'image/png');
            setEditedFashionAnalysisResult(newFashionResult);
        } catch (e) {
            console.error("Failed to analyze fashion of the edited image.", e);
            setEditedFashionAnalysisResult(null); 
        } finally {
            setIsAnalyzingEditedFashion(false);
        }
    }, []);

    const processNewStylistImage = useCallback(async (file: File) => {
        setError(null);
        setFashionEditPrompt('');
        setFashionUndoStack([]);
        handleStyledImageChange(null);
        setFashionAnalysisResult(null);
        setFashionImageFile(file);
        setClothingImageFile(null);
        setEditedFashionAnalysisResult(null);

        setIsAnalyzingFashion(true);
        try {
            const { base64, mimeType } = await fileToMimeAndBase64(file);
            const fashionResult = await analyzeFashionWithGemini(base64, mimeType);
            setFashionAnalysisResult(fashionResult);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to analyze image: ${errorMessage}`);
            setFashionAnalysisResult(null);
        } finally {
            setIsAnalyzingFashion(false);
        }
    }, [setError, handleStyledImageChange]);
    
    useEffect(() => {
        onRegisterCaptureCallback(processNewStylistImage);
        return () => onRegisterCaptureCallback(null);
    }, [onRegisterCaptureCallback, processNewStylistImage]);

    const handleStylistImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            processNewStylistImage(file);
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleClothingImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setClothingImageFile(file);
        }
        if (event.target) {
            event.target.value = '';
        }
    };
    
    const handleResetStylist = () => {
        handleStyledImageChange(null);
        setFashionUndoStack([]);
        setFashionEditPrompt('');
        setClothingImageFile(null);
        setError(null);
    };
    
    const handleFashionUndo = async () => {
        if (fashionUndoStack.length === 0 || isEditingFashion) return;
    
        const lastImage = fashionUndoStack[fashionUndoStack.length - 1];
        setFashionUndoStack(prev => prev.slice(0, -1));
        await handleStyledImageChange(lastImage);
    };

    const handleFashionEdit = async (promptOverride?: string) => {
        const finalPrompt = promptOverride || fashionEditPrompt;
        
        const sourceImageForEditing = currentStyledImage
            ? { base64: currentStyledImage.base64, mimeType: 'image/png' }
            : fashionImageFile
            ? await fileToMimeAndBase64(fashionImageFile)
            : null;

        if (!sourceImageForEditing) {
            setError("Please upload a photo of a person first.");
            return;
        }
        if (!finalPrompt.trim() && !clothingImageFile) {
            setError("Please enter a style prompt, upload a clothing item, or select a color to change.");
            return;
        }

        setError(null);
        setIsEditingFashion(true);
        
        try {
            const personImage = sourceImageForEditing;
            const clothingItemImage = clothingImageFile ? await fileToMimeAndBase64(clothingImageFile) : null;
            
            const editedImageBase64 = await editImageWithGemini(personImage, clothingItemImage, finalPrompt, stylePreference, 'fashion');
            const newImageUrl = `data:image/png;base64,${editedImageBase64}`;
            
            const newStyledImage = { url: newImageUrl, base64: editedImageBase64 };
            if (currentStyledImage) {
                setFashionUndoStack(prev => [...prev, currentStyledImage]);
            }
            await handleStyledImageChange(newStyledImage);

        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to generate new look: ${errorMessage}`);
        } finally {
            setIsEditingFashion(false);
        }
    };

    const handleFashionColorChange = (itemName: string, newHexColor: string) => {
        const newPrompt = `Change the color of the '${itemName}' to '${newHexColor}'. Make sure only the '${itemName}' changes color.`;
        setFashionEditPrompt(newPrompt);
        handleFashionEdit(newPrompt);
    };

    const handleEditedFashionColorChange = (itemName: string, newHexColor: string) => {
        const newPrompt = `Regenerate the previous look, but this time make the '${itemName}' the color '${newHexColor}'.`;
        setFashionEditPrompt(newPrompt);
        handleFashionEdit(newPrompt);
    };

    return (
        <div className="animate-fade-in">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><StylistIcon className="h-8 w-8 text-brand-blue-light" />Virtual Stylist</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">Upload a photo to analyze fashion, then describe changes or upload a clothing item to create a new look.</p>
            </div>
            <input type="file" ref={fashionImageInputRef} onChange={handleStylistImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden" aria-label="Upload image for styling"/>
            {!fashionImageFile ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                    <StylistIcon className="h-12 w-12 text-gray-500 mb-4" />
                    <h3 className="text-xl font-semibold text-white">Try on a New Look</h3>
                    <p className="text-gray-400 mt-2">Start by providing a photo of a person.</p>
                    <div className="mt-6 flex flex-col sm:flex-row gap-4">
                        <button onClick={() => fashionImageInputRef.current?.click()} className="flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-light text-white font-semibold py-3 px-6 rounded-lg transition-colors">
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
                    <div className="flex flex-col gap-6">
                        <div className="flex flex-col items-center gap-4">
                            <h4 className="text-lg font-semibold text-gray-300">Original</h4>
                            {fashionImageUrl && <img src={fashionImageUrl} alt="Original" className="rounded-xl shadow-lg w-full object-contain max-h-[500px]" />}
                        </div>
                        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                            <label htmlFor="fashion-prompt" className="block text-lg font-medium text-white mb-2">Describe Your New Look</label>
                            <div className="flex flex-col sm:flex-row gap-4">
                                <input id="fashion-prompt" type="text" value={fashionEditPrompt} onChange={(e) => setFashionEditPrompt(e.target.value)} placeholder="e.g., 'put this dress on her' or change colors" className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light focus:border-brand-blue-light transition"/>
                                <div className="flex items-center gap-2 flex-shrink-0">
                                    <input type="file" ref={clothingImageInputRef} onChange={handleClothingImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden" aria-label="Upload clothing item"/>
                                    <button onClick={() => clothingImageInputRef.current?.click()} className="p-3 bg-gray-700 hover:bg-gray-600 rounded-lg transition-colors" title="Upload clothing item"><FashionIcon className="h-6 w-6 text-white"/></button>
                                    {clothingImageFile && clothingImageUrl && (
                                        <div className="relative">
                                            <img src={clothingImageUrl} alt="Clothing item" className="h-12 w-12 rounded-md object-cover" />
                                            <button onClick={() => setClothingImageFile(null)} className="absolute -top-1 -right-1 bg-red-600 hover:bg-red-500 rounded-full p-0.5 text-white"><XIcon className="h-3 w-3" /></button>
                                        </div>
                                    )}
                                    <button onClick={handleFashionUndo} disabled={fashionUndoStack.length === 0 || isEditingFashion} className="flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed" title="Undo last edit"><UndoIcon className="h-5 w-5" /><span className="hidden sm:inline">Undo</span></button>
                                    <button onClick={handleResetStylist} disabled={!currentStyledImage || isEditingFashion} className="flex items-center justify-center bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed" title="Start over"><span>Reset</span></button>
                                    <button onClick={() => handleFashionEdit()} disabled={isEditingFashion || isAnalyzingFashion} className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed">
                                        {isEditingFashion ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                                        <span>Generate</span>
                                    </button>
                                </div>
                            </div>
                            <div className="mt-4">
                                <label className="block text-sm font-medium text-gray-300 mb-2">Style Preference</label>
                                <div className="flex items-center gap-2 rounded-lg bg-gray-900 p-1">
                                    <button onClick={() => setStylePreference('original')} className={`flex-1 text-center px-4 py-2 text-sm rounded-md transition-colors ${stylePreference === 'original' ? 'bg-brand-blue text-white' : 'hover:bg-gray-700 text-gray-300'}`}>Match Original Style</button>
                                    <button onClick={() => setStylePreference('tryon')} className={`flex-1 text-center px-4 py-2 text-sm rounded-md transition-colors ${stylePreference === 'tryon' ? 'bg-brand-blue text-white' : 'hover:bg-gray-700 text-gray-300'}`}>Try-On Look</button>
                                </div>
                            </div>
                        </div>
                        <div className="text-center">
                            <button onClick={() => fashionImageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">Upload a different photo</button>
                        </div>
                    </div>
                    <div className="flex flex-col items-center gap-4">
                        <h4 className="text-lg font-semibold text-gray-300">Styled</h4>
                        {isEditingFashion ? (
                            <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[500px]">
                                <div className="text-center"><LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" /><p className="mt-4 text-gray-400">Generating your new look...</p></div>
                            </div>
                        ) : currentStyledImage ? (
                            <img src={currentStyledImage.url} alt="Styled" className="rounded-xl shadow-lg w-full object-contain max-h-[500px]" />
                        ) : (
                            <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[500px]"><p className="text-gray-500">Your new look will appear here.</p></div>
                        )}
                        {(currentStyledImage || isEditingFashion || isAnalyzingEditedFashion) && (
                            <div className="w-full bg-gray-800/50 p-4 rounded-xl border border-gray-700">
                                <h5 className="font-semibold text-brand-blue-light mb-3">New Look Details</h5>
                                {isAnalyzingEditedFashion || (isEditingFashion && !currentStyledImage) ? (
                                    <div className="flex items-center gap-2 text-gray-400 text-sm"><LoadingSpinnerIcon className="h-4 w-4 animate-spin"/><span>Analyzing new look...</span></div>
                                ) : editedFashionAnalysisResult && [...editedFashionAnalysisResult.clothing, ...editedFashionAnalysisResult.accessories].length > 0 ? (
                                    <ul className="space-y-2 text-sm text-gray-300 max-h-48 overflow-y-auto">
                                        {[...editedFashionAnalysisResult.clothing, ...editedFashionAnalysisResult.accessories].map((item, index) => (
                                            item.item && (
                                                <li key={`edited-${index}`} className="p-2 bg-gray-700/50 rounded-md flex justify-between items-center">
                                                    <span className="font-medium text-white">{item.item}</span>
                                                    {item.colorHex && (<div className="relative group"><label htmlFor={`edited-fashion-color-picker-${index}`} className="block w-8 h-8 rounded-full cursor-pointer border-2 border-gray-900/50 group-hover:border-white transition-all shadow-md" style={{ backgroundColor: item.colorHex }} title={`Change color of ${item.item}`}></label><input id={`edited-fashion-color-picker-${index}`} type="color" defaultValue={item.colorHex} onInput={(e) => handleEditedFashionColorChange(item.item, e.currentTarget.value)} className="absolute w-0 h-0 opacity-0"/></div>)}
                                                </li>
                                            )
                                        ))}
                                    </ul>
                                ) : currentStyledImage ? (<p className="text-gray-500 text-sm">Could not determine details for the new look.</p>) : null}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default VirtualStylist;
