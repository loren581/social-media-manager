import React, { createContext, useContext, useState, ReactNode, useEffect } from 'react';
import { BrandIdentity, Post, Campaign } from '../types';
import { onAuthStateChange } from '../lib/auth';

interface AppContextType {
  currentUserId: string | null;
  brandIdentity: BrandIdentity;
  setBrandIdentity: React.Dispatch<React.SetStateAction<BrandIdentity>>;
  posts: Post[];
  addPost: (post: Omit<Post, 'id'>) => void;
  updatePost: (updatedPost: Post) => void;
  campaigns: Campaign[];
  addCampaign: (campaign: Campaign) => void;
  updateCampaign: (updatedCampaign: Campaign) => void;
  isLoading: boolean;
  setIsLoading: (loading: boolean) => void;
}

const AppContext = createContext<AppContextType | undefined>(undefined);

const initialBrandIdentity: BrandIdentity = {
  description: '',
  industry: '',
  tone: 'Friendly',
  style: 'Modern',
  values: '',
  logo: null,
  logoPreview: '',
  images: [],
  imagePreviews: [],
  website: '',
  phone: '',
  address: '',
  colors: ['#3b82f6', '#10b981'],
  tagline: ''
};

const getInitialState = <T,>(key: string, def: T): T => {
  try {
    const s = typeof window !== 'undefined' ? localStorage.getItem(key) : null;
    if (s) {
      const parsed = JSON.parse(s);
      if (key === 'posts') {
        return (parsed as Post[]).map(p => ({ ...p, date: new Date(p.date) })) as T;
      }
      return parsed;
    }
  } catch {}
  return def;
};

export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [brandIdentity, setBrandIdentity] = useState<BrandIdentity>(initialBrandIdentity);
  const [posts, setPosts] = useState<Post[]>([]);
  const [campaigns, setCampaigns] = useState<Campaign[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  // Persist per-user in localStorage
  useEffect(() => {
    if (currentUserId === null) return;
    try { localStorage.setItem(`brandIdentity:${currentUserId}`, JSON.stringify({ ...brandIdentity, logo: null, images: [] })); } catch {}
  }, [brandIdentity, currentUserId]);
  useEffect(() => {
    if (currentUserId === null) return;
    try { localStorage.setItem(`posts:${currentUserId}`, JSON.stringify(posts)); } catch {}
  }, [posts, currentUserId]);
  useEffect(() => {
    if (currentUserId === null) return;
    try { localStorage.setItem(`campaigns:${currentUserId}`, JSON.stringify(campaigns)); } catch {}
  }, [campaigns, currentUserId]);

  // Discover current user on mount with Firebase
  useEffect(() => {
    const unsubscribe = onAuthStateChange((user) => {
      if (user && user.approved) {
        setCurrentUserId(user.uid);
      } else {
        setCurrentUserId(null);
      }
    });
    
    return unsubscribe;
  }, []);

  // When user changes, hydrate state from localStorage or server
  useEffect(() => {
    (async () => {
      if (currentUserId === null) {
        setBrandIdentity(initialBrandIdentity);
        setPosts([]);
        setCampaigns([]);
        return;
      }
      // Try localStorage first
      const bi = getInitialState<BrandIdentity>(`brandIdentity:${currentUserId}`, initialBrandIdentity);
      setBrandIdentity(bi);
      const cs = getInitialState<Campaign[]>(`campaigns:${currentUserId}`, []);
      setCampaigns(cs);
      const ps = getInitialState<Post[]>(`posts:${currentUserId}`, []);
      setPosts(ps);
      // Fetch fresh data from server
      try {
        const b = await fetch('/api/brand/get', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firebaseUid: currentUserId }),
        });
        if (b.ok) {
          const j = await b.json();
          if (j.brand) {
            const srv = j.brand;
            setBrandIdentity({
              description: srv.description || '',
              industry: srv.industry || '',
              tone: srv.tone || 'Friendly',
              style: srv.style || 'Modern',
              values: srv.values || '',
              logo: null,
              logoPreview: srv.logo_url || '',
              images: [],
              imagePreviews: Array.isArray(srv.image_previews) ? srv.image_previews : [],
              website: srv.website || '',
              phone: srv.phone || '',
              address: srv.address || '',
              colors: Array.isArray(srv.colors) ? srv.colors : [],
              tagline: srv.tagline || '',
            });
          }
        }
      } catch {}
      try {
        const c = await fetch('/api/campaigns/list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firebaseUid: currentUserId }),
        });
        if (c.ok) {
          const j = await c.json();
          const mapped: Campaign[] = (j.campaigns || []).map((row: any) => ({
            id: String(row.id),
            context: row.context || '',
            goals: Array.isArray(row.goals) ? row.goals : [],
            startDate: row.start_date || row.startDate || '',
            endDate: row.end_date || row.endDate || '',
            frequency: row.frequency || '',
            imagePreviews: Array.isArray(row.thumbnails) ? row.thumbnails : [],
          }));
          setCampaigns(mapped);
        }
      } catch {}
      // Fetch posts for calendar hydration
      try {
        const p = await fetch('/api/posts/list', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ firebaseUid: currentUserId }),
        });
        if (p.ok) {
          const j = await p.json();
          const mapped: Post[] = (j.posts || []).map((row: any) => ({
            id: String(row.id),
            date: new Date(row.date),
            caption: row.caption || '',
            image: row.image_url || undefined,
            status: (row.status as any) || 'Scheduled',
            campaignId: row.campaign_id != null ? String(row.campaign_id) : '',
          }));
          setPosts(mapped);
        }
      } catch {}
    })();
  }, [currentUserId]);

  const addPost = (post: Omit<Post, 'id'>) => {
    const newPost: Post = { ...post, id: new Date().toISOString() + Math.random() };
    setPosts(prev => [...prev, newPost]);
  };
  const updatePost = (updated: Post) => setPosts(prev => prev.map(p => p.id === updated.id ? updated : p));
  const addCampaign = (c: Campaign) => setCampaigns(prev => [...prev, c]);
  const updateCampaign = (c: Campaign) => setCampaigns(prev => prev.map(x => x.id === c.id ? c : x));

  return (
    <AppContext.Provider value={{ currentUserId, brandIdentity, setBrandIdentity, posts, addPost, updatePost, campaigns, addCampaign, updateCampaign, isLoading, setIsLoading }}>
      {children}
    </AppContext.Provider>
  );
};

export const useAppContext = (): AppContextType => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppContext must be used within an AppProvider');
  return ctx;
};
