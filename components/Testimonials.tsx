import React from 'react';
import type { Testimonial } from '../types';
import TestimonialCard from './ui/TestimonialCard';

const Testimonials: React.FC = () => {
  const testimonials: Testimonial[] = [
    {
      quote: "Anna has been a game-changer for our cafe. We've seen a 40% increase in engagement and it saves me hours every week. I can't recommend it enough!",
      author: 'Sarah L.',
      role: 'Owner, The Daily Grind Cafe',
      avatarUrl: 'https://picsum.photos/id/1027/100/100'
    },
    {
      quote: "As a solo entrepreneur, I wear many hats. FutureLabs handles all my social media, letting me focus on my products. The AI-generated content is surprisingly creative and on-brand.",
      author: 'David Chen',
      role: 'Founder, Artisan Goods',
      avatarUrl: 'https://picsum.photos/id/1005/100/100'
    },
    {
      quote: "We needed a solution that understood the nuances of the Israeli market. Anna's Hebrew content is perfect. It's like having a native speaker on our team.",
      author: 'Maya Cohen',
      role: 'Marketing Manager, Tech TLV',
      avatarUrl: 'https://picsum.photos/id/1011/100/100'
    }
  ];

  return (
    <section id="testimonials" className="py-20 sm:py-28">
      <div className="container mx-auto px-6">
        <div className="text-center mb-16">
          <h2 className="text-3xl sm:text-4xl font-bold text-slate-900">Loved by Businesses Like Yours</h2>
          <p className="mt-4 text-lg text-slate-600 max-w-2xl mx-auto">Don't just take our word for it. Here's what our users are saying.</p>
        </div>
        <div className="grid lg:grid-cols-3 gap-8">
          {testimonials.map((testimonial, index) => (
            <TestimonialCard key={index} testimonial={testimonial} />
          ))}
        </div>
      </div>
    </section>
  );
};

export default Testimonials;
