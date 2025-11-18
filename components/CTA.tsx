import React, { useState } from 'react';
import Button from './ui/Button';
import { CheckIcon } from './icons/CheckIcon';

const CTA: React.FC = () => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);
    try {
      const response = await fetch('/api/subscribe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });

      if (response.ok) {
        setSubmitted(true);
        setEmail('');
      } else {
        const data = await response.json().catch(() => ({}));
        setError(data.message || 'An unexpected error occurred. Please try again.');
      }
    } catch (err) {
      setError('Failed to connect. Please check your internet connection.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <section id="cta" className="bg-indigo-600">
      <div className="container mx-auto px-6 py-20 text-center">
        <h2 className="text-3xl sm:text-4xl font-bold text-white">Ready to Automate Your Social Media?</h2>
        <p className="mt-4 text-lg text-indigo-200 max-w-2xl mx-auto">Join the waitlist to get early access and be the first to know when we launch.</p>
        <div className="mt-10 max-w-md mx-auto">
          {submitted ? (
            <div className="bg-white/90 text-indigo-600 rounded-lg p-6 flex items-center justify-center space-x-3 text-lg font-semibold shadow-lg">
              <CheckIcon />
              <span>Thanks for joining! We'll be in touch.</span>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <div className="sm:flex sm:space-x-4 space-y-4 sm:space-y-0">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter your email address"
                  required
                  disabled={isLoading}
                  className="w-full px-5 py-3 rounded-md border-0 text-slate-900 placeholder:text-slate-400 focus:ring-2 focus:ring-inset focus:ring-white disabled:bg-slate-100 disabled:cursor-not-allowed"
                  aria-label="Email address for waitlist"
                  aria-describedby="email-error"
                />
                <Button type="submit" variant="secondary" className="w-full sm:w-auto" disabled={isLoading}>
                  {isLoading ? 'Joining...' : 'Join Waitlist'}
                </Button>
              </div>
              {error && (
                <p id="email-error" className="mt-3 text-sm text-pink-200" role="alert">
                  {error}
                </p>
              )}
            </form>
          )}
        </div>
      </div>
    </section>
  );
};

export default CTA;
