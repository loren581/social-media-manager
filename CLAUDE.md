# Claude Code Session Memory

## Project Overview
Mono Social Media - A Next.js application for Instagram scheduling and social media management with automated post execution.

## Recent Work Summary

### Video Upload Fix & Async Publishing System (FULLY OPERATIONAL)
- **Fixed**: Instagram video upload "Media ID is not available" errors
- **Implemented**: Async video publishing system to prevent 504 timeout errors
- **Created**: Background job processing for video containers (`/api/instagram/process-videos`)
- **Updated**: Video detection logic for HeyGen URLs across multiple components
- **Resolved**: Instagram API compliance by using REELS media type instead of deprecated VIDEO

### Campaign + Instagram Integration System (FULLY OPERATIONAL)
- **Completed**: Unified campaign, calendar, and Instagram scheduling system
- **Implemented**: Multi-user Instagram Login with Firebase/Firestore migration
- **Created**: Campaign-to-Instagram post queue integration with automated execution
- **Added**: Comprehensive delete functionality for posts and campaigns
- **Deployed**: Production-ready system with cross-view data consistency

## Key Components & Files

### Instagram Integration
- **`lib/instagram-api.ts`**: Instagram Login API wrapper for user info, media creation, and publishing
- **`components/dashboard/ui/InstagramLoginWidget.tsx`**: OAuth popup-based Instagram connection
- **`components/dashboard/ui/MediaUploadField.tsx`**: Cloudinary image upload with drag-drop support
- **`components/dashboard/pages/InstagramPage.tsx`**: Main Instagram management dashboard with delete functionality
- **`components/dashboard/pages/CalendarPage.tsx`**: Calendar view showing scheduled Instagram posts with campaign info
- **`components/dashboard/pages/CampaignsPage.tsx`**: Campaign management with Instagram scheduling integration

### API Endpoints
- **`/api/instagram/oauth-url.ts`**: Generates Instagram OAuth URLs
- **`/api/instagram/oauth-callback.ts`**: Handles OAuth callback with popup messaging
- **`/api/instagram/exchange-token.ts`**: Exchanges authorization codes for access tokens
- **`/api/instagram/schedule.ts`**: Multi-user post scheduling with :00/:30 minute constraints + async video handling
- **`/api/instagram/process-videos.ts`**: Background job for processing video containers when ready
- **`/api/instagram/accounts.ts`**: Load/save Instagram accounts to Firestore with campaign data
- **`/api/instagram/default-account.ts`**: Get user's default Instagram account
- **`/api/instagram/worker.ts`**: Processes scheduled posts for publication
- **`/api/instagram/status.ts`**: Queue monitoring and health checks
- **`/api/posts/bulk.ts`**: Save campaign posts to both posts and scheduled_posts collections
- **`/api/posts/delete.ts`**: Delete individual posts or scheduled posts
- **`/api/campaigns/list.ts`**: List campaigns with post counts
- **`/api/campaigns/delete.ts`**: Delete campaigns with cascade delete for associated posts

### Database (Firestore)
- **`lib/firestore.ts`**: Complete Firestore operations with zero compound indexes:
  - Users, Admins, Brand identities
  - Instagram accounts with token persistence and default account logic
  - Scheduled posts with campaign tracking, video processing status, and delete functions
  - Campaigns with cascade delete functionality  
  - Posts with campaign association and bulk operations
  - All queries use in-memory filtering to avoid compound index requirements
  - **New**: `getScheduledPostsByStatus()` for video processing queue management

## Configuration

### Meta App Credentials
- **App ID**: `1815521856513240` 
- **App Secret**: `1bcfb3356f50e2927ea75e28f89f956c`
- **App Name**: "Mono Social Media-IG"
- **Redirect URI**: Uses ngrok tunnel for localhost development

### Environment Variables
```
META_APP_ID=1815521856513240
META_APP_SECRET=1bcfb3356f50e2927ea75e28f89f956c
OAUTH_REDIRECT_URI=https://anna-social-media.netlify.app/api/instagram/oauth-callback
WORKER_SECRET=sk_live_worker_secure_key_2024_instagram_scheduler
```

### GitHub Actions Configuration
- **Repository Secrets**:
  - `SITE_URL=https://anna-social-media.netlify.app`
  - `WORKER_SECRET=sk_live_worker_secure_key_2024_instagram_scheduler`

## Features Implemented

### Campaign + Instagram Integration
- ✅ **Unified campaign system** with Instagram post generation
- ✅ **Calendar view** showing all scheduled Instagram posts
- ✅ **Cross-page navigation** between Campaign → Instagram and Calendar → Instagram
- ✅ **Default Instagram account** handling with automatic selection
- ✅ **Campaign post tracking** with source identification (manual/campaign/calendar)
- ✅ **Bulk post generation** from campaigns directly to Instagram queue

### Delete Functionality
- ✅ **Individual post deletion** from Instagram UI and Calendar view
- ✅ **Campaign deletion** with cascade delete for all associated posts
- ✅ **Confirmation dialogs** preventing accidental deletions
- ✅ **Real-time UI updates** after deletions
- ✅ **Data consistency** across posts and scheduled_posts collections

### Instagram Account Management
- ✅ Multi-user Instagram account connections
- ✅ Token persistence across page refreshes
- ✅ **Default account selection** with manual override capability
- ✅ Account disconnection with Firestore updates
- ✅ Support for Business and Creator accounts
- ✅ **Account status indicators** and management buttons

### Post Scheduling & Management
- ✅ Immediate posting ("Post Now" button)
- ✅ Future scheduling with database storage
- ✅ **Time constraints: Posts limited to :00 or :30 minutes only**
- ✅ Media upload via Cloudinary integration
- ✅ Post status tracking (queued, running, done, failed)
- ✅ **Campaign association display** in all views
- ✅ Form validation for required fields
- ✅ **Automated execution via GitHub Actions**

### Media Management
- ✅ Drag-drop image uploads
- ✅ URL input support
- ✅ Cloudinary integration with user isolation
- ✅ Multiple media format support (images, videos)

## Automated Scheduling System

### GitHub Actions Workflows
- **`.github/workflows/scheduled-posts.yml`**: Main scheduler
  - **Schedule**: `1,31 * * * *` (runs at :01 and :31 every hour)
  - **Purpose**: Processes posts scheduled for :00 and :30
  - **Usage**: ~1,440 minutes/month
  
- **`.github/workflows/monitor-posts.yml`**: Health monitoring
  - **Schedule**: `15 3 * * *` (runs daily at 3:15 AM)
  - **Purpose**: Monitors queue health and catches stuck posts
  - **Usage**: ~30 minutes/month

- **Total GitHub Actions Usage**: ~1,470 minutes/month (under 2,000 free limit)

### Current Status: FULLY OPERATIONAL ✅

### Working Features
- ✅ Instagram OAuth connection flow
- ✅ Account persistence in Firestore  
- ✅ Immediate post publishing to Instagram
- ✅ **Automated scheduled post execution**
- ✅ Media uploads with Cloudinary
- ✅ **Cost-optimized GitHub Actions scheduling**
- ✅ **Queue monitoring and health checks**

### Recent Major Fixes
- **Video Upload System**: Completely overhauled video posting to prevent timeouts and Instagram API errors
  - Fixed "Media ID is not available" errors by implementing async processing
  - Changed VIDEO media type to REELS (Instagram deprecated VIDEO in 2025)
  - Created background job system for video container processing
  - Enhanced video detection for HeyGen URLs across all components
- **Scheduled Post Execution**: Fixed Instagram account lookup by igUserId instead of document ID
- **Firestore Indexes**: Removed ALL compound indexes, using in-memory filtering
- **GitHub Actions**: Optimized schedule to stay under free tier (1,470/2,000 minutes)
- **UI Constraints**: Limited scheduling to :00/:30 minutes with automatic validation
- **Worker Authentication**: Properly configured with WORKER_SECRET
- **Form Validation**: Fixed "Please fill in all required fields" error for uploaded media
- **Account Persistence**: Instagram tokens now save and load correctly
- **Build Errors**: Fixed all TypeScript compilation errors for production deployment

## Development Commands

### Testing & Development
- `npm run dev` - Start development server
- `npm run build` - Test production build
- Manual worker testing: Use GitHub Actions "Run workflow" button

### Production Monitoring
- **Queue Status**: `curl -H "Authorization: Bearer WORKER_SECRET" SITE_URL/api/instagram/status`
- **Debug Posts**: `curl -H "Authorization: Bearer WORKER_SECRET" SITE_URL/api/instagram/debug-posts`
- **Manual Worker**: `curl -X POST -H "Authorization: Bearer WORKER_SECRET" SITE_URL/api/instagram/worker`
- **Process Videos**: `curl -X POST SITE_URL/api/instagram/process-videos` (process pending video containers)

### Common Issues & Solutions
- **Video Upload Errors**: Videos now use async processing system - returns success immediately, publishes via background job
- **"Media ID is not available"**: Fixed by implementing video container status polling and REELS media type
- **504 Timeout on Video Posts**: Resolved with async processing - videos show as "processing" then auto-publish
- **Scheduled Posts Not Processing**: Check GitHub Actions are enabled and secrets are set
- **"Instagram account not found"**: Account lookup uses igUserId, ensure accounts are saved properly
- **Firestore Index Errors**: All queries avoid compound indexes, use in-memory filtering
- **GitHub Actions Over Limit**: Current schedule uses ~1,470/2,000 minutes (safe buffer)

### System Architecture Notes
- **No compound Firestore indexes required**
- **Posts limited to :00/:30 minutes for cost optimization**  
- **1-minute processing delay maximum (posts scheduled for :00 run at :01)**
- **Automatic retry logic with exponential backoff**
- **Rate limiting: 25 posts per account per 24 hours**
- **Async Video Processing**: Videos create containers immediately, publish via background job when ready
- **REELS Media Type**: All videos use REELS type (VIDEO deprecated by Instagram in 2025)

## System Status: PRODUCTION READY ✅

### Deployment Details
- **Platform**: Netlify (https://anna-social-media.netlify.app)
- **Scheduling**: GitHub Actions (automated, cost-optimized)
- **Database**: Firebase/Firestore (no indexes required)
- **Monitoring**: Daily health checks + manual endpoints

### Key Technical Details
- **API**: Instagram Login API (not Facebook Graph API)
- **Account Types**: Business and Creator accounts only
- **Media Support**: Single media (images, videos, reels) + Carousel (2-10 items)
- **Video Processing**: Async system with background job processing for Instagram video containers
- **Media Types**: Images (IMAGE), Videos (REELS) - VIDEO type deprecated
- **Time Constraints**: :00 and :30 minutes only (enforced in UI and API)
- **Maximum Delay**: 1 minute (posts at :00 execute at :01)
- **Cost**: Free tier usage (~1,470/2,000 GitHub Actions minutes)

### Documentation
- **Setup Guide**: `.github/SCHEDULED_POSTS_SETUP.md`
- **Troubleshooting**: Manual triggers via GitHub Actions UI
- **Monitoring**: Status endpoints with worker secret authentication