import React, { useState, useRef, useEffect, useCallback } from 'react';
import { fileToMimeAndBase64, analyzeFashionWithGemini, FashionAnalysisResult, generateEmotionAwareCaption, copyToClipboard, detectEmotionInPhoto, EmotionDetectionResult, generateCulturalAdaptation, CulturalAdaptationResult } from '../../services/geminiService';
import {
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, CameraIcon, FashionIcon, CopyIcon, CheckIcon, LightBulbIcon, HeartIcon, InformationCircleIcon, FaceSmileIcon, GlobeAltIcon, DownloadIcon
} from '../icons';

interface FabricAnalyzerProps {
    setError: (error: string | null) => void;
    onOpenCamera: () => void;
    onRegisterCaptureCallback: (callback: ((file: File) => void) | null) => void;
}

const FabricAnalyzer: React.FC<FabricAnalyzerProps> = ({ setError, onOpenCamera, onRegisterCaptureCallback }) => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState<string>('');
    const [isAnalyzing, setIsAnalyzing] = useState<boolean>(false);
    const [analysisResult, setAnalysisResult] = useState<FashionAnalysisResult | null>(null);
    const [isGeneratingCaption, setIsGeneratingCaption] = useState<boolean>(false);
    const [generatedCaption, setGeneratedCaption] = useState<string>('');
    const [isCaptionCopied, setIsCaptionCopied] = useState<boolean>(false);
    const [emotionResult, setEmotionResult] = useState<EmotionDetectionResult | null>(null);
    const [isDetectingEmotion, setIsDetectingEmotion] = useState<boolean>(false);
    const [targetCulture, setTargetCulture] = useState<string>('');
    const [isAdapting, setIsAdapting] = useState<boolean>(false);
    const [adaptationResult, setAdaptationResult] = useState<CulturalAdaptationResult | null>(null);

    const imageInputRef = useRef<HTMLInputElement>(null);

    const processNewImage = useCallback(async (file: File) => {
        setError(null);
        setImageFile(file);
        setAnalysisResult(null);
        setEmotionResult(null);
        setGeneratedCaption('');
        setAdaptationResult(null);
        setTargetCulture('');
        setIsAnalyzing(true);
        setIsDetectingEmotion(true);

        try {
            const image = await fileToMimeAndBase64(file);
            
            // Run both analyses in parallel
            const [fashion, emotion] = await Promise.all([
                analyzeFashionWithGemini(image.base64, image.mimeType),
                detectEmotionInPhoto(image)
            ]);
            
            setAnalysisResult(fashion);
            setEmotionResult(emotion);

        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to analyze image: ${errorMessage}`);
        } finally {
            setIsAnalyzing(false);
            setIsDetectingEmotion(false);
        }
    }, [setError]);
    
    useEffect(() => {
        onRegisterCaptureCallback(processNewImage);
        return () => onRegisterCaptureCallback(null);
    }, [onRegisterCaptureCallback, processNewImage]);

    useEffect(() => {
        if (!imageFile) {
          setImageUrl('');
          return;
        }
        const objectUrl = URL.createObjectURL(imageFile);
        setImageUrl(objectUrl);
        return () => URL.revokeObjectURL(objectUrl);
      }, [imageFile]);

    const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            processNewImage(file);
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleGenerateCaption = async () => {
        if (!analysisResult || !emotionResult) {
            setError("Please analyze an image first.");
            return;
        }
        setError(null);
        setIsGeneratingCaption(true);
        setGeneratedCaption('');
        try {
            const caption = await generateEmotionAwareCaption(analysisResult, emotionResult.emotion);
            setGeneratedCaption(caption);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to generate caption: ${errorMessage}`);
        } finally {
            setIsGeneratingCaption(false);
        }
    };

    const handleGenerateAdaptation = async () => {
        if (!analysisResult || !imageFile) {
            setError("Please analyze an image first.");
            return;
        }
        if (!targetCulture.trim()) {
            setError("Please enter a target culture or style.");
            return;
        }
        setError(null);
        setIsAdapting(true);
        setAdaptationResult(null);
        try {
            const image = await fileToMimeAndBase64(imageFile);
            const result = await generateCulturalAdaptation(image, analysisResult, targetCulture);
            setAdaptationResult(result);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to generate adaptation: ${errorMessage}`);
        } finally {
            setIsAdapting(false);
        }
    };

    return (
        <div className="animate-fade-in">
            <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden"/>
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><FashionIcon className="h-8 w-8 text-brand-blue-light" /> Fabric & Fashion Analyzer</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">Upload a photo to get a detailed analysis of clothing, fabrics, emotional tone, and styling suggestions.</p>
            </div>

            {!imageFile ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                    <FashionIcon className="h-12 w-12 text-gray-500 mb-4" />
                    <h3 className="text-xl font-semibold text-white">Analyze Your Style</h3>
                    <p className="text-gray-400 mt-2">Start by uploading or taking a photo.</p>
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
                    {/* Left Column: Image & Analysis */}
                    <div className="space-y-6">
                        <div className="flex flex-col items-center gap-4">
                            <h4 className="text-lg font-semibold text-gray-300">Your Photo</h4>
                            {imageUrl && <img src={imageUrl} alt="Uploaded for fashion analysis" className="rounded-xl shadow-lg w-full object-contain max-h-[400px]" />}
                        </div>
                        <div className="text-center">
                            <button onClick={() => imageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">Change Photo</button>
                        </div>
                        
                        {isAnalyzing || isDetectingEmotion ? (
                             <div className="flex flex-col items-center justify-center p-12 bg-gray-800/50 rounded-2xl border border-gray-700">
                                <LoadingSpinnerIcon className="h-8 w-8 animate-spin text-brand-blue-light" />
                                <span className="mt-4 text-gray-400">Performing detailed analysis...</span>
                             </div>
                        ) : (
                            <>
                                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2"><FaceSmileIcon className="h-5 w-5"/> Emotion Analysis</h4>
                                    {isDetectingEmotion ? (
                                        <div className="flex items-center gap-2 text-gray-400"><LoadingSpinnerIcon className="h-5 w-5 animate-spin" /><span>Detecting emotion...</span></div>
                                    ) : emotionResult ? (
                                        <div className="space-y-2">
                                            <div className="flex items-baseline gap-3">
                                                <p className="text-2xl font-bold text-brand-blue-light">{emotionResult.emotion}</p>
                                                <span className="text-gray-400 text-sm">({(emotionResult.confidence * 100).toFixed(0)}% confidence)</span>
                                            </div>
                                            <p className="text-gray-300 text-sm italic">"{emotionResult.reasoning}"</p>
                                        </div>
                                    ) : (
                                        <p className="text-gray-500 text-sm">Could not detect emotion.</p>
                                    )}
                                </div>
                                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-white mb-3">Detected Items</h4>
                                    <div className="space-y-4 max-h-60 overflow-y-auto pr-2">
                                        {analysisResult?.clothing.length > 0 && (
                                            <div>
                                                <h5 className="font-semibold text-brand-blue-light">Clothing</h5>
                                                <ul className="space-y-3 mt-1">
                                                    {analysisResult.clothing.map((item, i) => (
                                                        <li key={`cloth-${i}`} className="text-sm">
                                                            <strong className="text-gray-200">{item.item}</strong>
                                                            <p className="text-gray-400">{item.description}</p>
                                                            <div className="flex gap-2 mt-1.5">
                                                                <span className="bg-gray-700 px-2 py-0.5 rounded text-xs text-gray-300">Fabric: {item.fabricType}</span>
                                                                <span className="bg-gray-700 px-2 py-0.5 rounded text-xs text-gray-300">Texture: {item.textureWeave}</span>
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                        {analysisResult?.accessories.length > 0 && (
                                            <div>
                                                <h5 className="font-semibold text-brand-blue-light">Accessories</h5>
                                                <ul className="space-y-3 mt-1">
                                                    {analysisResult.accessories.map((item, i) => (
                                                        <li key={`acc-${i}`} className="text-sm">
                                                            <strong className="text-gray-200">{item.item}</strong>
                                                            <p className="text-gray-400">{item.description}</p>
                                                            <div className="flex gap-2 mt-1.5">
                                                                <span className="bg-gray-700 px-2 py-0.5 rounded text-xs text-gray-300">Material: {item.fabricType}</span>
                                                                <span className="bg-gray-700 px-2 py-0.5 rounded text-xs text-gray-300">Texture: {item.textureWeave}</span>
                                                            </div>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </div>
                                        )}
                                        {analysisResult?.hairAndMakeup.length === 0 && analysisResult?.clothing.length === 0 && analysisResult?.accessories.length === 0 && <p className="text-gray-500">No specific fashion items were detected.</p>}
                                    </div>
                                </div>
                                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-white mb-3">Style Profile</h4>
                                    <div className="space-y-4">
                                        <div>
                                            <h5 className="font-semibold text-brand-blue-light flex items-center gap-2"><HeartIcon className="h-4 w-4" /> Emotional Tone</h5>
                                            <p className="text-gray-300 mt-1 pl-6 text-sm italic">"{analysisResult?.emotionalTone}"</p>
                                        </div>
                                        {analysisResult?.culturalNotes && analysisResult.culturalNotes.toLowerCase() !== 'none' && (
                                            <div>
                                                <h5 className="font-semibold text-brand-blue-light flex items-center gap-2"><InformationCircleIcon className="h-4 w-4" /> Cultural Notes</h5>
                                                <p className="text-gray-300 mt-1 pl-6 text-sm">{analysisResult.culturalNotes}</p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2"><LightBulbIcon className="h-5 w-5"/> Styling Suggestions</h4>
                                    <ul className="list-disc list-inside space-y-2 text-gray-300 text-sm">
                                        {analysisResult?.stylingSuggestions.map((suggestion, i) => <li key={`sugg-${i}`}>{suggestion}</li>)}
                                    </ul>
                                </div>
                            </>
                        )}
                    </div>

                    {/* Right Column: Captions & Adaptation */}
                    <div className="space-y-6">
                        {analysisResult && !isAnalyzing && (
                             <>
                                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                                        <GlobeAltIcon className="h-5 w-5" /> Cultural Adaptation
                                    </h4>
                                    <p className="text-sm text-gray-400 mb-4">Visualize this look adapted for a different cultural context or style.</p>
                                    <div className="flex flex-col sm:flex-row gap-4">
                                        <input 
                                            type="text" 
                                            value={targetCulture} 
                                            onChange={(e) => setTargetCulture(e.target.value)} 
                                            placeholder="e.g., 'Japanese Street Style'" 
                                            className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light"
                                            disabled={isAdapting}
                                        />
                                        <button onClick={handleGenerateAdaptation} disabled={isAdapting || !targetCulture.trim()} className="flex-shrink-0 flex items-center justify-center gap-2 bg-purple-600 hover:bg-purple-700 text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:opacity-50">
                                            {isAdapting ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                                            <span>Adapt Look</span>
                                        </button>
                                    </div>
                                </div>
                                {isAdapting && (
                                    <div className="mt-4 text-center p-12 bg-gray-800/50 rounded-2xl border border-gray-700">
                                        <LoadingSpinnerIcon className="h-8 w-8 mx-auto animate-spin text-brand-blue-light" />
                                        <p className="mt-4 text-gray-400">Generating adapted look...</p>
                                    </div>
                                )}
                                {adaptationResult && (
                                    <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 space-y-6 animate-fade-in">
                                        <div>
                                            <h4 className="text-lg font-semibold text-white mb-3">Adapted Look for: <span className="text-brand-blue-light">{targetCulture}</span></h4>
                                            <div className="relative">
                                                <img src={`data:image/png;base64,${adaptationResult.imageBase64}`} alt={`Adapted look for ${targetCulture}`} className="rounded-xl shadow-lg w-full object-contain" />
                                                <a href={`data:image/png;base64,${adaptationResult.imageBase64}`} download={`adapted-look-${targetCulture.replace(/\s+/g, '-')}.png`} className="absolute top-3 right-3 p-2 bg-black/50 hover:bg-black/70 rounded-full text-white transition-opacity" title="Download adapted image">
                                                    <DownloadIcon className="h-5 w-5" />
                                                </a>
                                            </div>
                                        </div>
                                        <div className="space-y-4">
                                            <div>
                                                <h5 className="font-semibold text-brand-blue-light flex items-center gap-2"><InformationCircleIcon className="h-4 w-4" /> Perception</h5>
                                                <p className="text-gray-300 mt-1 pl-6 text-sm italic">"{adaptationResult.perception}"</p>
                                            </div>
                                            <div>
                                                <h5 className="font-semibold text-brand-blue-light flex items-center gap-2"><LightBulbIcon className="h-5 w-5" /> Suggested Modifications</h5>
                                                <ul className="list-disc list-inside space-y-1 text-gray-300 text-sm mt-1 pl-6">
                                                    {adaptationResult.modifications.map((mod, i) => <li key={`mod-${i}`}>{mod}</li>)}
                                                </ul>
                                            </div>
                                            <div>
                                                <h5 className="font-semibold text-brand-blue-light flex items-center gap-2"><SparklesIcon className="h-4 w-4" /> Cultural Nuances</h5>
                                                <ul className="list-disc list-inside space-y-1 text-gray-300 text-sm mt-1 pl-6">
                                                    {adaptationResult.nuances.map((nu, i) => <li key={`nu-${i}`}>{nu}</li>)}
                                                </ul>
                                            </div>
                                        </div>
                                    </div>
                                )}

                                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                    <h4 className="text-lg font-semibold text-white mb-3">Emotion-Aware Captioning</h4>
                                    <p className="text-sm text-gray-400 mb-4">Generate a social media caption that reflects both the style and the mood of the photo.</p>
                                    <button onClick={handleGenerateCaption} disabled={!analysisResult || !emotionResult || isGeneratingCaption || isAnalyzing} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50">
                                        {isGeneratingCaption ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                                        <span>{isGeneratingCaption ? 'Generating...' : 'Generate Caption'}</span>
                                    </button>
                                </div>
                             </>
                        )}
                        {(isGeneratingCaption || generatedCaption) && (
                             <div className="space-y-2">
                                <h4 className="text-lg font-semibold text-white">Generated Social Caption</h4>
                                <div className="relative bg-indigo-900/30 p-6 rounded-xl border border-indigo-700 min-h-[100px]">
                                    {isGeneratingCaption ? (
                                        <div className="flex items-center justify-center h-full text-gray-400"><LoadingSpinnerIcon className="h-6 w-6 mr-2"/> Thinking...</div>
                                    ) : (
                                        <>
                                            <p className="text-lg text-gray-200 whitespace-pre-wrap italic">"{generatedCaption}"</p>
                                            <button onClick={() => copyToClipboard(generatedCaption, setIsCaptionCopied)} className="absolute top-3 right-3 p-2 bg-indigo-700 hover:bg-indigo-600 rounded-lg text-white">
                                                {isCaptionCopied ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                                            </button>
                                        </>
                                    )}
                                </div>
                             </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default FabricAnalyzer;