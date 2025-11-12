import React, { useState, useEffect, useRef } from 'react';
import { answerVideoQuestion, summarizeVideoWithGemini, fileToMimeAndBase64, VideoSummaryResult } from '../../services/geminiService';
import { LoadingSpinnerIcon, PlayCircleIcon, AsianLadyGuideIcon, UploadIcon } from '../icons';
import { Content } from "@google/genai";

interface InformationalVideosProps {
    setError: (error: string | null) => void;
}

interface VideoInfo {
  id: string;
  title: string;
  embedUrl: string;
  summary: string;
  keyTakeaways: string[];
}

const presetVideoData: VideoInfo[] = [
    {
      id: 'uk-skilled-worker',
      title: "Understanding the UK Skilled Worker Visa",
      embedUrl: "https://www.youtube.com/embed/l51nJ_IIH8s",
      summary: "This guide provides a clear overview of the UK's Skilled Worker Visa, designed for foreign nationals who have a job offer in the UK from an approved employer. We cover the key eligibility criteria, the points-based system, and the application process from start to finish.",
      keyTakeaways: [
        "You must have a job offer from a Home Office licensed sponsor.",
        "The job must be at an appropriate skill level (RQF 3 or above).",
        "You need to meet the minimum salary threshold.",
        "Proof of English language proficiency is required.",
      ],
    },
    {
        id: 'us-green-card',
        title: "Navigating the US Green Card Process",
        embedUrl: "https://www.youtube.com/embed/NAGpGq403s8",
        summary: "This video simplifies the complex process of obtaining a U.S. Green Card (Permanent Resident Card). It explains the main pathways, including family sponsorship, employment-based applications, and the diversity lottery, giving you a foundational understanding of each route.",
        keyTakeaways: [
          "Identify your eligibility category (e.g., family, employment).",
          "Most pathways require a petition to be filed on your behalf (I-130 or I-140).",
          "Check visa availability through the Visa Bulletin.",
          "The final step is either Adjustment of Status (if in the US) or Consular Processing (if abroad).",
        ],
      },
      {
        id: 'ca-express-entry',
        title: "Canadian Express Entry Explained",
        embedUrl: "https://www.youtube.com/embed/xI4-cI2-lqE",
        summary: "Learn about Canada's Express Entry system, the primary method for managing skilled worker immigration applications. This guide breaks down the Comprehensive Ranking System (CRS), how to create a profile, and what happens when you receive an Invitation to Apply (ITA).",
        keyTakeaways: [
          "Express Entry manages three main programs: FSWP, FSTP, and CEC.",
          "Candidates are scored based on factors like age, education, work experience, and language skills.",
          "Creating a profile in the Express Entry pool is the first step.",
          "High-scoring candidates are invited to apply for permanent residence in regular draws.",
        ],
      }
];

const InformationalVideos: React.FC<InformationalVideosProps> = ({ setError }) => {
    const [selectedVideo, setSelectedVideo] = useState<VideoInfo | null>(null);
    const [userUploadedVideo, setUserUploadedVideo] = useState<VideoInfo | null>(null);
    const [isSummarizing, setIsSummarizing] = useState(false);
    const [question, setQuestion] = useState('');
    const [chatHistory, setChatHistory] = useState<Content[]>([]);
    const [isLoadingAnswer, setIsLoadingAnswer] = useState(false);
    
    const chatEndRef = useRef<HTMLDivElement>(null);
    const videoInputRef = useRef<HTMLInputElement>(null);

    useEffect(() => {
        chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [chatHistory]);

    const handleSelectVideo = (video: VideoInfo) => {
        setError(null);
        setSelectedVideo(video);
        setChatHistory([]);
        setQuestion('');
    };
    
    const handleVideoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (!file) return;

        setError(null);
        setSelectedVideo(null);
        setUserUploadedVideo(null);
        setChatHistory([]);
        setIsSummarizing(true);

        try {
            const { base64, mimeType } = await fileToMimeAndBase64(file);
            const { summary, keyTakeaways } = await summarizeVideoWithGemini(base64, mimeType);
            
            const userVideoInfo: VideoInfo = {
                id: 'user-uploaded-video',
                title: file.name,
                embedUrl: URL.createObjectURL(file),
                summary,
                keyTakeaways
            };

            setUserUploadedVideo(userVideoInfo);
            setSelectedVideo(userVideoInfo);

        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to process video: ${errorMessage}`);
        } finally {
            setIsSummarizing(false);
        }

        if (event.target) {
            event.target.value = '';
        }
    };

    const handleAskQuestion = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!question.trim() || !selectedVideo) return;

        const userMessage: Content = { role: 'user', parts: [{ text: question }] };
        setChatHistory(prev => [...prev, userMessage]);
        setQuestion('');
        setIsLoadingAnswer(true);

        try {
            const context = selectedVideo.id === 'user-uploaded-video' ? selectedVideo.summary : selectedVideo.title;
            const contextType = selectedVideo.id === 'user-uploaded-video' ? 'summary' : 'title';

            const answer = await answerVideoQuestion(question, context, contextType, chatHistory);
            const modelMessage: Content = { role: 'model', parts: [{ text: answer }] };
            setChatHistory(prev => [...prev, modelMessage]);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to get an answer: ${errorMessage}`);
            // Remove the user's message if the API call fails
            setChatHistory(prev => prev.slice(0, -1));
        } finally {
            setIsLoadingAnswer(false);
        }
    };
    
    const allVideos = userUploadedVideo ? [userUploadedVideo, ...presetVideoData] : presetVideoData;

    return (
        <div className="animate-fade-in">
            <input type="file" ref={videoInputRef} onChange={handleVideoUpload} accept="video/mp4,video/webm,video/quicktime" className="hidden"/>
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3">
                    <PlayCircleIcon className="h-8 w-8 text-brand-blue-light" />
                    Informational Video Guides
                </h2>
                <p className="text-gray-300 mt-2 max-w-3xl mx-auto">Watch step-by-step guides or upload your own video, then ask our AI assistant, Mei, any questions you have about the content.</p>
            </div>

            <div className="flex flex-col md:flex-row gap-8">
                {/* Video List */}
                <aside className="w-full md:w-1/3 lg:w-1/4">
                    <button 
                        onClick={() => videoInputRef.current?.click()}
                        className="w-full flex items-center justify-center gap-2 bg-gray-700 hover:bg-gray-600 text-white font-semibold py-3 px-4 rounded-lg transition-colors mb-4"
                    >
                        <UploadIcon className="h-5 w-5" />
                        <span>Upload Your Own Video</span>
                    </button>
                    <h3 className="text-lg font-semibold text-white mb-4">Available Guides</h3>
                    <ul className="space-y-2">
                        {allVideos.map(video => (
                            <li key={video.id}>
                                <button 
                                    onClick={() => handleSelectVideo(video)}
                                    className={`w-full text-left p-3 rounded-lg transition-colors text-sm ${selectedVideo?.id === video.id ? 'bg-brand-blue text-white font-semibold' : 'bg-gray-800 hover:bg-gray-700 text-gray-300'}`}
                                >
                                    {video.title}
                                </button>
                            </li>
                        ))}
                    </ul>
                </aside>

                {/* Main Content */}
                <main className="w-full md:w-2/3 lg:w-3/4">
                    {isSummarizing ? (
                        <div className="w-full h-full flex flex-col items-center justify-center bg-gray-800/50 rounded-2xl p-8 min-h-[400px]">
                            <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" />
                            <p className="mt-4 text-gray-300">Analyzing your video, please wait...</p>
                        </div>
                    ) : selectedVideo ? (
                        <div className="space-y-6">
                            <div className="aspect-video w-full">
                                {selectedVideo.id === 'user-uploaded-video' ? (
                                    <video
                                        className="w-full h-full rounded-xl border border-gray-700 bg-black"
                                        src={selectedVideo.embedUrl}
                                        controls
                                    />
                                ) : (
                                    <iframe
                                        className="w-full h-full rounded-xl border border-gray-700"
                                        src={selectedVideo.embedUrl}
                                        title={selectedVideo.title}
                                        frameBorder="0"
                                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                        allowFullScreen
                                    ></iframe>
                                )}
                            </div>

                            <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                <h3 className="text-xl font-bold text-white mb-3">{selectedVideo.title}</h3>
                                <p className="text-gray-300 mb-4">{selectedVideo.summary}</p>
                                <h4 className="font-semibold text-brand-blue-light mb-2">Key Takeaways:</h4>
                                <ul className="list-disc list-inside space-y-1 text-gray-300">
                                    {selectedVideo.keyTakeaways.map((point, index) => (
                                        <li key={index}>{point}</li>
                                    ))}
                                </ul>
                            </div>

                            <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                                <h3 className="text-xl font-bold text-white mb-4">Ask Mei About This Video</h3>
                                <div className="space-y-4 max-h-80 overflow-y-auto pr-2 mb-4">
                                    {chatHistory.map((entry, index) => (
                                        <div key={index} className={`flex items-start gap-3 ${entry.role === 'user' ? 'justify-end' : ''}`}>
                                            {entry.role === 'model' && (
                                                <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gov-blue text-white flex items-center justify-center">
                                                    <AsianLadyGuideIcon className="h-5 w-5" />
                                                </div>
                                            )}
                                            <div className={`max-w-md p-3 rounded-lg ${entry.role === 'user' ? 'bg-brand-blue text-white' : 'bg-gray-700 text-gray-200'}`}>
                                                <p className="text-sm whitespace-pre-wrap">{entry.parts[0].text}</p>
                                            </div>
                                        </div>
                                    ))}
                                    {isLoadingAnswer && (
                                        <div className="flex items-start gap-3">
                                            <div className="flex-shrink-0 h-8 w-8 rounded-full bg-gov-blue text-white flex items-center justify-center">
                                                <AsianLadyGuideIcon className="h-5 w-5" />
                                            </div>
                                            <div className="max-w-md p-3 rounded-lg bg-gray-700 text-gray-200 flex items-center gap-2">
                                                <LoadingSpinnerIcon className="h-4 w-4" />
                                                <span className="text-sm italic">Mei is typing...</span>
                                            </div>
                                        </div>
                                    )}
                                    <div ref={chatEndRef} />
                                </div>
                                <form onSubmit={handleAskQuestion} className="flex gap-4">
                                    <input
                                        type="text"
                                        value={question}
                                        onChange={(e) => setQuestion(e.target.value)}
                                        placeholder="Type your question here..."
                                        className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light"
                                        disabled={isLoadingAnswer}
                                    />
                                    <button type="submit" disabled={isLoadingAnswer || !question.trim()} className="flex-shrink-0 bg-brand-blue hover:bg-brand-blue-light text-white font-semibold py-3 px-6 rounded-lg disabled:opacity-50 transition-colors">
                                        Ask
                                    </button>
                                </form>
                            </div>
                        </div>
                    ) : (
                        <div className="flex items-center justify-center h-full text-gray-500 min-h-[400px] bg-gray-800/50 rounded-2xl">
                            <p>Please select or upload a video guide to begin.</p>
                        </div>
                    )}
                </main>
            </div>
        </div>
    );
};

export default InformationalVideos;