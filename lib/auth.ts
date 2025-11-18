// Firebase Auth utilities
// Note: Requires 'firebase' package to be installed

import { 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updateProfile,
  User
} from 'firebase/auth';
import { auth } from './firebase';

export interface AuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  approved?: boolean;
  isAdmin?: boolean;
  admin?: any;
}

// Sign up new user with Firebase
export async function signUpWithFirebase(email: string, password: string, displayName: string): Promise<AuthUser> {
  const userCredential = await createUserWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;
  
  // Update display name
  await updateProfile(user, { displayName });
  
  // Store user in database with approved: false
  await fetch('/api/auth/firebase-signup', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      uid: user.uid,
      email: user.email,
      displayName: displayName,
    }),
  });
  
  return {
    uid: user.uid,
    email: user.email,
    displayName: displayName,
    approved: false,
    isAdmin: false,
    admin: null,
  };
}

// Sign in existing user
export async function signInWithFirebase(email: string, password: string): Promise<AuthUser> {
  const userCredential = await signInWithEmailAndPassword(auth, email, password);
  const user = userCredential.user;
  
  // Check if user is approved
  const approvalResponse = await fetch('/api/auth/check-approval', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ uid: user.uid }),
  });
  const { approved } = await approvalResponse.json();
  
  // Check if user is admin
  const adminResponse = await fetch('/api/admin/check-admin-status', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ firebaseUid: user.uid }),
  });
  const { isAdmin, admin } = await adminResponse.json();
  
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    approved,
    isAdmin,
    admin,
  };
}

// Sign out user
export async function signOutFirebase(): Promise<void> {
  await signOut(auth);
}

// Listen to auth state changes
export function onAuthStateChange(callback: (user: AuthUser | null) => void) {
  return onAuthStateChanged(auth, async (user: User | null) => {
    if (user) {
      // Check approval status
      const approvalResponse = await fetch('/api/auth/check-approval', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uid: user.uid }),
      });
      const { approved } = await approvalResponse.json();
      
      // Check if user is admin
      const adminResponse = await fetch('/api/admin/check-admin-status', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ firebaseUid: user.uid }),
      });
      const { isAdmin, admin } = await adminResponse.json();
      
      callback({
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        approved,
        isAdmin,
        admin,
      });
    } else {
      callback(null);
    }
  });
}