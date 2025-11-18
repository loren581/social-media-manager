// Firestore database utilities
import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  addDoc, 
  updateDoc, 
  deleteDoc, 
  query, 
  where, 
  orderBy, 
  serverTimestamp,
  Timestamp 
} from 'firebase/firestore';
import { db } from './firebase';

export interface FirebaseUser {
  id?: string;
  firebaseUid: string;
  email: string;
  displayName: string;
  approved: boolean;
  role: 'user' | 'admin' | 'super_admin';
  isAdmin: boolean;
  createdAt: Timestamp;
  approvedAt?: Timestamp;
  approvedBy?: string;
}

export interface BrandIdentity {
  id?: string;
  firebaseUid: string;
  description: string;
  industry: string;
  tone: string;
  style: string;
  values: string;
  website: string;
  phone: string;
  address: string;
  tagline: string;
  colors: string[];
  logoUrl: string;
  imagePreviews: string[];
  updatedAt: Timestamp;
}

export interface AdminUser {
  id?: string;
  firebaseUid: string;
  email: string;
  role: 'admin' | 'super_admin';
  isSuperAdmin: boolean;
  createdAt: Timestamp;
  createdBy?: string;
}

// Collections
const USERS_COLLECTION = 'users';
const ADMINS_COLLECTION = 'admins';
const BRAND_COLLECTION = 'brand_identities';

// User operations
export async function createUser(userData: Omit<FirebaseUser, 'id' | 'createdAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, USERS_COLLECTION), {
    ...userData,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getUserByFirebaseUid(firebaseUid: string): Promise<FirebaseUser | null> {
  const q = query(collection(db, USERS_COLLECTION), where('firebaseUid', '==', firebaseUid));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) return null;
  
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...doc.data() } as FirebaseUser;
}

export async function getUserByEmail(email: string): Promise<FirebaseUser | null> {
  const q = query(collection(db, USERS_COLLECTION), where('email', '==', email));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) return null;
  
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...doc.data() } as FirebaseUser;
}

export async function updateUser(userId: string, updates: Partial<FirebaseUser>): Promise<void> {
  const userRef = doc(db, USERS_COLLECTION, userId);
  await updateDoc(userRef, updates);
}

export async function getAllUsers(): Promise<FirebaseUser[]> {
  try {
    // Simple query without orderBy to avoid index requirements
    const q = query(collection(db, USERS_COLLECTION));
    const querySnapshot = await getDocs(q);
    
    // Sort in memory to avoid index requirement
    return querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as FirebaseUser)
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis()); // Sort by createdAt desc
  } catch (error: any) {
    console.error('Error getting users:', error);
    // If collection doesn't exist or other error, return empty array
    return [];
  }
}

// Admin operations
export async function createAdmin(adminData: Omit<AdminUser, 'id' | 'createdAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, ADMINS_COLLECTION), {
    ...adminData,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getAdminByFirebaseUid(firebaseUid: string): Promise<AdminUser | null> {
  const q = query(collection(db, ADMINS_COLLECTION), where('firebaseUid', '==', firebaseUid));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) return null;
  
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...doc.data() } as AdminUser;
}

export async function getAllAdmins(): Promise<AdminUser[]> {
  try {
    // Simple query without orderBy to avoid compound index requirements
    const q = query(collection(db, ADMINS_COLLECTION));
    const querySnapshot = await getDocs(q);
    
    // Sort in memory to avoid compound index requirement
    return querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as AdminUser)
      .sort((a, b) => {
        // Sort by isSuperAdmin desc, then createdAt asc
        if (a.isSuperAdmin !== b.isSuperAdmin) {
          return b.isSuperAdmin ? 1 : -1;
        }
        return a.createdAt.toMillis() - b.createdAt.toMillis();
      });
  } catch (error: any) {
    console.error('Error getting admins:', error);
    // If collection doesn't exist or other error, return empty array
    return [];
  }
}

export async function getAdminCount(): Promise<number> {
  try {
    const querySnapshot = await getDocs(collection(db, ADMINS_COLLECTION));
    return querySnapshot.size;
  } catch (error: any) {
    console.error('Error getting admin count:', error);
    // If collection doesn't exist, return 0
    return 0;
  }
}

export async function updateAdmin(adminId: string, updates: Partial<AdminUser>): Promise<void> {
  const adminRef = doc(db, ADMINS_COLLECTION, adminId);
  await updateDoc(adminRef, updates);
}

export async function deleteAdmin(adminId: string): Promise<void> {
  const adminRef = doc(db, ADMINS_COLLECTION, adminId);
  await deleteDoc(adminRef);
}

// Brand operations
export async function saveBrandIdentity(brandData: Omit<BrandIdentity, 'id' | 'updatedAt'>): Promise<string> {
  const q = query(collection(db, BRAND_COLLECTION), where('firebaseUid', '==', brandData.firebaseUid));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) {
    // Create new brand identity
    const docRef = await addDoc(collection(db, BRAND_COLLECTION), {
      ...brandData,
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } else {
    // Update existing brand identity
    const docId = querySnapshot.docs[0].id;
    const brandRef = doc(db, BRAND_COLLECTION, docId);
    await updateDoc(brandRef, {
      ...brandData,
      updatedAt: serverTimestamp(),
    });
    return docId;
  }
}

export async function getBrandIdentity(firebaseUid: string): Promise<BrandIdentity | null> {
  const q = query(collection(db, BRAND_COLLECTION), where('firebaseUid', '==', firebaseUid));
  const querySnapshot = await getDocs(q);
  
  if (querySnapshot.empty) return null;
  
  const doc = querySnapshot.docs[0];
  return { id: doc.id, ...doc.data() } as BrandIdentity;
}

// Campaign operations
const CAMPAIGNS_COLLECTION = 'campaigns';

export interface Campaign {
  id?: string;
  firebaseUid: string;
  context: string;
  goals: string[];
  startDate: string;
  endDate: string;
  frequency: string;
  createdAt: Timestamp;
}

export async function saveCampaign(campaignData: Omit<Campaign, 'id' | 'createdAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, CAMPAIGNS_COLLECTION), {
    ...campaignData,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getCampaignsByUser(firebaseUid: string): Promise<Campaign[]> {
  try {
    // Simple query to avoid compound index requirements
    const q = query(
      collection(db, CAMPAIGNS_COLLECTION),
      where('firebaseUid', '==', firebaseUid)
    );
    const querySnapshot = await getDocs(q);
    
    // Sort in memory to avoid compound index requirement
    const campaigns = querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as Campaign)
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis()); // Sort by createdAt desc
    
    return campaigns;
  } catch (error: any) {
    console.error('Error getting campaigns:', error);
    return [];
  }
}

// Post operations
const POSTS_COLLECTION = 'posts';

export interface Post {
  id?: string;
  firebaseUid: string;
  campaignId?: string;
  date: Timestamp;
  caption?: string;
  imageUrl?: string;
  status: string;
  createdAt: Timestamp;
}

export async function savePost(postData: Omit<Post, 'id' | 'createdAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, POSTS_COLLECTION), {
    ...postData,
    createdAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getPostsByUser(firebaseUid: string): Promise<Post[]> {
  try {
    // Simple query to avoid compound index requirements
    const q = query(
      collection(db, POSTS_COLLECTION),
      where('firebaseUid', '==', firebaseUid)
    );
    const querySnapshot = await getDocs(q);
    
    // Sort in memory to avoid compound index requirement
    const posts = querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as Post)
      .sort((a, b) => a.date.toMillis() - b.date.toMillis()); // Sort by date asc
    
    return posts;
  } catch (error: any) {
    console.error('Error getting posts:', error);
    return [];
  }
}

export async function updatePost(postId: string, updates: Partial<Post>): Promise<void> {
  const postRef = doc(db, POSTS_COLLECTION, postId);
  await updateDoc(postRef, updates);
}

export async function deletePost(postId: string): Promise<void> {
  const postRef = doc(db, POSTS_COLLECTION, postId);
  await deleteDoc(postRef);
}

export async function deleteCampaign(campaignId: string): Promise<void> {
  // Delete the campaign
  const campaignRef = doc(db, CAMPAIGNS_COLLECTION, campaignId);
  await deleteDoc(campaignRef);
}

export async function deletePostsByCampaign(campaignId: string): Promise<number> {
  try {
    // Get all posts for this campaign
    const q = query(
      collection(db, POSTS_COLLECTION),
      where('campaignId', '==', campaignId)
    );
    const querySnapshot = await getDocs(q);
    
    // Delete each post
    const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    
    return querySnapshot.docs.length;
  } catch (error: any) {
    console.error('Error deleting posts by campaign:', error);
    return 0;
  }
}

export async function deleteScheduledPostsByCampaign(campaignId: string): Promise<number> {
  try {
    // Get all scheduled posts for this campaign
    const q = query(
      collection(db, SCHEDULED_POSTS_COLLECTION),
      where('campaignId', '==', campaignId)
    );
    const querySnapshot = await getDocs(q);
    
    // Delete each scheduled post
    const deletePromises = querySnapshot.docs.map(doc => deleteDoc(doc.ref));
    await Promise.all(deletePromises);
    
    return querySnapshot.docs.length;
  } catch (error: any) {
    console.error('Error deleting scheduled posts by campaign:', error);
    return 0;
  }
}

export async function deleteScheduledPost(postId: string): Promise<void> {
  const postRef = doc(db, SCHEDULED_POSTS_COLLECTION, postId);
  await deleteDoc(postRef);
}

// Instagram Account operations
const IG_ACCOUNTS_COLLECTION = 'ig_accounts';
const SCHEDULED_POSTS_COLLECTION = 'scheduled_posts';

export interface IGAccount {
  id?: string;
  uid: string;
  igUserId: string;
  username: string;
  accountType: string;
  mediaCount: number;
  token: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt?: Timestamp;
}

export interface ScheduledPost {
  id?: string;
  uid: string;
  igAccountId: string;
  kind: 'image' | 'video' | 'reel' | 'carousel';
  caption: string;
  media: string[]; // Cloudinary URLs or Firebase Storage paths
  scheduledAtUTC: Timestamp;
  status: 'queued' | 'running' | 'done' | 'failed' | 'processing';
  attempts: number;
  lastError?: string;
  publishedMediaId?: string;
  containerId?: string;
  lockedAt?: Timestamp;
  campaignId?: string; // Optional reference to campaign that generated this post
  source?: 'manual' | 'campaign' | 'calendar'; // Track where the post came from
  publishedAt?: Timestamp;
  processingStartedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Instagram Account operations
export async function saveIGAccount(accountData: Omit<IGAccount, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  try {
    // Get all accounts for this user and filter in memory to avoid compound index
    const q = query(
      collection(db, IG_ACCOUNTS_COLLECTION),
      where('uid', '==', accountData.uid)
    );
    
    const querySnapshot = await getDocs(q);
    
    // Filter for matching igUserId in memory
    const existingAccount = querySnapshot.docs.find(doc => {
      const data = doc.data();
      return data.igUserId === accountData.igUserId;
    });
    
    if (!existingAccount) {
      // Create new account
      const docRef = await addDoc(collection(db, IG_ACCOUNTS_COLLECTION), {
        ...accountData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      return docRef.id;
    } else {
      // Update existing account with new token and info
      const docId = existingAccount.id;
      const accountRef = doc(db, IG_ACCOUNTS_COLLECTION, docId);
      await updateDoc(accountRef, {
        ...accountData,
        updatedAt: serverTimestamp(),
      });
      return docId;
    }
  } catch (error) {
    console.error('Error in saveIGAccount:', error);
    throw error;
  }
}

export async function getIGAccountsByUser(uid: string): Promise<IGAccount[]> {
  try {
    // Simplified query - just filter by uid, then filter active accounts in memory
    const q = query(
      collection(db, IG_ACCOUNTS_COLLECTION),
      where('uid', '==', uid)
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as IGAccount)
      .filter(account => account.isActive)
      .sort((a, b) => b.createdAt.toMillis() - a.createdAt.toMillis());
  } catch (error: any) {
    console.error('Error getting IG accounts:', error);
    return [];
  }
}

export async function getIGAccountById(accountId: string): Promise<IGAccount | null> {
  try {
    const docRef = doc(db, IG_ACCOUNTS_COLLECTION, accountId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) return null;
    
    return { id: docSnap.id, ...docSnap.data() } as IGAccount;
  } catch (error: any) {
    console.error('Error getting IG account:', error);
    return null;
  }
}

export async function getIGAccountByUserId(igUserId: string): Promise<IGAccount | null> {
  try {
    // Get all documents and filter in memory - no indexes needed
    const querySnapshot = await getDocs(collection(db, IG_ACCOUNTS_COLLECTION));
    
    // Filter for matching igUserId and active accounts in memory
    const matchingAccounts = querySnapshot.docs
      .map(doc => ({ id: doc.id, ...doc.data() } as IGAccount))
      .filter(account => account.igUserId === igUserId && account.isActive);
    
    if (matchingAccounts.length === 0) return null;
    
    // Return the first matching account
    return matchingAccounts[0];
  } catch (error: any) {
    console.error('Error getting IG account by user ID:', error);
    return null;
  }
}

export async function updateIGAccount(accountId: string, updates: Partial<IGAccount>): Promise<void> {
  const accountRef = doc(db, IG_ACCOUNTS_COLLECTION, accountId);
  await updateDoc(accountRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

// Scheduled Post operations
export async function createScheduledPost(postData: Omit<ScheduledPost, 'id' | 'createdAt' | 'updatedAt'>): Promise<string> {
  const docRef = await addDoc(collection(db, SCHEDULED_POSTS_COLLECTION), {
    ...postData,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return docRef.id;
}

export async function getQueuedPosts(limit: number = 10): Promise<ScheduledPost[]> {
  try {
    const now = new Date();
    // Simple query without compound indexes - filter by status only
    const q = query(
      collection(db, SCHEDULED_POSTS_COLLECTION),
      where('status', '==', 'queued')
    );
    const querySnapshot = await getDocs(q);
    
    // Filter and sort in memory to avoid compound index requirement
    const posts = querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as ScheduledPost)
      .filter(post => post.scheduledAtUTC.toDate() <= now) // Filter by time in memory
      .sort((a, b) => a.scheduledAtUTC.toMillis() - b.scheduledAtUTC.toMillis()) // Sort by scheduled time
      .slice(0, limit); // Limit results

    return posts;
  } catch (error: any) {
    console.error('Error getting queued posts:', error);
    return [];
  }
}

export async function updateScheduledPost(postId: string, updates: Partial<ScheduledPost>): Promise<void> {
  const postRef = doc(db, SCHEDULED_POSTS_COLLECTION, postId);
  await updateDoc(postRef, {
    ...updates,
    updatedAt: serverTimestamp(),
  });
}

export async function getScheduledPostsByUser(uid: string): Promise<ScheduledPost[]> {
  try {
    // Simplified query - just filter by uid, then sort in memory
    const q = query(
      collection(db, SCHEDULED_POSTS_COLLECTION),
      where('uid', '==', uid)
    );
    const querySnapshot = await getDocs(q);
    
    return querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as ScheduledPost)
      .sort((a, b) => b.scheduledAtUTC.toMillis() - a.scheduledAtUTC.toMillis());
  } catch (error: any) {
    console.error('Error getting scheduled posts:', error);
    return [];
  }
}

// Helper functions
export function timestampToDate(timestamp: Timestamp): Date {
  return timestamp.toDate();
}

export function formatDate(timestamp: Timestamp): string {
  return timestamp.toDate().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

// Additional query functions for monitoring
export async function getRunningPosts(limit: number = 10): Promise<ScheduledPost[]> {
  try {
    // Simple query without compound indexes
    const q = query(
      collection(db, SCHEDULED_POSTS_COLLECTION),
      where('status', '==', 'running')
    );
    const querySnapshot = await getDocs(q);
    
    // Sort in memory to avoid compound index requirement
    const posts = querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as ScheduledPost)
      .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis()) // Sort by updated time desc
      .slice(0, limit); // Limit results

    return posts;
  } catch (error: any) {
    console.error('Error getting running posts:', error);
    return [];
  }
}

export async function getScheduledPostsByStatus(status: string, limit: number = 50): Promise<ScheduledPost[]> {
  try {
    const q = query(
      collection(db, SCHEDULED_POSTS_COLLECTION),
      where('status', '==', status)
    );
    const querySnapshot = await getDocs(q);
    
    const posts = querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as ScheduledPost)
      .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis()) // Sort by updated time desc
      .slice(0, limit); // Limit results

    return posts;
  } catch (error: any) {
    console.error('Error getting posts by status:', error);
    return [];
  }
}

export async function getRecentPosts(limit: number = 20, hoursBack: number = 24): Promise<ScheduledPost[]> {
  try {
    const cutoffTime = new Date(Date.now() - (hoursBack * 60 * 60 * 1000));
    
    // Get all posts and filter/sort in memory to avoid compound indexes
    const q = query(collection(db, SCHEDULED_POSTS_COLLECTION));
    const querySnapshot = await getDocs(q);
    
    const posts = querySnapshot.docs
      .map(doc => ({
        id: doc.id,
        ...doc.data()
      }) as ScheduledPost)
      .filter(post => post.updatedAt.toDate() >= cutoffTime) // Filter by time in memory
      .sort((a, b) => b.updatedAt.toMillis() - a.updatedAt.toMillis()) // Sort by updated time desc
      .slice(0, limit); // Limit results

    return posts;
  } catch (error: any) {
    console.error('Error getting recent posts:', error);
    return [];
  }
}