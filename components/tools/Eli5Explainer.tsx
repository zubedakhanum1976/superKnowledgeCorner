
import React, { useState } from 'react';
import { explainTopicLikeImFive, copyToClipboard } from '../../services/geminiService';
import { LoadingSpinnerIcon, LightBulbIcon, ChildIcon, CopyIcon, CheckIcon } from '../icons';

interface Eli5ExplainerProps {
    setError: (error: string | null) => void;
}

const Eli5Explainer: React.FC<Eli5ExplainerProps> = ({ setError }) => {
    const [eli5Topic, setEli5Topic] = useState<string>('');
    const [eli5Explanation, setEli5Explanation] = useState<string>('');
    const [isExplaining, setIsExplaining] = useState<boolean>(false);
    const [isEli5Copied, setIsEli5Copied] = useState<boolean>(false);

    const handleExplainTopic = async () => {
        if (!eli5Topic.trim()) {
            setError("Please enter a topic to explain.");
            return;
        }
        setError(null);
        setIsExplaining(true);
        setEli5Explanation('');
        try {
            const explanation = await explainTopicLikeImFive(eli5Topic);
            setEli5Explanation(explanation);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Explanation failed: ${errorMessage}`);
        } finally {
            setIsExplaining(false);
        }
    };

    return (
        <div className="animate-fade-in max-w-3xl mx-auto text-center">
             <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3"><ChildIcon className="h-8 w-8 text-brand-blue-light" /> ELI5 Explainer</h2>
                <p className="text-gray-400 mt-2">Enter any complex topic, and we'll explain it to you like you're five years old.</p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <input type="text" value={eli5Topic} onChange={(e) => setEli5Topic(e.target.value)} placeholder="e.g., 'Quantum Computing' or 'Black Holes'" className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light"/>
                <button onClick={handleExplainTopic} disabled={isExplaining} className="flex-shrink-0 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50">
                    {isExplaining ? <LoadingSpinnerIcon className="h-5 w-5" /> : <LightBulbIcon className="h-5 w-5" />}
                    <span>Explain</span>
                </button>
            </div>
            {(isExplaining || eli5Explanation) && (
                <div className="mt-8 text-left">
                    <h3 className="text-xl font-semibold text-white mb-4">Here's the simple version...</h3>
                    <div className="relative bg-indigo-900/30 p-6 rounded-xl border border-indigo-700 min-h-[100px]">
                        {isExplaining ? (
                            <div className="flex items-center justify-center h-full text-gray-400"><LoadingSpinnerIcon className="h-6 w-6 mr-2"/> Thinking...</div>
                        ) : (
                            <>
                                <p className="text-lg text-gray-200 whitespace-pre-wrap leading-relaxed">{eli5Explanation}</p>
                                <button onClick={() => copyToClipboard(eli5Explanation, setIsEli5Copied)} className="absolute top-3 right-3 p-2 bg-indigo-700 hover:bg-indigo-600 rounded-lg text-white">
                                    {isEli5Copied ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default Eli5Explainer;
