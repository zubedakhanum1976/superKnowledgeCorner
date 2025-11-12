
import React, { useState } from 'react';
import { generateSeoContentWithGemini, analyzeUrlSeoWithGemini, SeoAnalysisResult } from '../../services/geminiService';
import { LoadingSpinnerIcon, MagnifyingGlassIcon } from '../icons';

interface SeoAssistantProps {
    setError: (error: string | null) => void;
}

interface SeoResults {
    titles: string[];
    metas: string[];
}

const SeoAssistant: React.FC<SeoAssistantProps> = ({ setError }) => {
    const [seoSubTool, setSeoSubTool] = useState<'generate' | 'analyze'>('generate');
    const [isLoadingSeo, setIsLoadingSeo] = useState<boolean>(false);
    const [seoTopic, setSeoTopic] = useState('');
    const [generateTitle, setGenerateTitle] = useState(true);
    const [generateMeta, setGenerateMeta] = useState(true);
    const [seoResults, setSeoResults] = useState<SeoResults | null>(null);
    const [analysisUrl, setAnalysisUrl] = useState<string>('');
    const [isAnalyzingUrl, setIsAnalyzingUrl] = useState<boolean>(false);
    const [urlAnalysisResult, setUrlAnalysisResult] = useState<SeoAnalysisResult | null>(null);

    const handleGenerateSeoContent = async () => {
        if (!seoTopic.trim()) {
            setError("Please enter a topic for SEO content generation.");
            return;
        }
        if (!generateTitle && !generateMeta) {
            setError("Please select at least one content type (Titles or Meta Descriptions) to generate.");
            return;
        }
        setError(null);
        setIsLoadingSeo(true);
        setSeoResults(null);
        try {
            const results = await generateSeoContentWithGemini(seoTopic, generateTitle, generateMeta);
            setSeoResults(results);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`SEO content generation failed: ${errorMessage}`);
        } finally {
            setIsLoadingSeo(false);
        }
    };

    const handleAnalyzeUrl = async () => {
        if (!analysisUrl.trim()) {
            setError("Please enter a URL to analyze.");
            return;
        }
        try {
            new URL(analysisUrl);
        } catch (_) {
            setError("Please enter a valid URL (e.g., https://example.com).");
            return;
        }
        setError(null);
        setIsAnalyzingUrl(true);
        setUrlAnalysisResult(null);
        try {
            const result = await analyzeUrlSeoWithGemini(analysisUrl);
            setUrlAnalysisResult(result);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`URL analysis failed: ${errorMessage}`);
        } finally {
            setIsAnalyzingUrl(false);
        }
    };

    return (
        <div className="animate-fade-in max-w-4xl mx-auto">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3"><MagnifyingGlassIcon className="h-8 w-8 text-brand-blue-light" /> SEO Assistant</h2>
                <p className="text-gray-400 mt-2">Generate SEO-friendly titles and meta descriptions, or analyze the on-page SEO of any URL.</p>
            </div>
            <div className="flex justify-center mb-6 p-1 bg-gray-800 rounded-lg">
                <button onClick={() => setSeoSubTool('generate')} className={`w-1/2 py-2.5 rounded-md font-semibold transition-colors ${seoSubTool === 'generate' ? 'bg-brand-blue text-white' : 'text-gray-300 hover:bg-gray-700'}`}>Content Generator</button>
                <button onClick={() => setSeoSubTool('analyze')} className={`w-1/2 py-2.5 rounded-md font-semibold transition-colors ${seoSubTool === 'analyze' ? 'bg-brand-blue text-white' : 'text-gray-300 hover:bg-gray-700'}`}>URL Analyzer</button>
            </div>
            {seoSubTool === 'generate' ? (
                <div>
                    <div className="space-y-4 mb-4">
                        <input type="text" value={seoTopic} onChange={(e) => setSeoTopic(e.target.value)} placeholder="Enter a topic or keyword" className="w-full bg-gray-900 border border-gray-600 rounded-lg p-3 text-white"/>
                        <div className="flex items-center gap-4">
                            <label className="flex items-center gap-2 text-white"><input type="checkbox" checked={generateTitle} onChange={(e) => setGenerateTitle(e.target.checked)} className="h-5 w-5 rounded bg-gray-700 border-gray-500 text-brand-blue-light focus:ring-brand-blue-light" /> Generate Titles</label>
                            <label className="flex items-center gap-2 text-white"><input type="checkbox" checked={generateMeta} onChange={(e) => setGenerateMeta(e.target.checked)} className="h-5 w-5 rounded bg-gray-700 border-gray-500 text-brand-blue-light focus:ring-brand-blue-light" /> Generate Meta Descriptions</label>
                        </div>
                    </div>
                    <button onClick={handleGenerateSeoContent} disabled={isLoadingSeo} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50">{isLoadingSeo ? <LoadingSpinnerIcon className="h-5 w-5" /> : 'Generate Content'}</button>
                    {seoResults && (
                        <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-6">
                            {seoResults.titles.length > 0 && <div><h3 className="text-xl font-semibold mb-3 text-white">Titles</h3><ul className="space-y-2">{seoResults.titles.map((t, i) => <li key={i} className="bg-gray-800 p-3 rounded-lg text-gray-300">{t}</li>)}</ul></div>}
                            {seoResults.metas.length > 0 && <div><h3 className="text-xl font-semibold mb-3 text-white">Meta Descriptions</h3><ul className="space-y-2">{seoResults.metas.map((m, i) => <li key={i} className="bg-gray-800 p-3 rounded-lg text-gray-300">{m}</li>)}</ul></div>}
                        </div>
                    )}
                </div>
            ) : (
                <div>
                   <div className="flex gap-4 mb-4">
                       <input type="url" value={analysisUrl} onChange={(e) => setAnalysisUrl(e.target.value)} placeholder="https://example.com" className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white"/>
                       <button onClick={handleAnalyzeUrl} disabled={isAnalyzingUrl} className="flex-shrink-0 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 text-white font-bold py-3 px-6 rounded-lg disabled:opacity-50">{isAnalyzingUrl ? <LoadingSpinnerIcon className="h-5 w-5" /> : 'Analyze URL'}</button>
                   </div>
                   {urlAnalysisResult && (
                       <div className="mt-8 space-y-4 bg-gray-800/50 p-6 rounded-lg border border-gray-700">
                           <div><strong className="text-brand-blue-light">Title:</strong><p className="text-gray-300">{urlAnalysisResult.title}</p></div>
                           <div><strong className="text-brand-blue-light">Meta Description:</strong><p className="text-gray-300">{urlAnalysisResult.metaDescription}</p></div>
                           <div><strong className="text-brand-blue-light">H1 Heading:</strong><p className="text-gray-300">{urlAnalysisResult.h1}</p></div>
                           <div><strong className="text-brand-blue-light">H2 Headings:</strong><ul className="list-disc list-inside text-gray-300">{urlAnalysisResult.h2s.map((h, i) => <li key={i}>{h}</li>)}</ul></div>
                           <div><strong className="text-brand-blue-light">Keywords:</strong><div className="flex flex-wrap gap-2 mt-1">{urlAnalysisResult.keywords.map((k, i) => <span key={i} className="bg-gray-700 px-2 py-1 rounded text-sm text-gray-200">{k}</span>)}</div></div>
                       </div>
                   )}
                </div>
            )}
        </div>
    );
};

export default SeoAssistant;
