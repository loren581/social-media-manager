// Instagram Login API utilities (graph.instagram.com endpoints)
export interface InstagramUser {
  id: string;
  username: string;
  account_type: 'BUSINESS' | 'CREATOR';
  media_count: number;
}

export interface InstagramMedia {
  id: string;
  media_type: 'IMAGE' | 'VIDEO' | 'CAROUSEL_ALBUM';
  media_url?: string;
  permalink: string;
  timestamp: string;
  caption?: string;
}

export interface InstagramContainer {
  id: string;
}

export interface InstagramPublishResponse {
  id: string;
}

const INSTAGRAM_API_BASE = 'https://graph.instagram.com';

export class InstagramLoginAPI {
  private accessToken: string;

  constructor(accessToken: string) {
    this.accessToken = accessToken;
  }

  // Get user info
  async getUser(): Promise<InstagramUser> {
    const response = await fetch(
      `${INSTAGRAM_API_BASE}/me?fields=id,username,account_type,media_count&access_token=${this.accessToken}`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Get user failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // Get user media
  async getUserMedia(limit: number = 25): Promise<InstagramMedia[]> {
    const response = await fetch(
      `${INSTAGRAM_API_BASE}/me/media?fields=id,media_type,media_url,permalink,timestamp,caption&limit=${limit}&access_token=${this.accessToken}`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Get media failed: ${error.error?.message || response.statusText}`);
    }

    const data = await response.json();
    return data.data || [];
  }

  // Create media container
  async createContainer(payload: {
    image_url?: string;
    video_url?: string;
    caption?: string;
    media_type?: 'VIDEO' | 'REELS' | 'IMAGE'; // Explicitly specify media type
    children?: string[]; // For carousel
  }): Promise<InstagramContainer> {
    // Filter out undefined values
    const cleanPayload = Object.fromEntries(
      Object.entries(payload).filter(([_, value]) => value !== undefined)
    );
    
    const params = new URLSearchParams({
      access_token: this.accessToken,
      ...cleanPayload,
    });

    const response = await fetch(`${INSTAGRAM_API_BASE}/me/media`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params.toString(),
    });

    if (!response.ok) {
      const error = await response.json();
      console.error('Instagram API Error Details:', JSON.stringify(error, null, 2));
      console.error('Request payload was:', JSON.stringify(payload, null, 2));
      throw new Error(`Container creation failed: ${error.error?.message || error.message || response.statusText}`);
    }

    return response.json();
  }

  // Check container status (for video processing)
  async getContainerStatus(containerId: string): Promise<{
    id: string;
    status_code?: 'IN_PROGRESS' | 'FINISHED' | 'ERROR';
  }> {
    const response = await fetch(
      `${INSTAGRAM_API_BASE}/${containerId}?fields=id,status_code&access_token=${this.accessToken}`
    );

    if (!response.ok) {
      const error = await response.json();
      throw new Error(`Container status check failed: ${error.error?.message || response.statusText}`);
    }

    return response.json();
  }

  // Publish container
  async publishContainer(containerId: string): Promise<InstagramPublishResponse> {
    const params = new URLSearchParams({
      access_token: this.accessToken,
      creation_id: containerId,
    });

    const response = await fetch(`${INSTAGRAM_API_BASE}/me/media_publish`, {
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

  // Test publishing capabilities
  async testPublishCapabilities(): Promise<{
    canPublish: boolean;
    accountType: string;
    mediaCount: number;
    error?: string;
  }> {
    try {
      const user = await this.getUser();
      
      // Check if account type supports publishing
      const canPublish = user.account_type === 'BUSINESS' || user.account_type === 'CREATOR';
      
      return {
        canPublish,
        accountType: user.account_type,
        mediaCount: user.media_count,
      };
    } catch (error: any) {
      return {
        canPublish: false,
        accountType: 'unknown',
        mediaCount: 0,
        error: error.message,
      };
    }
  }
}