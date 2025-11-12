
import React, { useState, useEffect } from 'react';
import { summarizeVideoWithGemini, fileToMimeAndBase64, copyToClipboard } from '../../services/geminiService';
import { LoadingSpinnerIcon, SparklesIcon, VideoCameraIcon, UploadIcon, CopyIcon, CheckIcon } from '../icons';

interface VideoSummarizerProps {
    setError: (error: string | null) => void;
}

const VideoSummarizer: React.FC<VideoSummarizerProps> = ({ setError }) => {
    const [videoFile, setVideoFile] = useState<File | null>(null);
    const [videoUrl, setVideoUrl] = useState<string>('');
    const [isSummarizing, setIsSummarizing] = useState<boolean>(false);
    const [videoSummary, setVideoSummary] = useState<string>('');
    const [isSummaryCopied, setIsSummaryCopied] = useState<boolean>(false);

    useEffect(() => {
        if (!videoFile) {
          setVideoUrl('');
          return;
        }
    
        const objectUrl = URL.createObjectURL(videoFile);
        setVideoUrl(objectUrl);
    
        // Cleanup function to revoke the object URL when the component unmounts or the file changes
        return () => URL.revokeObjectURL(objectUrl);
      }, [videoFile]);

    const handleVideoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            setVideoFile(file);
            setVideoSummary('');
            setError(null);
        }
        if (event.target) {
            event.target.value = '';
        }
    };

    const handleSummarizeVideo = async () => {
        if (!videoFile) {
            setError("Please upload a video file first.");
            return;
        }
        setError(null);
        setIsSummarizing(true);
        setVideoSummary('');
        try {
            const { base64, mimeType } = await fileToMimeAndBase64(videoFile);
            // Fix: Format the summary result object into a single string to match the state type.
            const result = await summarizeVideoWithGemini(base64, mimeType);
            const formattedSummary = `${result.summary}\n\nKey Takeaways:\n${result.keyTakeaways.map(t => `• ${t}`).join('\n')}`;
            setVideoSummary(formattedSummary);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Video summarization failed: ${errorMessage}`);
        } finally {
            setIsSummarizing(false);
        }
    };

    return (
        <div className="animate-fade-in max-w-3xl mx-auto">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3"><VideoCameraIcon className="h-8 w-8 text-brand-blue-light" /> Video Summarizer</h2>
                <p className="text-gray-400 mt-2">Upload a short video, and our AI will provide a concise summary of its content.</p>
            </div>
            {!videoFile ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50">
                    <input type="file" id="video-upload" onChange={handleVideoUpload} accept="video/mp4,video/webm,video/quicktime" className="hidden"/>
                    <label htmlFor="video-upload" className="cursor-pointer flex flex-col items-center">
                        <VideoCameraIcon className="h-12 w-12 text-gray-500 mb-4" />
                        <span className="flex items-center justify-center gap-2 bg-brand-blue hover:bg-brand-blue-light text-white font-semibold py-3 px-6 rounded-lg transition-colors"><UploadIcon className="h-5 w-5" /><span>Upload Video</span></span>
                    </label>
                </div>
            ) : (
                <div>
                   <div className="flex justify-center mb-6">
                     {videoUrl && <video src={videoUrl} controls className="max-w-full rounded-lg shadow-lg max-h-80"></video>}
                   </div>
                   <div className="text-center">
                    <button onClick={handleSummarizeVideo} disabled={isSummarizing} className="flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50 mx-auto">
                        {isSummarizing ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                        <span>{isSummarizing ? 'Summarizing...' : 'Summarize Video'}</span>
                    </button>
                   </div>
                </div>
            )}
            {(isSummarizing || videoSummary) && (
                <div className="mt-8">
                    <h3 className="text-xl font-semibold text-white mb-4">Summary</h3>
                    <div className="relative bg-gray-800/50 p-6 rounded-xl border border-gray-700 min-h-[100px]">
                        {isSummarizing ? (
                            <div className="flex items-center justify-center h-full text-gray-400"><LoadingSpinnerIcon className="h-6 w-6 mr-2"/> Thinking...</div>
                        ) : (
                            <>
                                <p className="text-gray-300 whitespace-pre-wrap">{videoSummary}</p>
                                <button onClick={() => copyToClipboard(videoSummary, setIsSummaryCopied)} className="absolute top-3 right-3 p-2 bg-gray-700 hover:bg-gray-600 rounded-lg text-white">
                                    {isSummaryCopied ? <CheckIcon className="h-5 w-5 text-green-400" /> : <CopyIcon className="h-5 w-5" />}
                                </button>
                            </>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

export default VideoSummarizer;