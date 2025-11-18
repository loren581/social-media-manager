import React from 'react';
import Head from 'next/head';
import Header from '../components/Header';
import Hero from '../components/Hero';
import HowItWorks from '../components/HowItWorks';
import Features from '../components/Features';
import CTA from '../components/CTA';
import Footer from '../components/Footer';

const HomePage: React.FC = () => {
  return (
    <>
      <Head>
        <title>FutureLabs - Your AI Social Media Manager</title>
        <meta name="description" content="A modern, mobile-friendly landing page for a startup called FutureLabs, featuring our AI social media manager agent named Anna. It showcases features and a waitlist signup." />
      </Head>
      <div className="bg-white text-slate-800">
        <Header />
        <main>
          <Hero />
          <HowItWorks />
          <Features />
          <CTA />
        </main>
        <Footer />
      </div>
    </>
  );
};

export default HomePage;
