# Mono Social Media - Complete Setup Guide

This guide provides step-by-step instructions to set up and run the Mono Social Media application with Instagram scheduling functionality.

## 📋 Prerequisites

- **Node.js** (v18 or higher)
- **npm** (v8 or higher)
- **Git**
- **Firebase Account** (for authentication and database)
- **Meta Developer Account** (for Instagram API)
- **Cloudinary Account** (for media uploads)
- **Gemini API Account** (for AI content generation)
- **ngrok Account** (for local development with Instagram OAuth)

## 🚀 Quick Start

### 1. Clone and Install

```bash
# Clone the repository
git clone <repository-url>
cd monorepo

# Install dependencies
npm install
```

### 2. Environment Setup

Create a `.env.local` file in the root directory:

```bash
# Firebase Configuration
NEXT_PUBLIC_FIREBASE_API_KEY=your_firebase_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
NEXT_PUBLIC_FIREBASE_APP_ID=your_app_id

# Firebase Admin (Server-side)
FIREBASE_PROJECT_ID=your_project_id
FIREBASE_CLIENT_EMAIL=your_service_account_email
FIREBASE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\nyour_private_key\n-----END PRIVATE KEY-----\n"

# Meta App (Instagram API)
META_APP_ID=1815521856513240
META_APP_SECRET=1bcfb3356f50e2927ea75e28f89f956c
OAUTH_REDIRECT_URI=https://your-ngrok-url.ngrok-free.app/api/instagram/oauth-callback

# Cloudinary (Media Uploads)
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret

# Gemini AI (Content Generation)
GEMINI_API_KEY=your_gemini_api_key

# GitHub Actions (Automated Scheduling)
WORKER_SECRET=sk_live_worker_secure_key_2024_instagram_scheduler
SITE_URL=https://your-deployed-site.netlify.app
```

### 3. Development with ngrok

For local development with Instagram OAuth, you need ngrok to expose your localhost:

#### Install ngrok
```bash
# Install ngrok
npm install -g ngrok

# Or download from https://ngrok.com/download
```

#### Setup ngrok tunnel
```bash
# In a separate terminal, expose port 3000
ngrok http 3000

# Copy the HTTPS URL (e.g., https://abc123.ngrok-free.app)
# Update OAUTH_REDIRECT_URI in .env.local:
OAUTH_REDIRECT_URI=https://abc123.ngrok-free.app/api/instagram/oauth-callback
```

#### Update Meta App Settings
1. Go to [Meta Developers Console](https://developers.facebook.com/apps)
2. Select your app (ID: 1815521856513240)
3. Go to **Instagram Basic Display** → **Basic Display Settings**
4. Update **Valid OAuth Redirect URIs**:
   ```
   https://your-ngrok-url.ngrok-free.app/api/instagram/oauth-callback
   ```

### 4. Start Development Server

```bash
# Start Next.js development server
npm run dev

# Your app will be available at http://localhost:3000
# Instagram OAuth will work through the ngrok tunnel
```

## 🔧 Detailed Configuration

### Firebase Setup

1. **Create Firebase Project**
   - Go to [Firebase Console](https://console.firebase.google.com)
   - Create a new project
   - Enable Authentication and Firestore

2. **Configure Authentication**
   - Go to Authentication → Sign-in method
   - Enable Email/Password provider

3. **Setup Firestore**
   - Go to Firestore Database
   - Create database in production mode
   - No indexes required (app uses in-memory filtering)

4. **Get Configuration**
   - Go to Project Settings → General
   - Add a web app to get config values
   - Generate private key for service account (Project Settings → Service Accounts)

### Meta Developer Setup

1. **Create Meta App**
   - Go to [Meta Developers](https://developers.facebook.com)
   - Create new app → Business type
   - Add Instagram Basic Display product

2. **Configure Instagram Basic Display**
   - Set redirect URI: `https://your-domain.com/api/instagram/oauth-callback`
   - Add test users (during development)
   - Submit for review (for production)

### Cloudinary Setup

1. **Create Account**
   - Sign up at [Cloudinary](https://cloudinary.com)
   - Get cloud name, API key, and API secret from dashboard

2. **Configure Upload Presets**
   - Go to Settings → Upload
   - Create unsigned upload preset named `social_media_posts`

### Gemini AI Setup

1. **Get API Key**
   - Go to [Google AI Studio](https://makersuite.google.com)
   - Create API key for Gemini Pro

## 📁 Project Structure

```
monorepo/
├── components/
│   └── dashboard/
│       ├── pages/          # Main app pages
│       │   ├── CalendarPage.tsx      # Calendar view with Instagram posts
│       │   ├── CampaignsPage.tsx     # Campaign management
│       │   └── InstagramPage.tsx     # Instagram scheduling
│       └── ui/             # Reusable UI components
├── pages/
│   ├── api/               # API routes
│   │   ├── instagram/     # Instagram integration APIs
│   │   ├── campaigns/     # Campaign management APIs
│   │   └── posts/         # Post management APIs
│   └── dashboard/         # Dashboard pages
├── lib/
│   ├── firestore.ts       # Database operations
│   ├── instagram-api.ts   # Instagram API wrapper
│   └── firebase.ts        # Firebase configuration
└── .github/
    └── workflows/         # GitHub Actions for automated posting
```

## 🔄 GitHub Actions Setup (Optional - for Production)

For automated Instagram posting in production:

1. **Fork Repository**
   - Fork this repository to your GitHub account

2. **Set Repository Secrets**
   - Go to Settings → Secrets and variables → Actions
   - Add these secrets:
     ```
     SITE_URL=https://your-deployed-site.netlify.app
     WORKER_SECRET=sk_live_worker_secure_key_2024_instagram_scheduler
     ```

3. **Enable Actions**
   - Go to Actions tab
   - Enable GitHub Actions for the repository

## 🚀 Deployment

### Netlify Deployment

1. **Connect Repository**
   - Go to [Netlify](https://netlify.com)
   - Connect your GitHub repository

2. **Configure Build Settings**
   ```
   Build command: npm run build
   Publish directory: .next
   ```

3. **Set Environment Variables**
   - Add all environment variables from `.env.local`
   - Update `OAUTH_REDIRECT_URI` to use your Netlify domain

4. **Update Meta App**
   - Update redirect URI in Meta app to use Netlify domain

## 🧪 Testing

### Manual Testing

```bash
# Run development server
npm run dev

# Test build
npm run build

# Check types
npm run typecheck

# Lint code
npm run lint
```

### API Testing

```bash
# Test Instagram OAuth flow
curl "http://localhost:3000/api/instagram/oauth-url"

# Test worker endpoint (requires WORKER_SECRET)
curl -X POST -H "Authorization: Bearer sk_live_worker_secure_key_2024_instagram_scheduler" \
  "http://localhost:3000/api/instagram/worker"

# Test status endpoint
curl -H "Authorization: Bearer sk_live_worker_secure_key_2024_instagram_scheduler" \
  "http://localhost:3000/api/instagram/status"
```

## 📱 Using the Application

### 1. User Registration
- Go to `/dashboard/sign-up`
- Create account with email/password
- Wait for admin approval (if required)

### 2. Connect Instagram Account
- Go to `/dashboard/instagram`
- Click "Connect Instagram Account"
- Complete OAuth flow
- Account will be set as default automatically

### 3. Create Campaigns
- Go to `/dashboard/campaigns`
- Click "Create New Campaign"
- Fill in campaign details
- Click "Generate Posts" to create Instagram-ready posts

### 4. Schedule Posts
- Posts from campaigns automatically appear in Instagram queue
- Go to `/dashboard/instagram` to see scheduled posts
- Use "Post Now" for immediate posting
- Use scheduling for future posts (limited to :00/:30 minutes)

### 5. View Calendar
- Go to `/dashboard/calendar`
- See all scheduled posts by date
- Click dates to see/edit posts for that day

### 6. Delete Posts/Campaigns
- Delete individual posts from Instagram or Calendar views
- Delete entire campaigns (removes all associated posts)
- All deletions require confirmation

## 🔍 Troubleshooting

### Common Issues

1. **Instagram OAuth not working**
   - Check ngrok is running and URL is updated in Meta app
   - Verify redirect URI matches exactly
   - Clear browser cache and cookies

2. **Posts not scheduling**
   - Check Firebase permissions
   - Verify Instagram account is connected
   - Ensure posts are scheduled for :00 or :30 minutes

3. **Build errors**
   - Run `npm run typecheck` to check TypeScript errors
   - Check all environment variables are set
   - Verify Firebase configuration

4. **GitHub Actions not running**
   - Check repository secrets are set
   - Verify Actions are enabled
   - Check workflow files in `.github/workflows/`

### Debug Endpoints

```bash
# View scheduled posts (development)
curl -H "Authorization: Bearer sk_live_worker_secure_key_2024_instagram_scheduler" \
  "https://your-site.com/api/instagram/debug-posts"

# Test Instagram connection
curl -H "Authorization: Bearer sk_live_worker_secure_key_2024_instagram_scheduler" \
  "https://your-site.com/api/instagram/test-connection"
```

## 📞 Support

For issues and questions:
1. Check existing setup guides: `FIREBASE_SETUP.md`, `INSTAGRAM_SETUP.md`
2. Review `CLAUDE.md` for detailed technical documentation
3. Check GitHub Issues for common problems
4. Review API responses for specific error messages

## 🔄 Updates

To update the application:

```bash
# Pull latest changes
git pull origin main

# Install new dependencies
npm install

# Check for breaking changes in CLAUDE.md
# Update environment variables if needed
# Restart development server
npm run dev
```

---

**⚠️ Important Notes:**
- Instagram requires Business or Creator accounts for scheduling
- Posts are limited to :00 and :30 minutes for cost optimization
- GitHub Actions free tier provides 2,000 minutes/month (current usage: ~1,470)
- Always test OAuth flow after changing redirect URIs
- Keep Worker Secret secure - it controls post publishing access