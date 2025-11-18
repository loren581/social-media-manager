import React from 'react';
import type { Feature } from '../types';
import FeatureCard from './ui/FeatureCard';
import { AIGenerateIcon } from './icons/AIGenerateIcon';
import { MediaIcon } from './icons/MediaIcon';
import { ScheduleIcon } from './icons/ScheduleIcon';
import { PriceIcon } from './icons/PriceIcon';
import { HebrewIcon } from './icons/HebrewIcon';
import { AnalyticsIcon } from './icons/AnalyticsIcon';

const Features: React.FC = () => {
  const features: Feature[] = [
    { icon: <AIGenerateIcon />, title: 'AI-Generated Posts', description: 'Anna crafts engaging and relevant posts tailored to your brand voice and audience.' },
    { icon: <MediaIcon />, title: 'Image & Video Support', description: 'Generate, schedule, and post images and short videos with captions and hashtags.' },
    { icon: <ScheduleIcon />, title: 'Smart Scheduling', description: 'Optimized posting times for each platform based on your audience activity.' },
    { icon: <PriceIcon />, title: 'Affordable Plans', description: 'Simple, transparent pricing designed for small businesses and creators.' },
    { icon: <HebrewIcon />, title: 'Hebrew Support', description: 'Native-quality content in Hebrew for the Israeli market, with more languages coming soon.' },
    { icon: <AnalyticsIcon />, title: 'Insights & Analytics', description: 'Track performance with clear metrics to see what works and grow faster.' },
  ];

  return (
    <section id="features" className="py-20 sm:py-28 bg-white">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">Everything You Need to Grow</h2>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">Powerful features without the complexity.</p>
        </div>
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <FeatureCard key={index} feature={feature} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
