import React from 'react';
import Head from 'next/head';
import Link from 'next/link';
import { useRouter } from 'next/router';
import Button from '../../components/dashboard/ui/Button';
import Input from '../../components/dashboard/ui/Input';
import BrandLogo from '../../components/BrandLogo';
import { signUpWithFirebase } from '../../lib/auth';

const SignUpPage: React.FC = () => {
  const router = useRouter();
  const [name, setName] = React.useState('');
  const [email, setEmail] = React.useState('');
  const [password, setPassword] = React.useState('');
  const [loading, setLoading] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      // Firebase authentication
      const user = await signUpWithFirebase(email, password, name);
      router.push('/dashboard/awaiting-approval');
    } catch (err: any) {
      setError(err.message || 'Sign up failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <Head><title>Sign Up | FutureLabs</title></Head>
      <div className="min-h-screen bg-gray-900 flex flex-col justify-center items-center py-12 sm:px-6 lg:px-8">
        <div className="flex items-center mb-8">
          <BrandLogo size={40} />
          <span className="ml-2 text-3xl font-bold text-gray-100">FutureLabs</span>
        </div>
        <div className="sm:mx-auto sm:w-full sm:max-w-md">
          <div className="bg-gray-800 py-8 px-6 shadow-lg rounded-lg sm:px-10 border border-gray-700">
            <h2 className="text-center text-2xl font-bold text-gray-100 mb-6">Create your account</h2>
            <form className="space-y-6" onSubmit={onSubmit}>
              <Input id="name" name="name" type="text" label="Full name" required value={name} onChange={(e) => setName(e.target.value)} />
              <Input id="email" name="email" type="email" label="Email address" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
              <Input id="password" name="password" type="password" label="Password" autoComplete="new-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
              <div>
                <Button type="submit" className="w-full" disabled={loading}>{loading ? 'Signing up…' : 'Create Account'}</Button>
              </div>
            </form>
            {error && <p className="mt-3 text-rose-400 text-sm">{error}</p>}
            <p className="mt-4 text-center text-sm text-gray-400">
              Already have an account? <Link href="/dashboard/sign-in" className="text-primary-400 hover:text-primary-300 underline">Sign in</Link>
            </p>
          </div>
        </div>
      </div>
    </>
  );
};

export default SignUpPage;

