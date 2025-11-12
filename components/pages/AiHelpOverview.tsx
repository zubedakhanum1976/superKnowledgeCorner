import React from 'react';
import { Link } from 'react-router-dom';
import { LightBulbIcon, PhotoIcon, TranslateIcon, LifebuoyIcon, AsianLadyGuideIcon } from '../icons';

const AiHelpOverview: React.FC = () => {
    return (
        <div className="animate-fade-in space-y-12 max-w-4xl mx-auto">
            <div className="text-center">
                <h1 className="text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-600">
                    Why It Matters
                </h1>
                <p className="mt-4 text-xl text-gray-300 max-w-3xl mx-auto">
                    We use AI not just for technology — but for connection, empowerment, and care. In our app, AI helps you understand your path, preserve your memories, grow your business, and feel supported.
                </p>
            </div>

            <div className="bg-gray-800 p-6 rounded-2xl border border-gray-700 flex flex-col sm:flex-row items-center gap-6">
                <div className="flex-shrink-0 h-20 w-20 rounded-full bg-gov-blue text-white flex items-center justify-center border-4 border-gray-700">
                    <AsianLadyGuideIcon className="h-12 w-12" />
                </div>
                <div>
                    <h2 className="text-2xl font-bold text-white">Meet Mei, Your AI Guide</h2>
                    <p className="mt-1 text-gray-400">
                        Mei is your friendly and knowledgeable guide, here to help you navigate complex topics with clarity and care. Whenever you see her icon, you'll know you're getting supportive, AI-powered assistance.
                    </p>
                </div>
            </div>

            <div className="space-y-8">
                {/* Empowering People with Clarity */}
                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 flex flex-col md:flex-row items-center gap-6">
                    <div className="flex-shrink-0 bg-blue-900/50 p-4 rounded-full">
                        <LightBulbIcon className="h-10 w-10 text-blue-300" />
                    </div>
                    <div className="flex-grow">
                        <h2 className="text-2xl font-bold text-white">Empowering People with Clarity</h2>
                        <p className="mt-2 text-gray-400">
                            AI simplifies complex topics like immigration, health, and finance — making them easier to understand for everyone, including non-native speakers and first-time users.
                        </p>
                        <blockquote className="mt-3 pl-4 border-l-4 border-blue-400 text-gray-300 italic">
                            “I finally understood my visa options thanks to the AI guide — it spoke my language.”
                        </blockquote>
                        <Link to="../immigration-awareness" className="inline-block mt-4 text-brand-blue-light font-semibold hover:underline">
                            Ask Mei for Immigration Help &rarr;
                        </Link>
                    </div>
                </div>

                {/* Restoring Memories with Care */}
                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700">
                    <div className="flex flex-col md:flex-row items-center gap-6">
                        <div className="flex-shrink-0 bg-green-900/50 p-4 rounded-full">
                            <PhotoIcon className="h-10 w-10 text-green-300" />
                        </div>
                        <div className="flex-grow">
                            <h2 className="text-2xl font-bold text-white">Restoring Memories with Care</h2>
                            <p className="mt-2 text-gray-400">
                                AI tools can revive old, faded photos — preserving family history and emotional connections across generations. For those navigating the immigration journey, these restored photos are a powerful link to their heritage and can even serve as important documents.
                            </p>
                             <Link to="../photo-restoration" className="inline-block mt-4 text-brand-blue-light font-semibold hover:underline">
                                Restore an old photo &rarr;
                            </Link>
                        </div>
                    </div>
                    <div className="mt-6 text-center text-gray-400 text-sm">
                        <p>Before & After Restoration</p>
                        <div className="grid grid-cols-2 gap-4 mt-2">
                             {/* Placeholder images - replace with actual examples if available */}
                            <img src="https://storage.googleapis.com/aistudio-web-public/promo_assets/project-boba/photo_restoration_before.png" alt="Faded black and white photo of a woman" className="rounded-lg shadow-md" />
                            <img src="https://storage.googleapis.com/aistudio-web-public/promo_assets/project-boba/photo_restoration_after.png" alt="Restored clear photo of the same woman" className="rounded-lg shadow-md" />
                        </div>
                    </div>
                </div>

                {/* Bridging Cultures & Languages */}
                <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 flex flex-col md:flex-row items-center gap-6">
                    <div className="flex-shrink-0 bg-purple-900/50 p-4 rounded-full">
                        <TranslateIcon className="h-10 w-10 text-purple-300" />
                    </div>
                    <div className="flex-grow">
                        <h2 className="text-2xl font-bold text-white">Bridging Cultures & Languages</h2>
                        <p className="mt-2 text-gray-400">
                           AI translates messages, adapts tone, and offers culturally sensitive support — helping people feel seen and respected.
                        </p>
                        <blockquote className="mt-3 pl-4 border-l-4 border-purple-400 text-gray-300 italic">
                            “The chatbot didn’t just translate — it understood how I felt.”
                        </blockquote>
                        <Link to="/tools/translator" className="inline-block mt-4 text-brand-blue-light font-semibold hover:underline">
                            Use the Translator Tool &rarr;
                        </Link>
                    </div>
                </div>

                {/* Making Information Accessible */}
                 <div className="bg-gray-800/50 p-6 rounded-2xl border border-gray-700 flex flex-col md:flex-row items-center gap-6">
                    <div className="flex-shrink-0 bg-yellow-900/50 p-4 rounded-full">
                        <LifebuoyIcon className="h-10 w-10 text-yellow-300" />
                    </div>
                    <div className="flex-grow">
                        <h2 className="text-2xl font-bold text-white">Making Information Accessible</h2>
                        <p className="mt-2 text-gray-400">
                           AI explains legal rights, deadlines, and public services in plain English — with visual guides, voice support, and step-by-step help.
                        </p>
                        <ul className="mt-4 space-y-2 text-gray-300 list-disc list-inside">
                            <li>Immigration rules simplified</li>
                            <li>Local support events listed</li>
                            <li>Alerts for deadlines and changes</li>
                        </ul>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AiHelpOverview;