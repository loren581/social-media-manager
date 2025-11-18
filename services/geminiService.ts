// Stubbed Gemini service: no external calls, returns blanks.
import type { BrandIdentity } from '../types';

const generateCaption = async (
  _context: string,
  _specialInstructions: string,
  _brand: BrandIdentity,
  _image?: File
): Promise<string> => {
  return '';
};

const generateCampaignPosts = async (
  _context: string,
  _brand: BrandIdentity,
  _goals: string[],
  numberOfPosts: number,
  _images: File[]
): Promise<{ caption: string }[]> => {
  return Array.from({ length: Math.max(0, numberOfPosts) }, () => ({ caption: '' }));
};

export const geminiService = { generateCaption, generateCampaignPosts };
