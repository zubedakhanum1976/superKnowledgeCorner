import React, { useState } from 'react';
import { searchForJobs, JobSearchResult, copyToClipboard } from '../../services/geminiService';
import { LoadingSpinnerIcon, SparklesIcon, BriefcaseIcon, LinkIcon, CopyIcon, CheckIcon } from '../icons';

interface JobSearchAssistantProps {
    setError: (error: string | null) => void;
}

const JobSearchAssistant: React.FC<JobSearchAssistantProps> = ({ setError }) => {
    const [query, setQuery] = useState<string>('');
    const [selectedCity, setSelectedCity] = useState<string>('London');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [result, setResult] = useState<JobSearchResult | null>(null);
    const [isCopied, setIsCopied] = useState<boolean>(false);

    const exampleQueries = [
        'Software Developer',
        'Marketing Manager',
        'Data Analyst',
    ];

    const cities = [
        'London', 'New York', 'San Francisco', 'Remote', 'Toronto', 'Berlin', 'Singapore', 'Sydney'
    ];

    const handleSearch = async (searchQuery: string) => {
        if (!searchQuery.trim()) {
            setError("Please enter a job role to search.");
            return;
        }
        setError(null);
        setIsLoading(true);
        setResult(null);
        setQuery(searchQuery);

        const fullQuery = `${searchQuery} in ${selectedCity}`;
        
        try {
            const response = await searchForJobs(fullQuery);
            setResult(response);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Search failed: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        handleSearch(query);
    };
    
    const handleExampleClick = (exampleQuery: string) => {
        setQuery(exampleQuery);
        handleSearch(exampleQuery);
    };

    const handleCopyToClipboard = () => {
        if (!result) return;
        
        const fullQuery = `${query} in ${selectedCity}`;
        let textToCopy = `Job Search Results for: "${fullQuery}"\n\n`;
        textToCopy += `Summary:\n${result.summary}\n\n`;
        
        const jobLinks = result.groundingChunks.filter(chunk => chunk.web?.uri);
        if (jobLinks.length > 0) {
            textToCopy += "Job Postings & Sources:\n";
            jobLinks.forEach(chunk => {
                textToCopy += `- ${chunk.web?.title}: ${chunk.web?.uri}\n`;
            });
        }
        
        copyToClipboard(textToCopy, setIsCopied);
    };

    return (
        <div className="animate-fade-in max-w-4xl mx-auto">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3">
                    <BriefcaseIcon className="h-8 w-8 text-brand-blue-light" />
                    Job Search Assistant
                </h2>
                <p className="text-gray-400 mt-2">Find up-to-date job listings from across the web. Get a summary of the market and links to relevant roles.</p>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4 mb-8">
                 <div className="flex flex-col sm:flex-row gap-4">
                    <input 
                        type="text" 
                        value={query} 
                        onChange={(e) => setQuery(e.target.value)} 
                        placeholder="e.g., 'Senior Product Manager'" 
                        className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light"
                        disabled={isLoading}
                    />
                    <select
                        value={selectedCity}
                        onChange={(e) => setSelectedCity(e.target.value)}
                        disabled={isLoading}
                        className="bg-gray-900 border border-gray-600 rounded-lg p-3 text-white focus:ring-2 focus:ring-brand-blue-light"
                    >
                        {cities.map(city => <option key={city} value={city}>{city}</option>)}
                    </select>
                    <button 
                        type="submit"
                        disabled={isLoading} 
                        className="flex-shrink-0 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                    >
                        {isLoading ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                        <span>{isLoading ? 'Searching...' : 'Search Jobs'}</span>
                    </button>
                </div>
                <div>
                    <h4 className="text-sm font-medium text-gray-400 mb-2">Or try an example role:</h4>
                    <div className="flex flex-wrap gap-2">
                        {exampleQueries.map((q, i) => (
                            <button 
                                key={i} 
                                type="button"
                                onClick={() => handleExampleClick(q)}
                                disabled={isLoading}
                                className="px-3 py-1.5 bg-gray-800 border border-gray-700 text-gray-300 text-sm rounded-md hover:bg-gray-700 transition-colors disabled:opacity-50"
                            >
                                {q}
                            </button>
                        ))}
                    </div>
                </div>
            </form>

            {isLoading && (
                <div className="text-center p-8">
                    <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin mx-auto" />
                    <p className="mt-4 text-gray-400">Searching for the latest job opportunities...</p>
                </div>
            )}

            {result && (
                <div className="space-y-6">
                    <div className="relative bg-gray-800/50 p-6 rounded-xl border border-gray-700">
                        <h3 className="text-xl font-semibold text-white mb-4">Summary for {query} in {selectedCity}</h3>
                        <p className="text-lg text-gray-200 whitespace-pre-wrap leading-relaxed">{result.summary}</p>
                        <button onClick={handleCopyToClipboard} className="absolute top-4 right-4 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white" title="Copy results to clipboard">
                            {isCopied ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                        </button>
                    </div>

                    {result.groundingChunks && result.groundingChunks.filter(chunk => chunk.web?.uri).length > 0 && (
                        <div>
                            <h3 className="text-xl font-semibold text-white mb-4">Job Postings & Sources</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {result.groundingChunks.map((chunk, index) => (
                                    chunk.web?.uri && (
                                        <a 
                                            key={`job-link-${index}`} 
                                            href={chunk.web.uri}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="bg-gray-800 p-4 rounded-lg flex items-center gap-3 hover:bg-gray-700 transition-colors border border-gray-700"
                                        >
                                            <BriefcaseIcon className="h-6 w-6 text-brand-blue-light flex-shrink-0" />
                                            <span className="text-gray-300 font-medium truncate">{chunk.web.title}</span>
                                            <LinkIcon className="h-4 w-4 text-gray-500 ml-auto" />
                                        </a>
                                    )
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {!isLoading && !result && (
                <div className="text-center text-gray-500 py-10">
                    <p>Your job search results will appear here.</p>
                </div>
            )}
        </div>
    );
};

export default JobSearchAssistant;