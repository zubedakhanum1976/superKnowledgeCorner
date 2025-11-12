
import React from 'react';
import { Link } from 'react-router-dom';
import { LogoIcon, SparklesIcon } from '../icons';

interface HomePageProps {
    userName: string;
}

const HomePage: React.FC<HomePageProps> = ({ userName }) => (
  <div className="flex flex-col items-center justify-center text-center p-8 animate-fade-in">
     <LogoIcon className="h-24 w-24 mb-6" />
     <h1 className="text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-600">
       Welcome, {userName}!
     </h1>
     <p className="mt-4 text-xl text-gray-400 max-w-2xl">
       Unleash your creativity with our suite of AI-powered tools. From photo editing to video summarization, transform your ideas into reality.
     </p>
     <Link to="/tools" className="mt-10 flex items-center justify-center gap-3 bg-gradient-to-r from-blue-500 to-indigo-600 hover:from-blue-600 hover:to-indigo-700 text-white font-bold py-4 px-8 rounded-lg text-lg transition-all shadow-lg hover:shadow-xl">
       <SparklesIcon className="h-6 w-6" />
       Explore All Tools
     </Link>
  </div>
);

export default HomePage;