import React from 'react';

const Footer: React.FC = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="bg-gray-900/80 backdrop-blur-sm border-t border-gray-700 p-6 text-center text-gray-400">
      <div className="max-w-7xl mx-auto">
        <p className="font-semibold text-lg text-white mb-2">Super Knowledge Corner</p>
        <p className="text-sm mb-4">Empowering creativity with the power of AI.</p>
        <p className="text-xs">&copy; {currentYear} Super Knowledge Corner. All Rights Reserved.</p>
      </div>
    </footer>
  );
};

export default Footer;