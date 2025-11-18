import React from 'react';
import { ConnectIcon } from './icons/ConnectIcon';
import { CreateIcon } from './icons/CreateIcon';
import { PostIcon } from './icons/PostIcon';

const HowItWorks: React.FC = () => {
  const steps = [
    {
      icon: <ConnectIcon />,
      title: '1. Connect Accounts',
      description: 'Securely link your social media profiles in just a few clicks. We support all major platforms.'
    },
    {
      icon: <CreateIcon />,
      title: '2. Anna Creates Content',
      description: 'Our AI, Anna, analyzes your brand and audience to generate unique, high-quality posts, images, and videos.'
    },
    {
      icon: <PostIcon />,
      title: '3. Automated Posting',
      description: 'Review and approve the content, or let Anna post automatically based on an optimized schedule for maximum engagement.'
    }
  ];

  return (
    <section id="how-it-works" className="py-20 sm:py-28">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">Getting Started is Easy</h2>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">Three simple steps to automate your social media presence.</p>
        </div>
        <div className="grid md:grid-cols-3 gap-10 md:gap-8">
          {steps.map((step, index) => (
            <div key={index} className="text-center p-6 bg-slate-50 rounded-xl">
              <div className="flex items-center justify-center h-16 w-16 rounded-full bg-indigo-100 text-indigo-600 mx-auto mb-6">
                {step.icon}
              </div>
              <h3 className="text-xl font-semibold mb-2">{step.title}</h3>
              <p className="text-slate-600">{step.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
