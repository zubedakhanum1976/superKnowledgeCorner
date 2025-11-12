import React, { useState, useEffect } from 'react';
import { exploreWithMaps, MapExplorationResult } from '../../services/geminiService';
import { LoadingSpinnerIcon, MapPinIcon, LinkIcon } from '../icons';

interface MapExplorerProps {
    setError: (error: string | null) => void;
}

const MapExplorer: React.FC<MapExplorerProps> = ({ setError }) => {
    const [query, setQuery] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [location, setLocation] = useState<{ lat: number; lon: number } | null>(null);
    const [locationError, setLocationError] = useState<string | null>(null);
    const [result, setResult] = useState<MapExplorationResult | null>(null);

    useEffect(() => {
        // Request location when the component mounts
        navigator.geolocation.getCurrentPosition(
            (position) => {
                setLocation({
                    lat: position.coords.latitude,
                    lon: position.coords.longitude
                });
                setLocationError(null);
                setError(null);
            },
            (error) => {
                console.error("Geolocation error:", error);
                const errorMessage = "Could not get your location. Please enable location services in your browser and refresh the page.";
                setLocationError(errorMessage);
                setError(errorMessage);
            }
        );
    }, [setError]);

    const handleSearch = async () => {
        if (!query.trim()) {
            setError("Please enter a search query.");
            return;
        }
        if (!location) {
            setError(locationError || "Location is not available yet. Please wait or enable location services.");
            return;
        }
        setError(null);
        setIsLoading(true);
        setResult(null);
        try {
            const response = await exploreWithMaps(query, location.lat, location.lon);
            setResult(response);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Search failed: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="animate-fade-in max-w-4xl mx-auto">
            <div className="mb-8 text-center">
                <h2 className="text-3xl font-bold text-white flex items-center justify-center gap-3">
                    <MapPinIcon className="h-8 w-8 text-brand-blue-light" /> Map Explorer
                </h2>
                <p className="text-gray-400 mt-2">Ask location-based questions to get answers grounded in Google Maps data.</p>
            </div>
            
            {locationError && !location && (
                 <div className="bg-yellow-900/50 text-yellow-300 border border-yellow-700 rounded-lg p-4 mb-6" role="alert">
                    <p className="font-bold">Location Error</p>
                    <p>{locationError}</p>
                 </div>
            )}

            <div className="flex flex-col sm:flex-row gap-4 mb-8">
                <input 
                    type="text" 
                    value={query} 
                    onChange={(e) => setQuery(e.target.value)} 
                    placeholder="e.g., 'What are some good parks nearby?'" 
                    className="flex-grow bg-gray-900 border border-gray-600 rounded-lg p-3 text-white placeholder-gray-500 focus:ring-2 focus:ring-brand-blue-light"
                    disabled={!location || isLoading}
                />
                <button 
                    onClick={handleSearch} 
                    disabled={isLoading || !location} 
                    className="flex-shrink-0 flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50"
                >
                    {isLoading ? <LoadingSpinnerIcon className="h-5 w-5" /> : <MapPinIcon className="h-5 w-5" />}
                    <span>{isLoading ? 'Searching...' : 'Search'}</span>
                </button>
            </div>

            {isLoading && (
                <div className="text-center p-8">
                    <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin mx-auto" />
                    <p className="mt-4 text-gray-400">Exploring the map for you...</p>
                </div>
            )}

            {result && (
                <div className="space-y-6">
                    <div>
                        <h3 className="text-xl font-semibold text-white mb-4">Response</h3>
                        <div className="bg-gray-800/50 p-6 rounded-xl border border-gray-700">
                             <p className="text-lg text-gray-200 whitespace-pre-wrap leading-relaxed">{result.text}</p>
                        </div>
                    </div>

                    {result.groundingChunks && result.groundingChunks.filter(chunk => chunk.maps?.uri).length > 0 && (
                        <div>
                            <h3 className="text-xl font-semibold text-white mb-4">Places Mentioned</h3>
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {result.groundingChunks.map((chunk, index) => (
                                    chunk.maps?.uri && (
                                        <a 
                                            key={`map-link-${index}`} 
                                            href={chunk.maps.uri}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="bg-gray-800 p-4 rounded-lg flex items-center gap-3 hover:bg-gray-700 transition-colors border border-gray-700"
                                        >
                                            <MapPinIcon className="h-6 w-6 text-brand-blue-light flex-shrink-0" />
                                            <span className="text-gray-300 font-medium truncate">{chunk.maps.title}</span>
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
                    <p>Your map-based results will appear here.</p>
                </div>
            )}
        </div>
    );
};

export default MapExplorer;