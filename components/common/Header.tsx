import React, { useState, useRef, useEffect } from 'react';
import { NavLink } from 'react-router-dom';
import { LogoIcon, LogoutIcon } from '../icons';

const UserProfile: React.FC<{ user: { name: string; picture: string }; onSignOut: () => void }> = ({ user, onSignOut }) => {
  const [isOpen, setIsOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  return (
    <div className="relative" ref={menuRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center px-4 py-2 rounded-lg bg-gray-700/50 hover:bg-gray-700 transition-colors"
        aria-haspopup="true"
        aria-expanded={isOpen}
      >
        {user.picture ? (
            <img src={user.picture} alt={user.name} className="h-8 w-8 rounded-full mr-3 border-2 border-gray-600" />
        ) : (
            <div className="h-8 w-8 rounded-full mr-3 border-2 border-gray-600 bg-gray-700 flex items-center justify-center font-bold text-sm">
                {user.name.charAt(0).toUpperCase()}
            </div>
        )}
        <span className="text-white font-medium">{user.name}</span>
      </button>
      {isOpen && (
        <div className="absolute right-0 mt-2 w-48 bg-gray-800 border border-gray-700 rounded-lg shadow-xl z-10 animate-fade-in-down">
          <button 
            onClick={onSignOut} 
            className="w-full text-left flex items-center gap-3 px-4 py-2.5 text-sm text-gray-300 hover:bg-brand-blue hover:text-white rounded-lg transition-colors"
          >
            <LogoutIcon className="h-5 w-5" />
            <span>Sign Out</span>
          </button>
        </div>
      )}
    </div>
  );
};

export interface HeaderProps {
  user: { name: string; picture: string };
  onSignOut: () => void;
}

const Header: React.FC<HeaderProps> = ({ user, onSignOut }) => {
  const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 text-md font-medium rounded-md transition-colors ${
      isActive ? 'bg-brand-blue text-white' : 'text-gray-300 hover:bg-gray-700 hover:text-white'
    }`;

  return (
    <header className="bg-gray-900/80 backdrop-blur-sm border-b border-gray-700 p-4 flex justify-between items-center sticky top-0 z-30">
      <div className="flex items-center gap-4">
        <LogoIcon className="h-10 w-10" />
        <h1 className="text-xl font-bold text-white hidden sm:block">Super Knowledge Corner</h1>
      </div>
      <nav className="flex items-center gap-2 sm:gap-6 absolute left-1/2 -translate-x-1/2">
        <NavLink to="/home" className={navLinkClassName}>Home</NavLink>
        <NavLink to="/tools" className={navLinkClassName}>Tools</NavLink>
        <NavLink to="/community-help" className={navLinkClassName}>AI Help</NavLink>
        <NavLink to="/contact" className={navLinkClassName}>Contact Us</NavLink>
      </nav>
      <UserProfile user={user} onSignOut={onSignOut} />
    </header>
  );
};

export default Header;