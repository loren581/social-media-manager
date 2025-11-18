import React from 'react';
import Image from 'next/image';
import type { Testimonial } from '../../types';

interface TestimonialCardProps {
  testimonial: Testimonial;
}

const TestimonialCard: React.FC<TestimonialCardProps> = ({ testimonial }) => {
  return (
    <div className="bg-slate-50 p-8 rounded-xl border border-slate-200 flex flex-col h-full">
      <p className="text-slate-600 mb-6 flex-grow">"{testimonial.quote}"</p>
      <div className="flex items-center">
        <div className="relative w-12 h-12 rounded-full mr-4 overflow-hidden">
          <Image src={testimonial.avatarUrl} alt={testimonial.author} fill className="object-cover" />
        </div>
        <div>
          <p className="font-semibold text-slate-900">{testimonial.author}</p>
          <p className="text-sm text-slate-500">{testimonial.role}</p>
        </div>
      </div>
    </div>
  );
};

export default TestimonialCard;
