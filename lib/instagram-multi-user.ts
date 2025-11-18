// Multi-user Instagram management
import { InstagramLoginAPI } from './instagram-api';
import { MetaAPI } from './meta';
import { getIGAccountById } from './firestore';

export class InstagramMultiUserAPI {
  private metaAppId: string;
  private metaAppSecret: string;
  private adminInstagramAPI?: InstagramLoginAPI;

  constructor(metaAppId: string, metaAppSecret: string) {
    this.metaAppId = metaAppId;
    this.metaAppSecret = metaAppSecret;
    
    // Admin Instagram Login API (for your direct account)
    const adminToken = process.env.INSTAGRAM_ACCESS_TOKEN;
    if (adminToken) {
      this.adminInstagramAPI = new InstagramLoginAPI(adminToken);
    }
  }

  // For admin posts (using Instagram Login API)
  async publishAsAdmin(payload: {
    image_url?: string;
    video_url?: string;
    caption?: string;
  }) {
    if (!this.adminInstagramAPI) {
      throw new Error('Admin Instagram API not configured');
    }

    const container = await this.adminInstagramAPI.createContainer(payload);
    return await this.adminInstagramAPI.publishContainer(container.id);
  }

  // For user posts (using Facebook Graph API via stored tokens)
  async publishAsUser(igAccountId: string, payload: {
    image_url?: string;
    video_url?: string;
    caption?: string;
    media_type?: 'REELS';
  }) {
    // Get user's Instagram account data
    const igAccount = await getIGAccountById(igAccountId);
    if (!igAccount) {
      throw new Error('Instagram account not found');
    }

    if (!igAccount.isActive) {
      throw new Error('Instagram account is inactive');
    }

    // Use Facebook Graph API for user accounts
    const metaAPI = new MetaAPI(this.metaAppId, this.metaAppSecret);
    
    // Create container using user's token
    const container = await metaAPI.createContainer(
      igAccount.igUserId,
      payload,
      igAccount.userAccessToken
    );

    // Publish container
    return await metaAPI.publishContainer(
      igAccount.igUserId,
      container.id,
      igAccount.userAccessToken
    );
  }

  // Test which API to use for a given account
  async getAccountType(igAccountId: string): Promise<'admin' | 'user'> {
    if (igAccountId === 'admin' || !igAccountId) {
      return 'admin'; // Use Instagram Login API
    }
    
    // Check if this is a user's connected account
    const igAccount = await getIGAccountById(igAccountId);
    return igAccount ? 'user' : 'admin';
  }
}

// Singleton instance
let multiUserAPI: InstagramMultiUserAPI | null = null;

export function getMultiUserInstagramAPI(): InstagramMultiUserAPI {
  if (!multiUserAPI) {
    const metaAppId = process.env.META_APP_ID;
    const metaAppSecret = process.env.META_APP_SECRET;
    
    if (!metaAppId || !metaAppSecret) {
      throw new Error('Meta App credentials not configured');
    }
    
    multiUserAPI = new InstagramMultiUserAPI(metaAppId, metaAppSecret);
  }
  
  return multiUserAPI;
}