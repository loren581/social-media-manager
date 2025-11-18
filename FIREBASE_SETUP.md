# Firebase Authentication Setup Guide

## Overview
This implementation replaces the current bcrypt + PostgreSQL authentication with Firebase Authentication + admin approval system.

## New Authentication Flow
1. **User Signs Up** → Firebase creates account → Redirected to awaiting approval page
2. **Admin Reviews** → Approves/rejects user via admin panel → User gets dashboard access
3. **User Signs In** → Firebase auth → Check approval status → Dashboard or awaiting page

## Files Created/Modified

### Configuration
- `.env.local` - Firebase configuration placeholders
- `lib/firebase.ts` - Firebase app initialization (client & admin)
- `lib/auth.ts` - Firebase auth utilities

### API Endpoints
- `pages/api/auth/firebase-signup.ts` - Handle Firebase user registration
- `pages/api/auth/check-approval.ts` - Check user approval status
- `pages/api/admin/approve-user.ts` - Admin approve/reject users
- `pages/api/admin/pending-users.ts` - List all users for admin

### Pages
- `pages/dashboard/awaiting-approval.tsx` - Waiting for approval page
- `pages/admin/users.tsx` - Admin panel for user management

### Components
- `components/ProtectedRoute.tsx` - Route protection with approval check

### Firestore Collections

**users** collection:
```typescript
interface FirebaseUser {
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
```

**admins** collection:
```typescript
interface AdminUser {
  firebaseUid: string;
  email: string;
  role: 'admin' | 'super_admin';
  isSuperAdmin: boolean;
  createdAt: Timestamp;
  createdBy?: string;
}
```

## Setup Steps

1. **Install Firebase SDK**
   ```bash
   npm install firebase
   ```

2. **Firebase Project Setup**
   - ✅ Firebase configuration already added to `.env.local`
   - ✅ Enable Authentication with Email/Password in Firebase Console
   - ✅ Enable Firestore Database in Firebase Console
   - Go to Authentication → Sign-in method → Enable Email/Password
   - Go to Firestore Database → Create database (start in test mode)

3. **Firebase Integration Status**
   - ✅ All Firebase imports uncommented and ready
   - ✅ Firebase Auth integrated in all components
   - ✅ Firestore replaces PostgreSQL completely
   - ✅ All API endpoints updated to use Firestore

4. **Admin Panel Access**
   - Navigate to `/setup-admin` for first-time admin setup
   - Use `/admin/dashboard` to manage user approvals and admins

## Environment Variables (Already Configured)
```
NEXT_PUBLIC_FIREBASE_API_KEY=AIzaSyBPxjvrANMabuNvccoM0yBC0uyNslNV178
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=mono-f339c.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=mono-f339c
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=mono-f339c.firebasestorage.app
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=309987164313
NEXT_PUBLIC_FIREBASE_APP_ID=1:309987164313:web:62cb0d3730a7b947fb7808
```

## Testing the Flow
1. User signs up → Gets Firebase UID → Stored in `firebase_users` table with `approved: false`
2. User redirected to `/dashboard/awaiting-approval`
3. Admin visits `/admin/users` → Approves user
4. User can now access dashboard pages

## Admin System

### Database Schema
```sql
-- Admin roles table
CREATE TABLE admins (
  id SERIAL PRIMARY KEY,
  firebase_uid TEXT UNIQUE NOT NULL,
  email TEXT UNIQUE NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP DEFAULT NOW(),
  created_by INTEGER NULL,
  is_super_admin BOOLEAN DEFAULT FALSE
);

-- Add admin fields to firebase_users
ALTER TABLE firebase_users 
ADD COLUMN role TEXT DEFAULT 'user',
ADD COLUMN is_admin BOOLEAN DEFAULT FALSE;
```

### Admin Setup Process
1. **First-time Setup**: Visit `/setup-admin` to create the first super admin
2. **Admin Dashboard**: `/admin/dashboard` for user management and admin controls
3. **Add Admins**: Super admins can add new admins via `/admin/add-admin`

### Admin Routes
- `/setup-admin` - One-time setup (disabled after first admin)
- `/admin/dashboard` - Main admin panel (requires admin role)
- `/admin/add-admin` - Add new admins (requires super admin)

### API Endpoints
- `POST /api/admin/setup-admin` - First admin setup
- `GET /api/admin/list-admins` - List all admins (admin required)
- `POST /api/admin/add-admin` - Add new admin (super admin required)
- `DELETE /api/admin/remove-admin` - Remove admin (super admin required)
- `POST /api/admin/promote-admin` - Promote to super admin (super admin required)
- `POST /api/admin/approve-user` - Approve/reject users (admin required)
- `GET /api/admin/pending-users` - List all users (admin required)

### Role Hierarchy
- **User**: Regular user, needs approval to access dashboard
- **Admin**: Can approve/reject users
- **Super Admin**: Can manage users AND manage other admins

## Current Status
- ✅ All Firebase auth code written (commented out)
- ✅ Database schema ready
- ✅ Admin approval system ready
- ✅ Protected routes implemented
- ✅ Admin role system implemented
- ✅ One-time admin setup page
- ✅ Admin dashboard with user/admin management
- ⏳ Awaiting Firebase installation
- ⏳ Awaiting Firebase configuration