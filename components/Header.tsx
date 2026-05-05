
import React from 'react';

const Header: React.FC = () => {
  return (
    <header className="bg-white dark:bg-slate-800 shadow-md">
      <div className="container mx-auto px-4 py-4">
        <h1 className="text-2xl sm:text-3xl font-bold text-center text-indigo-600 dark:text-indigo-400">
          Listen & Comprehend
        </h1>
        <p className="text-center text-slate-500 dark:text-slate-400 mt-1">
          An AI-Powered Listening Practice Tool
        </p>
      </div>
    </header>
  );
};

export default Header;
