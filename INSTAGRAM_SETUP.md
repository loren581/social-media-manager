# Instagram Scheduling Setup

This document describes the Instagram post scheduling system integrated with the existing Firebase/Firestore application.

## Architecture Overview

- **Backend**: Next.js API routes (adapted from Netlify Functions requirement)
- **Auth**: Firebase Auth (already implemented)
- **Database**: Firestore (already implemented)
- **Storage**: Cloudinary (existing) for media assets
- **Instagram**: Meta App (Instagram Graph API)
- **Scheduling**: Requires external cron service or Vercel Cron

## Environment Variables

Add these to your `.env.local` file:

```bash
# Meta/Facebook App Configuration
META_APP_ID=your_meta_app_id
META_APP_SECRET=your_meta_app_secret
OAUTH_REDIRECT_URI=https://yourdomain.com/api/instagram/auth-callback

# Worker Security
WORKER_SECRET=your_secure_random_string

# Firebase (already configured)
NEXT_PUBLIC_FIREBASE_API_KEY=...
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=...
# ... other Firebase config
```

## Meta App Setup

1. **Create Meta App**:
   - Go to [Meta for Developers](https://developers.facebook.com/)
   - Create a new app with "Business" type
   - Add Instagram Basic Display and Instagram Graph API products

2. **Configure OAuth**:
   - In App Settings → Basic: Add your domain
   - In Instagram Graph API → Settings: Add redirect URI: `https://yourdomain.com/api/instagram/auth-callback`

3. **Permissions Required**:
   - `instagram_basic`
   - `instagram_content_publish`
   - `pages_show_list`
   - `pages_read_engagement`

## Firestore Collections

The system adds these collections to your existing Firestore:

### `ig_accounts/{id}`
```typescript
{
  uid: string;           // Firebase user ID
  igUserId: string;      // Instagram Business Account ID
  fbPageId: string;      // Facebook Page ID
  pageName: string;      // Page display name
  userAccessToken: string; // Long-lived token (~60 days)
  tokenExpiresAt: Timestamp;
  lastRefreshedAt: Timestamp;
  createdAt: Timestamp;
  isActive: boolean;
}
```

### `scheduled_posts/{id}`
```typescript
{
  uid: string;           // Firebase user ID
  igAccountId: string;   // Reference to ig_accounts
  kind: 'image' | 'video' | 'reel' | 'carousel';
  caption: string;
  media: string[];       // Array of Cloudinary/media URLs
  scheduledAtUTC: Timestamp;
  status: 'queued' | 'running' | 'done' | 'failed';
  attempts: number;
  lastError?: string;
  publishedMediaId?: string;
  containerId?: string;
  lockedAt?: Timestamp;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}
```

## API Endpoints

### Authentication Flow

#### `POST /api/instagram/auth-start`
Initiates OAuth flow.

**Request:**
```json
{
  "firebaseUid": "user_firebase_uid"
}
```

**Response:**
```json
{
  "oauthUrl": "https://www.facebook.com/v18.0/dialog/oauth?..."
}
```

#### `GET /api/instagram/auth-callback`
Handles OAuth callback (automatic redirect from Meta).

**Query Parameters:**
- `code`: Authorization code from Meta
- `state`: Base64 encoded user data

**Redirects to:**
- Success: `/dashboard/settings?success=instagram_connected&accounts=...`
- Error: `/dashboard/settings?error=...`

### Post Management

#### `POST /api/instagram/schedule`
Schedules a new Instagram post.

**Request:**
```json
{
  "firebaseUid": "user_firebase_uid",
  "igAccountId": "instagram_account_id",
  "kind": "image",
  "caption": "Your post caption #hashtags",
  "media": ["https://res.cloudinary.com/your-cloud/image/upload/..."],
  "scheduledAtUTC": "2024-12-25T15:30:00.000Z"
}
```

**Response:**
```json
{
  "success": true,
  "postId": "scheduled_post_id",
  "message": "Post scheduled successfully"
}
```

#### `POST /api/instagram/accounts`
Gets user's Instagram accounts and scheduled posts.

**Request:**
```json
{
  "firebaseUid": "user_firebase_uid"
}
```

**Response:**
```json
{
  "accounts": [{
    "id": "account_id",
    "pageName": "Business Page Name",
    "igUserId": "instagram_user_id",
    "isActive": true,
    "tokenExpiresAt": "2024-12-25T15:30:00.000Z",
    "totalScheduled": 10,
    "queuedPosts": 3,
    "publishedPosts": 6,
    "failedPosts": 1
  }],
  "scheduledPosts": [{
    "id": "post_id",
    "igAccountId": "account_id",
    "kind": "image",
    "caption": "Post caption...",
    "mediaCount": 1,
    "scheduledAt": "2024-12-25T15:30:00.000Z",
    "status": "queued",
    "attempts": 0
  }]
}
```

### Worker (Publishing)

#### `POST /api/instagram/worker`
Processes queued posts (should be called by cron job).

**Headers:**
```
Authorization: Bearer YOUR_WORKER_SECRET
```

**Response:**
```json
{
  "message": "Worker completed",
  "processed": 3,
  "results": [{
    "postId": "post_id",
    "status": "published",
    "publishedMediaId": "instagram_media_id"
  }]
}
```

## Scheduling the Worker

The worker endpoint needs to be called regularly to process queued posts. Options:

### Option 1: Vercel Cron Jobs
Add to `vercel.json`:
```json
{
  "crons": [{
    "path": "/api/instagram/worker",
    "schedule": "* * * * *"
  }]
}
```

### Option 2: External Cron Service
Use services like:
- GitHub Actions (with scheduled workflows)
- Cron-job.org
- EasyCron
- Your own server with cron

Example cURL command:
```bash
curl -X POST https://yourdomain.com/api/instagram/worker \
  -H "Authorization: Bearer your_worker_secret" \
  -H "Content-Type: application/json"
```

## Rate Limits & Constraints

### Instagram API Limits
- **25 published posts per Instagram account per 24 hours**
- Video processing can take up to 5 minutes
- Long-lived tokens expire after ~60 days (auto-refresh when < 7 days remain)

### Media Requirements
- **Images**: JPG, PNG (max 8MB, 1:1 to 4:5 aspect ratio)
- **Videos**: MP4, MOV (max 100MB, 4:5 to 9:16 aspect ratio, 3-60 seconds)
- **Reels**: MP4, MOV (max 100MB, 9:16 aspect ratio, 15-90 seconds)
- **Carousel**: 2-10 images/videos

### Error Handling
- **Automatic retries**: Up to 3 attempts with exponential backoff
- **Token refresh**: Automatic when < 7 days remaining
- **Account deactivation**: On permanent OAuth errors (user needs to reconnect)

## Security Notes

- **Never expose Meta tokens to frontend**
- **Worker endpoint requires secret authorization**
- **All times stored in UTC**
- **Media URLs should use HTTPS**
- **Validate media types/dimensions server-side**

## Testing

### Test OAuth Flow
1. Call `/api/instagram/auth-start` with valid Firebase UID
2. Follow the returned OAuth URL
3. Complete Meta authorization
4. Verify accounts appear in `/api/instagram/accounts`

### Test Scheduling
```bash
curl -X POST https://yourdomain.com/api/instagram/schedule \
  -H "Content-Type: application/json" \
  -d '{
    "firebaseUid": "your_firebase_uid",
    "igAccountId": "your_ig_account_id",
    "kind": "image",
    "caption": "Test post from API",
    "media": ["https://picsum.photos/1080/1080"],
    "scheduledAtUTC": "2024-12-25T15:30:00.000Z"
  }'
```

### Test Worker
```bash
curl -X POST https://yourdomain.com/api/instagram/worker \
  -H "Authorization: Bearer your_worker_secret"
```

## Troubleshooting

### Common Issues

1. **"Meta configuration missing"**
   - Check META_APP_ID and META_APP_SECRET in environment

2. **"No Instagram accounts found"**
   - User's Facebook Page needs an Instagram Business Account connected
   - Page must have appropriate permissions

3. **"Account needs re-authorization"**
   - Token expired or permissions revoked
   - User needs to reconnect via OAuth flow

4. **"Rate limit exceeded"**
   - Instagram allows max 25 posts per account per 24 hours
   - Implement rate limiting in your UI

5. **Video processing timeout**
   - Large videos take time to process
   - Consider smaller file sizes or longer timeouts

### Debug Mode
Set `NODE_ENV=development` to see detailed error messages in API responses.

## Next Steps

1. **Set up Meta App** with required permissions
2. **Configure environment variables**
3. **Set up worker scheduling** (Vercel Cron or external service)
4. **Build Instagram management UI** in the dashboard
5. **Test with a real Instagram Business account**

## Integration with Existing App

The Instagram functionality integrates seamlessly with your existing Firebase Auth and Firestore setup. Users must be authenticated via Firebase before connecting Instagram accounts. All Instagram data is associated with the user's Firebase UID.