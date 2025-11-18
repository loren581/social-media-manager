# Mono Social Media - Instagram Scheduling & Campaign Management

A Next.js application for Instagram scheduling and social media management with automated post execution and campaign integration.

## 🚀 Features

- **📅 Instagram Scheduling**: Schedule posts with automated execution via GitHub Actions
- **🎯 Campaign Management**: Create campaigns and automatically generate Instagram-ready posts
- **📊 Calendar View**: Visual calendar showing all scheduled posts with campaign tracking
- **🔗 Unified Integration**: Seamless flow between campaigns, calendar, and Instagram posting
- **🗑️ Complete CRUD**: Full create, read, update, delete functionality for posts and campaigns
- **👥 Multi-User Support**: Multiple Instagram accounts with default account management
- **🤖 AI Content Generation**: Automated captions and images using Gemini AI
- **☁️ Cloud Storage**: Cloudinary integration for media uploads
- **🔄 Real-time Sync**: Live updates across all views and components

## 📋 Quick Start

1. **Clone and Install**
   ```bash
   git clone <repository-url>
   cd monorepo
   npm install
   ```

2. **Setup Environment**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your configuration
   ```

3. **Start Development**
   ```bash
   npm run dev
   ```

For complete setup instructions including ngrok configuration, see **[SETUP_GUIDE.md](./SETUP_GUIDE.md)**

## 🛠️ Commands

- **Development**: `npm run dev` - Start development server
- **Build**: `npm run build` - Build for production
- **Start**: `npm run start` - Start production server
- **Lint**: `npm run lint` - Run ESLint
- **Type Check**: `npm run typecheck` - Run TypeScript compiler

## 📁 Project Structure

```
monorepo/
├── components/dashboard/
│   ├── pages/              # Main application pages
│   │   ├── CalendarPage.tsx     # Calendar view with scheduled posts
│   │   ├── CampaignsPage.tsx    # Campaign management interface
│   │   └── InstagramPage.tsx    # Instagram scheduling dashboard
│   └── ui/                 # Reusable UI components
├── pages/api/              # API routes
│   ├── instagram/          # Instagram integration endpoints
│   ├── campaigns/          # Campaign management APIs
│   └── posts/              # Post CRUD operations
├── lib/
│   ├── firestore.ts        # Database operations (zero compound indexes)
│   ├── instagram-api.ts    # Instagram API wrapper
│   └── firebase.ts         # Firebase configuration
└── .github/workflows/      # GitHub Actions for automated posting
```

## 🔧 Core Technologies

- **Frontend**: Next.js 14, React, TypeScript, Tailwind CSS
- **Database**: Firebase Firestore (optimized with zero compound indexes)
- **Authentication**: Firebase Auth
- **Media Storage**: Cloudinary
- **AI Integration**: Google Gemini API
- **Instagram API**: Meta Instagram Basic Display API
- **Automation**: GitHub Actions
- **Deployment**: Netlify

## 📚 Documentation

- **[SETUP_GUIDE.md](./SETUP_GUIDE.md)** - Complete setup and configuration guide
- **[CLAUDE.md](./CLAUDE.md)** - Detailed technical documentation and system architecture
- **[FIREBASE_SETUP.md](./FIREBASE_SETUP.md)** - Firebase-specific configuration
- **[INSTAGRAM_SETUP.md](./INSTAGRAM_SETUP.md)** - Instagram API setup guide

## ⚡ Key Features Explained

### Campaign → Instagram Integration
- Create campaigns with AI-generated content
- Posts automatically queue to Instagram scheduling system
- Campaign names and sources tracked across all views

### Automated Scheduling
- GitHub Actions execute posts at scheduled times
- Time constraints: :00 and :30 minutes only (cost optimized)
- ~1,470/2,000 free GitHub Actions minutes used monthly

### Delete Functionality
- Individual post deletion from any view
- Campaign deletion with cascade delete for all associated posts
- Confirmation dialogs prevent accidental deletions

### Multi-User Instagram Accounts
- Connect multiple Instagram accounts per user
- Automatic default account selection
- Manual override for account selection

## 🔒 Security & Performance

- **Zero Compound Indexes**: All Firestore queries optimized for free tier
- **Authentication Required**: All operations require Firebase UID
- **Secure Tokens**: Instagram tokens encrypted and stored securely
- **Rate Limiting**: Respects Instagram API limits (25 posts/24 hours)
- **Error Handling**: Comprehensive error handling with retry logic

## 🚀 Deployment

The application is deployed on Netlify with automated GitHub Actions for Instagram posting. See [SETUP_GUIDE.md](./SETUP_GUIDE.md) for detailed deployment instructions.

**Live Demo**: [https://anna-social-media.netlify.app](https://anna-social-media.netlify.app)

## 🐛 Troubleshooting

Common issues and solutions:

1. **Instagram OAuth Issues**: Check ngrok setup and redirect URIs
2. **Posts Not Scheduling**: Verify time constraints (:00/:30 only)
3. **Build Errors**: Run `npm run typecheck` to check TypeScript
4. **GitHub Actions**: Check repository secrets and workflow permissions

For detailed troubleshooting, see [SETUP_GUIDE.md](./SETUP_GUIDE.md#troubleshooting)

## 📞 Support

- Check [CLAUDE.md](./CLAUDE.md) for technical details
- Review existing setup guides for configuration help
- Check GitHub Issues for common problems
- Review API responses for specific error messages

---

**System Status**: ✅ **FULLY OPERATIONAL**
- Instagram scheduling: Working
- Campaign integration: Working  
- Delete functionality: Working
- GitHub Actions automation: Working
- Multi-user support: Working

