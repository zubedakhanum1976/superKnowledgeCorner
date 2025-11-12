import React, { useState, useRef, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { processGoogleSignIn } from './services/userService';
import { 
    LogoIcon
} from './components/icons';

import Footer from './components/common/Footer';
import HomePage from './components/pages/HomePage';
import ToolsPage from './components/pages/ToolsPage';
import ContactPage from './components/pages/ContactPage';
import Header from './components/common/Header';
import AiHelpPage from './components/pages/CommunityHelpPage';

interface GoogleCredentialResponse {
  credential?: string;
}

// Fix: Add type definitions for the Google Sign-In API to the global window object.
declare global {
  interface Window {
    google?: {
      accounts: {
        id: {
          initialize: (config: { client_id: string; callback: (response: GoogleCredentialResponse) => void; }) => void;
          renderButton: (
            parent: HTMLElement,
            options: {
              theme?: 'outline' | 'filled_blue' | 'filled_black';
              size?: 'large' | 'medium' | 'small';
              type?: 'standard' | 'icon';
              text?: 'signin_with' | 'signup_with' | 'continue_with' | 'signin';
              shape?: 'rectangular' | 'pill' | 'circle' | 'square';
            }
          ) => void;
        };
      };
    };
    // Add process.env for environment variables
    // Fix: Corrected the invalid 'interface process' syntax to a property declaration. This resolves the 'Cannot redeclare block-scoped variable' error.
    process: {
        env: {
            [key: string]: string | undefined;
        }
    };
  }
}

// --- Authentication & UI Components ---

const GoogleSignInButton: React.FC<{ onSignIn: (response: GoogleCredentialResponse) => void; }> = ({ onSignIn }) => {
  const buttonRef = useRef<HTMLDivElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const initializeGsi = () => {
      if (!window.google || !buttonRef.current) return;
      
      const clientId = process.env.GOOGLE_CLIENT_ID;
      if (!clientId) {
        setError('Google Client ID is not configured.');
        console.error("GOOGLE_CLIENT_ID is not set.");
        return;
      }
      setError(null);

      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: onSignIn,
      });

      window.google.accounts.id.renderButton(
        buttonRef.current,
        { theme: 'outline', size: 'large', type: 'standard', text: 'signin_with', shape: 'pill' }
      );
    };

    // The Google script is loaded asynchronously, so we might need to wait for it.
    if (window.google) {
      initializeGsi();
    } else {
      const script = document.querySelector('script[src="https://accounts.google.com/gsi/client"]');
      script?.addEventListener('load', initializeGsi);
      return () => {
        script?.removeEventListener('load', initializeGsi);
      };
    }
  }, [onSignIn]);

  return (
    <div>
      {error && <div className="text-red-400 text-sm text-center p-2 bg-red-900/50 rounded-md">{error}<br/>Please have the app owner configure it.</div>}
      <div ref={buttonRef} style={{ display: error ? 'none' : 'block' }}></div>
    </div>
  );
};


interface LoginScreenProps {
  onGoogleSignIn: (response: GoogleCredentialResponse) => void;
}

const LoginScreen: React.FC<LoginScreenProps> = ({ onGoogleSignIn }) => (
  <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
    <div className="w-full max-w-md text-center bg-gray-800/50 p-8 rounded-2xl border border-gray-700">
      <div className="flex justify-center mb-6">
        <LogoIcon className="h-20 w-20" />
      </div>
      <h1 className="text-4xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-600">
        Welcome to Super Knowledge Corner
      </h1>
      <p className="mt-4 text-lg text-gray-400">
        AI-Powered Creative Tools
      </p>
      <p className="mt-8 text-md text-gray-300">
        Please sign in to continue
      </p>
      <div className="mt-6 space-y-4">
        <div className="flex justify-center">
            <GoogleSignInButton onSignIn={onGoogleSignIn} />
        </div>
      </div>
    </div>
  </div>
);

const TrialExpiredScreen: React.FC = () => (
    <div className="min-h-screen bg-gray-900 text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md text-center bg-gray-800/50 p-8 rounded-2xl border border-red-500/50">
        <div className="flex justify-center mb-6">
          <LogoIcon className="h-20 w-20" />
        </div>
        <h1 className="text-4xl font-bold tracking-tight text-red-400">
          Your Trial Has Expired
        </h1>
        <p className="mt-4 text-lg text-gray-300">
          Thank you for using Super Knowledge Corner.
        </p>
        <p className="mt-8 text-md text-gray-400">
          To continue using our creative tools, please contact us to extend your access.
        </p>
        <div className="mt-6">
          <a href="mailto:zubautomation@gmail.com" className="text-lg text-brand-blue-light font-semibold hover:underline">
            zubautomation@gmail.com
          </a>
        </div>
      </div>
    </div>
);

// --- Page Components ---

const App: React.FC = () => {
    const [user, setUser] = useState<{ id: string; name: string; picture: string } | null>(null);
    const [trialExpired, setTrialExpired] = useState<boolean>(false);
  
    useEffect(() => {
        const storedUser = localStorage.getItem('superknowledge_user');
        if (storedUser) {
          setUser(JSON.parse(storedUser));
        }
      }, []);
  
    const handleGoogleSignIn = async (response: GoogleCredentialResponse) => {
        const result = await processGoogleSignIn(response);
        if (result?.trialExpired) {
          setTrialExpired(true);
          setUser(null);
          localStorage.removeItem('superknowledge_user');
        } else if (result?.user) {
          const appUser = { id: result.user.id, name: result.user.name, picture: result.user.picture };
          setUser(appUser);
          localStorage.setItem('superknowledge_user', JSON.stringify(appUser));
          setTrialExpired(false);
        } else {
            console.error("Sign in failed or returned an unexpected result.");
        }
      };
  
    const handleSignOut = () => {
      setUser(null);
      localStorage.removeItem('superknowledge_user');
      setTrialExpired(false);
    };
    
    if (trialExpired) {
        return <TrialExpiredScreen />;
    }
  
    if (!user) {
      return <LoginScreen 
                onGoogleSignIn={handleGoogleSignIn} 
             />;
    }
  
    return (
      <div className="bg-gray-900 text-white min-h-screen flex flex-col">
        <Header user={user} onSignOut={handleSignOut} />
        <main className="flex-grow">
          <Routes>
            <Route path="/home" element={<HomePage userName={user.name} />} />
            <Route path="/tools/*" element={<ToolsPage user={user} />} />
            <Route path="/community-help/*" element={<AiHelpPage user={user} />} />
            <Route path="/contact" element={<ContactPage />} />
            <Route path="*" element={<Navigate to="/tools" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    );
};

export default App;