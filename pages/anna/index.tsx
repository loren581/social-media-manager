import React from 'react';
import Head from 'next/head';
import Link from 'next/link';

const AnnaAppPage: React.FC = () => {
  return (
    <>
      <Head>
        <title>Anna | FutureLabs App</title>
        <meta name="description" content="The FutureLabs AI Social Media Manager application." />
      </Head>
      <div className="flex flex-col items-center justify-center min-h-screen bg-slate-50 text-slate-800">
        <div className="text-center p-8 max-w-lg">
          <div className="flex items-center justify-center space-x-3 mb-6">
            <div className="w-10 h-10 bg-indigo-600 rounded-full"></div>
            <span className="text-3xl font-bold text-indigo-600">FutureLabs</span>
          </div>
          <h1 className="text-4xl font-extrabold text-slate-900 mb-4">Welcome to the App!</h1>
          <p className="text-lg text-slate-600 mb-8">
            This is where the magic will happen. Our AI social media manager, Anna, is getting ready to help you grow your brand. Stay tuned!
          </p>
          <Link href="/" className="inline-block bg-indigo-600 text-white font-semibold px-6 py-3 rounded-md hover:bg-indigo-700 transition-colors">
            Go Back to Homepage
          </Link>
        </div>
      </div>
    </>
  );
};

export default AnnaAppPage;
