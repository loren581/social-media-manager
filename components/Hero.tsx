import React from 'react';
import Button from './ui/Button';

const Hero: React.FC = () => {
  return (
    <section className="relative overflow-hidden bg-slate-50">
      <div className="container mx-auto px-6 py-24 md:py-32 lg:py-40 text-center relative z-10">
        <h1 className="text-4xl md:text-6xl font-extrabold text-slate-900 leading-tight">
          Meet Anna, Your Friendly AI Social Media Manager
        </h1>
        <p className="mt-6 max-w-3xl mx-auto text-lg md:text-xl text-slate-600">
          Affordable, automated, and simple. Anna creates engaging content and manages your social media, so you can focus on growing your business.
        </p>
        <div className="mt-10">
          <Button size="lg" onClick={() => document.getElementById('cta')?.scrollIntoView()}>
            Join Waitlist
          </Button>
        </div>
      </div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-4xl h-96">
        <div className="absolute top-0 -left-12 w-80 h-80 bg-indigo-200 rounded-full mix-blend-multiply filter blur-2xl opacity-50 animate-blob"></div>
        <div className="absolute top-0 -right-12 w-80 h-80 bg-purple-200 rounded-full mix-blend-multiply filter blur-2xl opacity-50 animate-blob-delay-1"></div>
        <div className="absolute -bottom-16 left-20 w-80 h-80 bg-pink-200 rounded-full mix-blend-multiply filter blur-2xl opacity-50 animate-blob-delay-2"></div>
      </div>
    </section>
  );
};

export default Hero;
