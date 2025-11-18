import React from 'react';
import Button from './ui/Button';
import Link from 'next/link';
import BrandLogo from './BrandLogo';

const Header: React.FC = () => {
  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-lg border-b border-slate-200">
      <div className="container mx-auto px-6 py-4 flex justify-between items-center">
        <div className="flex items-center space-x-2">
          <BrandLogo />
          <span className="text-2xl font-bold text-indigo-600">FutureLabs</span>
        </div>
        <nav className="hidden md:flex items-center space-x-8">
          <a href="#features" className="text-slate-600 hover:text-indigo-600 transition-colors">Features</a>
          <a href="#how-it-works" className="text-slate-600 hover:text-indigo-600 transition-colors">How It Works</a>
        </nav>
        {(() => {
          const href = process.env.NEXT_PUBLIC_DASHBOARD_URL || '/dashboard/sign-in';
          const isInternal = href.startsWith('/');
          const className = "inline-flex items-center justify-center font-semibold rounded-md transition-all focus:outline-none focus:ring-2 focus:ring-offset-2 bg-indigo-600 text-white hover:bg-indigo-700 focus:ring-indigo-500 px-5 py-2.5 text-sm";
          return isInternal ? (
            <Link href={href} className={className}>Get Started</Link>
          ) : (
            <a href={href} className={className}>Get Started</a>
          );
        })()}
      </div>
    </header>
  );
};

export default Header;
