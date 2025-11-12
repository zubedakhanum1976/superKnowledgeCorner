import React, { useState, useRef, useEffect, useCallback } from 'react';
import { fileToMimeAndBase64, detectEmotionInPhoto, EmotionDetectionResult, generateMerchIdeas, MerchIdea, analyzeFashionWithGemini, FashionAnalysisResult } from '../../services/geminiService';
import {
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, CameraIcon, FaceSmileIcon, FashionIcon
} from '../icons';

interface EmotionMerchAssistantProps {
    setError: (error: string | null) => void;
    onOpenCamera: () => void;
    onRegisterCaptureCallback: (callback: ((file: File) => void) | null) => void;
}

const EmotionMerchAssistant: React.FC<EmotionMerchAssistantProps> = ({ setError, onOpenCamera, onRegisterCaptureCallback }) => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState<string>('');
    const [isDetecting, setIsDetecting] = useState<boolean>(false);
    const [isGenerating, setIsGenerating] = useState<boolean>(false);
    const [emotionResult, setEmotionResult] = useState<EmotionDetectionResult | null>(null);
    const [merchIdeas, setMerchIdeas] = useState<MerchIdea[] | null>(null);
    const [fashionResult, setFashionResult] = useState<FashionAnalysisResult | null>(null);
    const [isAnalyzingStyle, setIsAnalyzingStyle] = useState<boolean>(false);
    const imageInputRef = useRef<HTMLInputElement>(null);

    const processNewImage = useCallback(async (file: File) => {
        setError(null);
        setImageFile(file);
        setEmotionResult(null);
        setFashionResult(null);
        setMerchIdeas(null);
        setIsDetecting(true);
        setIsAnalyzingStyle(true);
        setIsGenerating(false);

        try {
            const image = await fileToMimeAndBase64(file);

            // Run detections in parallel
            const [detectionResult, fashionAnalysisResult] = await Promise.all([
                detectEmotionInPhoto(image),
                analyzeFashionWithGemini(image.base64, image.mimeType)
            ]);
            
            setEmotionResult(detectionResult);
            setFashionResult(fashionAnalysisResult);
            setIsDetecting(false);
            setIsAnalyzingStyle(false);

            // Automatically generate merch ideas after detecting both
            setIsGenerating(true);
            const ideas = await generateMerchIdeas(detectionResult.emotion, fashionAnalysisResult);
            setMerchIdeas(ideas);
            
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to process image: ${errorMessage}`);
        } finally {
            setIsDetecting(false);
            setIsAnalyzingStyle(false);
            setIsGenerating(false);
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
    
    return (
        <div className="animate-fade-in">
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><FaceSmileIcon className="h-8 w-8 text-brand-blue-light" /> Emotion Merch Assistant</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">Upload a photo, and our AI will detect the emotion and clothing style, then generate creative merchandise ideas inspired by both.</p>
            </div>

            {!imageFile ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                    <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden"/>
                    <FaceSmileIcon className="h-12 w-12 text-gray-500 mb-4" />
                    <h3 className="text-xl font-semibold text-white">Get Merch Ideas</h3>
                    <p className="text-gray-400 mt-2">Start by uploading or taking a photo of a person's face.</p>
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
                    {/* Left Column: Image & Analyses */}
                    <div className="space-y-6">
                        <div className="flex flex-col items-center gap-4">
                            <h4 className="text-lg font-semibold text-gray-300">Your Photo</h4>
                            {imageUrl && <img src={imageUrl} alt="Uploaded for emotion detection" className="rounded-xl shadow-lg w-full object-contain max-h-[400px]" />}
                        </div>
                        <div className="text-center">
                            <button onClick={() => imageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">Change Photo</button>
                        </div>
                        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                            <h4 className="text-lg font-semibold text-white mb-3">Emotion Analysis</h4>
                            {isDetecting ? (
                                <div className="flex items-center gap-2 text-gray-400"><LoadingSpinnerIcon className="h-5 w-5 animate-spin" /><span>Detecting emotion...</span></div>
                            ) : emotionResult ? (
                                <div className="space-y-2">
                                    <div className="flex items-baseline gap-3">
                                        <p className="text-3xl font-bold text-brand-blue-light">{emotionResult.emotion}</p>
                                        <span className="text-gray-400">({(emotionResult.confidence * 100).toFixed(0)}% confidence)</span>
                                    </div>
                                    <p className="text-gray-300 italic">"{emotionResult.reasoning}"</p>
                                </div>
                            ) : (
                                <p className="text-gray-500">Analysis will appear here.</p>
                            )}
                        </div>

                        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                            <h4 className="text-lg font-semibold text-white mb-3 flex items-center gap-2">
                                <FashionIcon className="h-5 w-5" />
                                Style Analysis
                            </h4>
                            {isAnalyzingStyle ? (
                                <div className="flex items-center gap-2 text-gray-400"><LoadingSpinnerIcon className="h-5 w-5 animate-spin" /><span>Analyzing style...</span></div>
                            ) : fashionResult && (fashionResult.clothing.length > 0 || fashionResult.accessories.length > 0) ? (
                                <div className="space-y-3">
                                    {fashionResult.clothing.length > 0 && (
                                        <div>
                                            <h5 className="font-semibold text-gray-400 text-sm">Clothing:</h5>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                                {fashionResult.clothing.map((item, i) => (
                                                    <span key={`c-${i}`} className="bg-gray-700 px-2 py-1 rounded text-sm text-gray-200" title={item.description}>{item.item}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                    {fashionResult.accessories.length > 0 && (
                                        <div>
                                            <h5 className="font-semibold text-gray-400 text-sm">Accessories:</h5>
                                            <div className="flex flex-wrap gap-2 mt-1">
                                                {fashionResult.accessories.map((item, i) => (
                                                    <span key={`a-${i}`} className="bg-gray-700 px-2 py-1 rounded text-sm text-gray-200" title={item.description}>{item.item}</span>
                                                ))}
                                            </div>
                                        </div>
                                    )}
                                </div>
                            ) : (
                                <p className="text-gray-500 text-sm">No specific clothing items detected.</p>
                            )}
                        </div>
                    </div>

                    {/* Right Column: Merch Ideas */}
                    <div className="space-y-6">
                        <h4 className="text-lg font-semibold text-white">Merchandise Ideas</h4>
                        {isGenerating ? (
                            <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                                <div className="text-center">
                                    <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" />
                                    <p className="mt-4 text-gray-400">Generating creative ideas...</p>
                                </div>
                            </div>
                        ) : merchIdeas ? (
                            <div className="space-y-4">
                                {merchIdeas.map((idea, index) => (
                                    <div key={index} className="bg-gray-800/50 p-4 rounded-lg border border-gray-700">
                                        <h5 className="font-bold text-brand-blue-light text-lg">{idea.product}: "{idea.slogan}"</h5>
                                        <p className="text-gray-300 mt-1 text-sm">{idea.designIdea}</p>
                                    </div>
                                ))}
                            </div>
                        ) : (
                             <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                                {emotionResult && !isDetecting ? (
                                     <p className="text-gray-500">Could not generate merch ideas.</p>
                                ) : (
                                    <p className="text-gray-500">Merch ideas will appear here after analysis.</p>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default EmotionMerchAssistant;