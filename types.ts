import type React from 'react';

export interface Feature {
  icon: React.ReactNode;
  title: string;
  description: string;
}

export interface Testimonial {
  quote: string;
  author: string;
  role: string;
  avatarUrl: string;
}

// Dashboard types
export interface BrandIdentity {
  description: string;
  industry: string;
  tone: string;
  style: string;
  values: string;
  logo: File | null;
  logoPreview?: string;
  images: File[];
  imagePreviews: string[];
  website: string;
  phone: string;
  address: string;
  colors: string[];
  tagline: string;
}

export interface Campaign {
  id: string;
  context: string;
  goals: string[];
  startDate: string;
  endDate: string;
  frequency: string;
  imagePreviews: string[];
}

export enum PostStatus {
  DRAFT = 'Draft',
  SCHEDULED = 'Scheduled',
  POSTED = 'Posted',
}

export interface Post {
  id: string;
  date: Date;
  caption: string;
  image?: string; // base64 string
  video?: string; // placeholder for video URL
  status: PostStatus;
  campaignId: string;
}

// Build-time shim for environments without @types/bcryptjs installed
declare module 'bcryptjs';
