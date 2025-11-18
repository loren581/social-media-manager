import React from 'react';
import type { Feature } from '../../types';

interface FeatureCardProps {
  feature: Feature;
}

const FeatureCard: React.FC<FeatureCardProps> = ({ feature }) => {
  return (
    <div className="bg-white p-6 rounded-lg shadow-sm border border-slate-200 hover:shadow-md hover:-translate-y-1 transition-all">
      <div className="flex items-center justify-center h-12 w-12 rounded-lg bg-indigo-100 text-indigo-600 mb-5">
        {feature.icon}
      </div>
      <h3 className="text-lg font-semibold mb-2 text-slate-900">{feature.title}</h3>
      <p className="text-slate-600">{feature.description}</p>
    </div>
  );
};

export default FeatureCard;
