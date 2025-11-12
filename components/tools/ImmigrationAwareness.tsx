

import React, { useState } from 'react';
import { getImmigrationInfo } from '../../services/geminiService';
import { LoadingSpinnerIcon, SparklesIcon, LifebuoyIcon, InformationCircleIcon, AsianLadyGuideIcon } from '../icons';

interface ImmigrationAwarenessProps {
    setError: (error: string | null) => void;
}

const ImmigrationAwareness: React.FC<ImmigrationAwarenessProps> = ({ setError }) => {
    const [question, setQuestion] = useState<string>('');
    const [answer, setAnswer] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [country, setCountry] = useState<string>('United Kingdom');

    const countries = [
        'United Kingdom', 'United States', 'Canada', 'Australia', 'Germany', 'France', 'New Zealand', 'Ireland'
    ];

    const exampleQuestions = [
        "Simplify the skilled worker visa requirements.",
        "Explain family sponsorship rules in plain English.",
        "What are the steps for a citizenship application?",
        "Summarize the process for claiming asylum.",
    ];

    const handleGetInfo = async (questionToAsk: string) => {
        if (!questionToAsk.trim()) {
            setError("Please enter a question.");
            return;
        }
        setError(null);
        setIsLoading(true);
        setAnswer('');
        setQuestion(questionToAsk);
        try {
            const result = await getImmigrationInfo(questionToAsk, country);
            setAnswer(result);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to get information: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleGetInfo(question);
    };

    const handleExampleClick = (exampleQuestion: string) => {
        handleGetInfo(exampleQuestion);
    };

    return (
        <div className="animate-fade-in max-w-4xl mx-auto">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3">
                    <LifebuoyIcon className="h-8 w-8 text-brand-blue-light" />
                    Immigration Awareness
                </h2>
                <p className="text-gray-300 mt-2">Ask your AI guide, Mei, general questions about immigration processes for a selected country.</p>
            </div>

            <div className="flex items-start gap-4 bg-gov-yellow-light text-black border-l-4 border-gov-yellow rounded p-4 mb-8">
                <InformationCircleIcon className="h-6 w-6 text-black flex-shrink-0 mt-0.5" />
                <div>
                    <h3 className="font-bold">Disclaimer: Not Legal Advice</h3>
                    <p className="text-sm">This tool provides AI-generated information for general awareness and educational purposes only. It is not a substitute for advice from a qualified immigration lawyer. Always consult a legal professional for your specific situation.</p>
                </div>
            </div>

            <div className="bg-gray-50 p-6 rounded-lg text-gray-800 border border-gov-border mb-8">
                <form onSubmit={handleSubmit} className="space-y-6">
                    <div>
                        <label htmlFor="country-select" className="block text-base font-bold text-gray-800 mb-2">
                            Select a Country
                        </label>
                        <select
                            id="country-select"
                            value={country}
                            onChange={(e) => setCountry(e.target.value)}
                            className="w-full bg-white border border-gov-border text-gray-900 rounded-md p-3 focus:ring-2 focus:ring-gov-blue focus:border-gov-blue transition"
                        >
                            {countries.map(c => <option key={c} value={c}>{c}</option>)}
                        </select>
                    </div>
                    <div>
                        <label htmlFor="immigration-question" className="block text-base font-bold text-gray-800">
                            Ask Mei a question about {country}
                        </label>
                        <textarea 
                            id="immigration-question"
                            value={question} 
                            onChange={(e) => setQuestion(e.target.value)} 
                            placeholder="e.g., 'What is the process for applying for a work visa?'" 
                            rows={4}
                            className="w-full bg-white border border-gov-border text-gray-900 placeholder-gray-500 rounded-md p-3 focus:ring-2 focus:ring-gov-blue focus:border-gov-blue transition mt-2"
                        />
                    </div>
                    <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4 pt-2">
                        <div className="flex-grow">
                             <h4 className="text-sm font-medium text-gray-700 mb-2">Or try an example:</h4>
                             <div className="flex flex-wrap gap-2">
                                {exampleQuestions.map((q, i) => (
                                    <button 
                                        key={i} 
                                        type="button"
                                        onClick={() => handleExampleClick(q)}
                                        disabled={isLoading}
                                        className="px-3 py-1.5 border border-gov-blue text-gov-blue text-sm rounded-md hover:bg-gov-blue hover:text-white transition-colors disabled:opacity-50"
                                    >
                                        {q}
                                    </button>
                                ))}
                             </div>
                        </div>
                        <button 
                            type="submit"
                            disabled={isLoading} 
                            className="w-full sm:w-auto flex-shrink-0 flex items-center justify-center gap-2 bg-gov-blue hover:bg-gov-blue-dark text-white font-bold py-3 px-8 rounded-lg disabled:opacity-50 transition-colors"
                        >
                            {isLoading ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                            <span>{isLoading ? 'Thinking...' : 'Ask Mei'}</span>
                        </button>
                    </div>
                </form>
            </div>

            <div className="mt-8">
                <h3 className="text-xl font-semibold text-white mb-4">A response from your guide, Mei:</h3>
                <div className="relative bg-gray-50 p-6 rounded-lg text-gray-800 border border-gov-border min-h-[200px] flex items-start gap-4">
                    <div className="flex-shrink-0 h-10 w-10 rounded-full bg-gov-blue text-white flex items-center justify-center">
                        <AsianLadyGuideIcon className="h-6 w-6" />
                    </div>
                    <div className="flex-grow">
                        {isLoading ? (
                            <div className="flex items-center gap-2 text-gray-700">
                                <LoadingSpinnerIcon className="h-5 w-5"/> 
                                <span>Mei is typing...</span>
                            </div>
                        ) : answer ? (
                            <p className="text-gray-800 whitespace-pre-wrap leading-relaxed w-full">{answer}</p>
                        ) : (
                             <p className="text-gray-500">Mei's answer will appear here.</p>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ImmigrationAwareness;