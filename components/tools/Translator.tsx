
import React, { useState } from 'react';
import { translateUrduToEnglish, copyToClipboard } from '../../services/geminiService';
import { LoadingSpinnerIcon, TranslateIcon, CopyIcon, CheckIcon } from '../icons';

interface TranslatorProps {
    setError: (error: string | null) => void;
}

const Translator: React.FC<TranslatorProps> = ({ setError }) => {
    const [isTranslating, setIsTranslating] = useState<boolean>(false);
    const [urduText, setUrduText] = useState<string>('');
    const [translatedText, setTranslatedText] = useState<string>('');
    const [isCopied, setIsCopied] = useState<boolean>(false);

    const handleTranslate = async () => {
        if (!urduText.trim()) {
            setError("Please enter text to translate.");
            return;
        }
        setError(null);
        setIsTranslating(true);
        setTranslatedText('');
        try {
            const translation = await translateUrduToEnglish(urduText);
            setTranslatedText(translation);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Translation failed: ${errorMessage}`);
        } finally {
            setIsTranslating(false);
        }
    };

    return (
        <div className="animate-fade-in max-w-4xl mx-auto">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3"><TranslateIcon className="h-8 w-8 text-brand-blue-light" /> Urdu to English Translator</h2>
                <p className="text-gray-400 mt-2">Enter Urdu or Roman Urdu text to get an instant English translation.</p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                <textarea value={urduText} onChange={(e) => setUrduText(e.target.value)} placeholder="Type or paste Urdu text here..." rows={8} className="w-full bg-gray-900 border border-gray-600 rounded-lg p-4 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light transition"></textarea>
                <div className="relative bg-gray-800/50 p-4 rounded-xl border border-gray-700 min-h-[228px]">
                    {isTranslating ? (
                        <div className="flex items-center justify-center h-full text-gray-400"><LoadingSpinnerIcon className="h-6 w-6 mr-2"/> Translating...</div>
                    ) : translatedText ? (
                        <>
                            <p className="text-gray-200 whitespace-pre-wrap">{translatedText}</p>
                            <button onClick={() => copyToClipboard(translatedText, setIsCopied)} className="absolute top-3 right-3 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white">
                                {isCopied ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                            </button>
                        </>
                    ) : (
                        <p className="text-gray-500">Translation will appear here.</p>
                    )}
                </div>
            </div>
            <div className="text-center mt-6">
                <button onClick={handleTranslate} disabled={isTranslating} className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 mx-auto">
                    {isTranslating ? <LoadingSpinnerIcon className="h-5 w-5" /> : <TranslateIcon className="h-5 w-5" />}
                    <span>Translate</span>
                </button>
            </div>
        </div>
    );
};

export default Translator;
