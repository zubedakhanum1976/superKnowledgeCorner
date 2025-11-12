import React from 'react';

const ContactPage: React.FC = () => (
  <div className="flex flex-col items-center justify-center text-center p-8 max-w-3xl mx-auto animate-fade-in">
     <h1 className="text-5xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-blue-400 to-indigo-600 mb-8">
       Get in Touch
     </h1>
     <div className="bg-gray-800/50 p-8 rounded-2xl border border-gray-700 text-lg text-gray-300 space-y-4 w-full">
        <p>Have questions, feedback, or just want to say hello? We'd love to hear from you!</p>
        <p>
          <strong>Email:</strong> <a href="mailto:contact@superknowledgecorner.com" className="text-brand-blue-light hover:underline">contact@superknowledgecorner.com</a>
        </p>
        <p>
          <strong>Support Hours:</strong> Monday - Friday, 9:00 AM - 5:00 PM (UTC)
        </p>
     </div>
  </div>
);

export default ContactPage;