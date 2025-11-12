import React, { useState, useRef, useEffect, useCallback } from 'react';
import {
    fileToMimeAndBase64,
    generatePropertyListing,
    PropertyListingResult,
    PropertyListingDetails,
    PropertyPlatformListing,
    copyToClipboard
} from '../../services/geminiService';
import {
    UploadIcon, SparklesIcon, LoadingSpinnerIcon, CameraIcon, HomeModernIcon,
    CopyIcon, CheckIcon, MapPinIcon, FacebookIcon, ZooplaIcon, RightmoveIcon
} from '../icons';

interface PropertyDashboardProps {
    setError: (error: string | null) => void;
    onOpenCamera: () => void;
    onRegisterCaptureCallback: (callback: ((file: File) => void) | null) => void;
}

const PropertyDashboard: React.FC<PropertyDashboardProps> = ({ setError, onOpenCamera, onRegisterCaptureCallback }) => {
    const [imageFile, setImageFile] = useState<File | null>(null);
    const [imageUrl, setImageUrl] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [listingResult, setListingResult] = useState<PropertyListingResult | null>(null);
    const [propertyDetails, setPropertyDetails] = useState<PropertyListingDetails>({
        propertyType: 'House',
        listingType: 'For Sale',
        streetAddress: '',
        cityPostcode: '',
        bedrooms: 3,
        bathrooms: 2,
        condition: 'Good',
        furnishing: 'Unfurnished',
        hasParking: false,
        hasGarden: false,
        userNotes: ''
    });

    const imageInputRef = useRef<HTMLInputElement>(null);

    const processNewImage = useCallback((file: File) => {
        setError(null);
        setImageFile(file);
        setListingResult(null);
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
    
    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
        const { name, value, type } = e.target;
        const isCheckbox = type === 'checkbox';
        
        setPropertyDetails(prev => ({
            ...prev,
            [name]: isCheckbox
                ? (e.target as HTMLInputElement).checked
                : (name === 'bedrooms' || name === 'bathrooms' ? parseInt(value) : value)
        }));
    };

    const handleGenerateListing = async () => {
        if (!imageFile) {
            setError("Please upload a property image.");
            return;
        }
        if (!propertyDetails.cityPostcode.trim()) {
            setError("Please enter a City / Postcode.");
            return;
        }
        setError(null);
        setIsLoading(true);
        setListingResult(null);
        try {
            const image = await fileToMimeAndBase64(imageFile);
            const result = await generatePropertyListing(image, propertyDetails);
            setListingResult(result);
        } catch (e) {
            const errorMessage = e instanceof Error ? e.message : 'An unknown error occurred.';
            setError(`Failed to generate listing: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };
    
    return (
        <div className="animate-fade-in">
            <input type="file" ref={imageInputRef} onChange={handleImageUpload} accept="image/png, image/jpeg, image/webp" className="hidden"/>
            <div className="mb-8">
                <h2 className="text-3xl font-bold text-white flex items-center gap-3"><HomeModernIcon className="h-8 w-8 text-brand-blue-light" /> Property Listing Dashboard</h2>
                <p className="text-gray-400 mt-2 max-w-2xl">Generate professional listings for Zoopla, Rightmove, and Facebook from a single photo and a few details.</p>
            </div>

            {!imageFile ? (
                <div className="flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-600 rounded-2xl text-center bg-gray-800/50 hover:border-brand-blue-light hover:bg-gray-800 transition-colors">
                    <HomeModernIcon className="h-12 w-12 text-gray-500 mb-4" />
                    <h3 className="text-xl font-semibold text-white">Create Your Property Listing</h3>
                    <p className="text-gray-400 mt-2">Start by uploading or taking a photo of the property.</p>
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
                    {/* Left Column: Inputs */}
                    <div className="space-y-6">
                        <div className="flex flex-col items-center gap-4">
                            <h4 className="text-lg font-semibold text-gray-300">Your Property</h4>
                            {imageUrl && <img src={imageUrl} alt="Property" className="rounded-xl shadow-lg w-full object-contain max-h-[300px]" />}
                        </div>
                        <div className="text-center">
                            <button onClick={() => imageInputRef.current?.click()} className="text-brand-blue-light hover:underline font-medium">Change Photo</button>
                        </div>
                        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 space-y-4">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label htmlFor="streetAddress" className="block text-sm font-medium text-gray-300">Street Address <span className="text-gray-400">(Optional)</span></label>
                                    <input type="text" id="streetAddress" name="streetAddress" value={propertyDetails.streetAddress} onChange={handleInputChange} className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white" placeholder="e.g., 221B Baker Street"/>
                                </div>
                                <div>
                                    <label htmlFor="cityPostcode" className="block text-sm font-medium text-gray-300">City / Postcode</label>
                                    <input type="text" id="cityPostcode" name="cityPostcode" value={propertyDetails.cityPostcode} onChange={handleInputChange} className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white" placeholder="e.g., London, NW1 6XE"/>
                                </div>
                                <div>
                                    <label htmlFor="listingType" className="block text-sm font-medium text-gray-300">Listing Type</label>
                                    <select id="listingType" name="listingType" value={propertyDetails.listingType} onChange={handleInputChange} className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white">
                                        <option>For Sale</option>
                                        <option>For Rent</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="propertyType" className="block text-sm font-medium text-gray-300">Property Type</label>
                                    <select id="propertyType" name="propertyType" value={propertyDetails.propertyType} onChange={handleInputChange} className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white">
                                        <option>House</option>
                                        <option>Apartment</option>
                                        <option>Bungalow</option>
                                        <option>Maisonette</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="bedrooms" className="block text-sm font-medium text-gray-300">Bedrooms</label>
                                    <input type="number" id="bedrooms" name="bedrooms" value={propertyDetails.bedrooms} onChange={handleInputChange} min="0" className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white"/>
                                </div>
                                <div>
                                    <label htmlFor="bathrooms" className="block text-sm font-medium text-gray-300">Bathrooms</label>
                                    <input type="number" id="bathrooms" name="bathrooms" value={propertyDetails.bathrooms} onChange={handleInputChange} min="0" className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white"/>
                                </div>
                                <div>
                                    <label htmlFor="condition" className="block text-sm font-medium text-gray-300">Condition</label>
                                    <select id="condition" name="condition" value={propertyDetails.condition} onChange={handleInputChange} className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white">
                                        <option>Newly Built</option>
                                        <option>Good</option>
                                        <option>Needs Renovation</option>
                                    </select>
                                </div>
                                <div>
                                    <label htmlFor="furnishing" className="block text-sm font-medium text-gray-300">Furnishing</label>
                                    <select id="furnishing" name="furnishing" value={propertyDetails.furnishing} onChange={handleInputChange} className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white">
                                        <option>Furnished</option>
                                        <option>Unfurnished</option>
                                        <option>Part-furnished</option>
                                    </select>
                                </div>
                            </div>
                            <div className="flex items-center gap-6 pt-2">
                                <label className="flex items-center gap-2 text-white">
                                    <input type="checkbox" name="hasParking" checked={propertyDetails.hasParking} onChange={handleInputChange} className="h-5 w-5 rounded bg-gray-700 border-gray-500 text-brand-blue-light focus:ring-brand-blue-light" />
                                    Parking Available
                                </label>
                                <label className="flex items-center gap-2 text-white">
                                    <input type="checkbox" name="hasGarden" checked={propertyDetails.hasGarden} onChange={handleInputChange} className="h-5 w-5 rounded bg-gray-700 border-gray-500 text-brand-blue-light focus:ring-brand-blue-light" />
                                    Garden / Outdoor Space
                                </label>
                            </div>
                            <div>
                               <label htmlFor="userNotes" className="block text-sm font-medium text-gray-300">Key Features / Notes</label>
                               <textarea id="userNotes" name="userNotes" value={propertyDetails.userNotes} onChange={handleInputChange} rows={3} className="mt-1 block w-full bg-gray-900 border-gray-600 rounded-md p-2 text-white" placeholder="e.g., 'Newly refurbished kitchen, close to the park'"></textarea>
                            </div>
                            <button onClick={handleGenerateListing} disabled={isLoading} className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-3 px-6 rounded-lg transition-all shadow-md hover:shadow-lg disabled:opacity-50">
                                {isLoading ? <LoadingSpinnerIcon className="h-5 w-5" /> : <SparklesIcon className="h-5 w-5" />}
                                <span>Generate Listing</span>
                            </button>
                        </div>
                    </div>

                    {/* Right Column: Results */}
                    <div className="space-y-6">
                        {isLoading ? (
                            <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                                <div className="text-center">
                                    <LoadingSpinnerIcon className="h-10 w-10 text-brand-blue-light animate-spin" />
                                    <p className="mt-4 text-gray-400">Generating your property listing...</p>
                                </div>
                            </div>
                        ) : listingResult ? (
                            <PropertyListingDisplay result={listingResult} />
                        ) : (
                            <div className="w-full flex items-center justify-center rounded-xl bg-gray-800/50 shadow-lg min-h-[400px]">
                                <p className="text-gray-500">Your generated listing will appear here.</p>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
};

// --- Sub-component for displaying the multi-platform listing ---
const PropertyListingDisplay: React.FC<{ result: PropertyListingResult }> = ({ result }) => {
    const [activeTab, setActiveTab] = useState<'zoopla' | 'rightmove' | 'facebook'>('zoopla');
    
    const tabs = [
        { id: 'zoopla', name: 'Zoopla', icon: ZooplaIcon, color: 'hover:border-purple-400', activeColor: 'border-purple-400' },
        { id: 'rightmove', name: 'Rightmove', icon: RightmoveIcon, color: 'hover:border-green-400', activeColor: 'border-green-400' },
        { id: 'facebook', name: 'Facebook', icon: FacebookIcon, color: 'hover:border-blue-400', activeColor: 'border-blue-400' },
    ];

    const activePlatformData = result[activeTab];

    return (
        <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
             <div className="border-b border-gray-700">
                <nav className="-mb-px flex gap-4" aria-label="Tabs">
                    {tabs.map(tab => (
                        <button
                            key={tab.id}
                            onClick={() => setActiveTab(tab.id as any)}
                            className={`flex items-center gap-2 whitespace-nowrap border-b-2 py-3 px-1 text-sm font-medium transition-colors ${
                                activeTab === tab.id
                                ? `${tab.activeColor} text-brand-blue-light`
                                : `border-transparent text-gray-400 ${tab.color}`
                            }`}
                        >
                            <tab.icon className="h-5 w-5" />
                            {tab.name}
                        </button>
                    ))}
                </nav>
            </div>
            
            <div className="mt-4 space-y-6">
                <ListingField text={activePlatformData.catchyHeadline} label="Headline" isTitle={true} />
                <div className="text-right">
                    <p className="text-3xl font-bold text-green-400">{activePlatformData.suggestedPrice}</p>
                </div>
                <ListingField text={activePlatformData.summaryDescription} label="Summary" />
                <ListingField list={activePlatformData.keyFeatures} label="Key Features" />
                <ListingField text={activePlatformData.detailedDescription} label="Full Description" />
                <ListingField list={result.areaHighlights} label="Area Highlights" icon={MapPinIcon} />
                <ListingField tags={activePlatformData.seoKeywords} label="SEO Keywords" />
            </div>
        </div>
    );
};


const ListingField: React.FC<{label: string, text?: string, list?: string[], tags?: string[], isTitle?: boolean, icon?: React.ElementType}> = ({ label, text, list, tags, isTitle, icon: Icon }) => {
    const [isCopied, setIsCopied] = useState<boolean>(false);
    const contentToCopy = text || (list || []).join('\n') || (tags || []).join(', ');

    return (
        <div className="relative border-t border-gray-700 pt-4">
            <h4 className={`font-semibold flex items-center gap-2 ${isTitle ? 'text-2xl text-white' : 'text-brand-blue-light'}`}>
                {Icon && <Icon className="h-5 w-5" />}
                {isTitle ? '' : label}
            </h4>
            {text && <p className={`mt-1 whitespace-pre-wrap ${isTitle ? 'text-2xl text-white' : 'text-gray-300'}`}>{text}</p>}
            {list && (
                <ul className="mt-2 space-y-1 list-disc list-inside text-gray-300">
                    {list.map((item, index) => <li key={index}>{item}</li>)}
                </ul>
            )}
            {tags && (
                <div className="flex flex-wrap gap-2 mt-2">
                    {tags.map((tag, index) => <span key={index} className="bg-gray-700 px-2 py-1 rounded text-xs text-gray-200">{tag}</span>)}
                </div>
            )}
            <button onClick={() => copyToClipboard(contentToCopy, setIsCopied)} className="absolute top-4 right-0 flex items-center gap-1.5 text-xs text-gray-400 hover:text-white transition">
                {isCopied ? <><CheckIcon className="h-4 w-4 text-green-400" />Copied</> : <><CopyIcon className="h-4 w-4" />Copy</>}
            </button>
        </div>
    );
};

export default PropertyDashboard;