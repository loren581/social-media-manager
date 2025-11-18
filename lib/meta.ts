// Instagram Graph API utilities
export interface MetaTokenResponse {
  access_token: string;
  token_type: 'bearer';
  expires_in?: number;
}

export interface MetaLongLivedTokenResponse {
  access_token: string;
  token_type: 'bearer';
  expires_in: number;
}

export interface MetaPage {
  id: string;
  name: string;
  access_token: string;
  instagram_business_account?: {
    id: string;
  };
}

export interface MetaPagesResponse {
  data: MetaPage[];
}

export interface MetaContainerResponse {
  id: string;
}

export interface MetaContainerStatus {
  id: string;
  status_code: 'IN_PROGRESS' | 'FINISHED' | 'ERROR';
}

export interface MetaPublishResponse {
  id: string;
}

const META_API_BASE = 'https://graph.facebook.com/v18.0';

export class MetaAPI {
  private appId: string;
  private appSecret: string;

  constructor(appId: string, appSecret: string) {
    this.appId = appId;
    this.appSecret = appSecret;
  }

  // Exchange authorization code for short-lived token
  async exchangeCodeForToken(code: string, redirectUri: string): Promise<MetaTokenResponse> {
    const url = `${META_API_BASE}/oauth/access_token`;
    const params = new URLSearchParams({
      client_id: this.appId,
      client_secret: this.appSecret,
      redirect_uri: redirectUri,
      code,
    });

    const response = await fetch(`${url}?${params}`, { method: 'GET' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Token exchange failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // Exchange short-lived token for long-lived token (~60 days)
  async exchangeLongLived(shortToken: string): Promise<MetaLongLivedTokenResponse> {
    const url = `${META_API_BASE}/oauth/access_token`;
    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: this.appId,
      client_secret: this.appSecret,
      fb_exchange_token: shortToken,
    });

    const response = await fetch(`${url}?${params}`, { method: 'GET' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Long-lived token exchange failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // Refresh long-lived token
  async refreshLongLived(token: string): Promise<MetaLongLivedTokenResponse> {
    const url = `${META_API_BASE}/oauth/access_token`;
    const params = new URLSearchParams({
      grant_type: 'fb_exchange_token',
      client_id: this.appId,
      client_secret: this.appSecret,
      fb_exchange_token: token,
    });

    const response = await fetch(`${url}?${params}`, { method: 'GET' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Token refresh failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // List user's Facebook Pages with Instagram Business accounts
  async listPages(userToken: string): Promise<MetaPage[]> {
    const url = `${META_API_BASE}/me/accounts`;
    const params = new URLSearchParams({
      access_token: userToken,
      fields: 'id,name,access_token,instagram_business_account{id}',
    });

    const response = await fetch(`${url}?${params}`, { method: 'GET' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Pages list failed: ${error.error?.message || response.statusText}`);
    }

    const data: MetaPagesResponse = await response.json();
    return data.data.filter(page => page.instagram_business_account);
  }

  // Create media container for Instagram post
  async createContainer(
    igUserId: string,
    payload: {
      image_url?: string;
      video_url?: string;
      caption?: string;
      media_type?: 'IMAGE' | 'VIDEO' | 'REELS';
      children?: string[]; // For carousel
    },
    userToken: string
  ): Promise<MetaContainerResponse> {
    const url = `${META_API_BASE}/${igUserId}/media`;
    
    const params = new URLSearchParams();
    params.append('access_token', userToken);
    
    // Add payload properties as strings
    Object.entries(payload).forEach(([key, value]) => {
      if (value !== undefined) {
        if (Array.isArray(value)) {
          params.append(key, value.join(','));
        } else {
          params.append(key, String(value));
        }
      }
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Container creation failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // Check container status (for video/reel processing)
  async getContainerStatus(containerId: string, userToken: string): Promise<MetaContainerStatus> {
    const url = `${META_API_BASE}/${containerId}`;
    const params = new URLSearchParams({
      access_token: userToken,
      fields: 'id,status_code',
    });

    const response = await fetch(`${url}?${params}`, { method: 'GET' });
    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Container status check failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // Publish media container
  async publishContainer(
    igUserId: string,
    containerId: string,
    userToken: string
  ): Promise<MetaPublishResponse> {
    const url = `${META_API_BASE}/${igUserId}/media_publish`;
    
    const params = new URLSearchParams({
      access_token: userToken,
      creation_id: containerId,
    });

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Container publish failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // Generate OAuth URL
  generateOAuthUrl(redirectUri: string, state?: string): string {
    const scopes = [
      'instagram_basic',
      'instagram_content_publish',
      'pages_show_list',
      'pages_read_engagement'
    ].join(',');

    const params = new URLSearchParams({
      client_id: this.appId,
      redirect_uri: redirectUri,
      scope: scopes,
      response_type: 'code',
      ...(state && { state }),
    });

    return `https://www.facebook.com/v18.0/dialog/oauth?${params}`;
  }
}