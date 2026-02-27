import { auth, db } from '../firebase';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
} from 'firebase/auth';
import { doc, setDoc, getDoc } from 'firebase/firestore';

export interface AuthUser {
  uid: string;
  email: string;
  name: string;
  role: 'buyer' | 'seller' | 'admin';
  phone?: string;
  location?: string;
  avatar?: string;
  memberSince?: string;
  totalOrders?: number;
  totalSpent?: number;
}

export const authService = {
  // Email/Password Sign Up
  async signUp(email: string, password: string, name: string, role: 'buyer' | 'seller' | 'admin'): Promise<AuthUser> {
    try {
      const userCredential = await createUserWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Get current date for memberSince
      const currentDate = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      // Store user metadata in localStorage with default profile values
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      const newUser = { 
        uid: user.uid, 
        email: user.email, 
        name, 
        role, 
        password,
        phone: '',
        location: 'Pakistan',
        avatar: 'https://i.pravatar.cc/150?img=33',
        memberSince: currentDate,
        totalOrders: 0,
        totalSpent: 0
      };
      users.push(newUser);
      localStorage.setItem('users', JSON.stringify(users));

      // Store user data directly in Firestore
      try {
        await setDoc(doc(db, 'users', user.uid), {
          email: user.email,
          displayName: name,
          role,
          phone: '',
          address: {
            country: 'Pakistan',
            city: '',
            postalCode: '',
          },
          photoURL: 'https://i.pravatar.cc/150?img=33',
          createdAt: new Date().toISOString(),
          memberSince: currentDate,
          totalOrders: 0,
          totalSpent: 0,
        });
        console.log('User data stored in Firestore successfully');
      } catch (dbError) {
        console.error('Error storing user in Firestore:', dbError);
        // Continue even if database storage fails
      }

      return { 
        uid: user.uid, 
        email: user.email || '', 
        name, 
        role,
        phone: '',
        location: 'Pakistan',
        avatar: 'https://i.pravatar.cc/150?img=33',
        memberSince: currentDate,
        totalOrders: 0,
        totalSpent: 0
      };
    } catch (error: any) {
      throw new Error(error?.message || 'Signup failed');
    }
  },

  // Email/Password Sign In
  async signIn(email: string, password: string, role: 'buyer' | 'seller' | 'admin'): Promise<AuthUser> {
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const user = userCredential.user;

      // Verify role from localStorage
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      let storedUser = users.find((u: any) => u.email === email);

      // If user not found in localStorage, check Firestore or create default entry
      if (!storedUser) {
        // For test user or Firebase users, create a default entry
        const currentDate = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
        storedUser = {
          uid: user.uid,
          email: user.email,
          name: user.displayName || 'User',
          role: role, // Accept the role being used for login
          phone: '',
          location: 'Pakistan',
          avatar: user.photoURL || 'https://i.pravatar.cc/150?img=33',
          memberSince: currentDate,
          totalOrders: 0,
          totalSpent: 0
        };
        
        // Add to localStorage for future logins
        users.push(storedUser);
        localStorage.setItem('users', JSON.stringify(users));
      } else if (storedUser.role !== role) {
        // Only throw error if user exists but role doesn't match
        throw new Error('Invalid credentials or role mismatch');
      }

      return { 
        uid: user.uid, 
        email: user.email || '', 
        name: storedUser.name, 
        role,
        phone: storedUser.phone || '',
        location: storedUser.location || 'Pakistan',
        avatar: storedUser.avatar || 'https://i.pravatar.cc/150?img=33',
        memberSince: storedUser.memberSince || 'Recently',
        totalOrders: storedUser.totalOrders || 0,
        totalSpent: storedUser.totalSpent || 0
      };
    } catch (error: any) {
      throw new Error(error?.message || 'Login failed');
    }
  },

  // Google Sign In
  async signInWithGoogle(role: 'buyer' | 'seller' | 'admin'): Promise<AuthUser> {
    try {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      const user = result.user;

      // Get current date for memberSince
      const currentDate = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });

      // Store or update user in localStorage with role and profile defaults
      const users = JSON.parse(localStorage.getItem('users') || '[]');
      let storedUser = users.find((u: any) => u.email === user.email);

      if (!storedUser) {
        storedUser = {
          uid: user.uid,
          email: user.email,
          name: user.displayName || 'User',
          role,
          password: '', // Google users don't have passwords
          phone: '',
          location: 'Pakistan',
          avatar: user.photoURL || 'https://i.pravatar.cc/150?img=33',
          memberSince: currentDate,
          totalOrders: 0,
          totalSpent: 0
        };
        users.push(storedUser);
        localStorage.setItem('users', JSON.stringify(users));
      }

      return {
        uid: user.uid,
        email: user.email || '',
        name: user.displayName || storedUser.name || 'User',
        role: storedUser.role || role,
        phone: storedUser.phone || '',
        location: storedUser.location || 'Pakistan',
        avatar: user.photoURL || storedUser.avatar || 'https://i.pravatar.cc/150?img=33',
        memberSince: storedUser.memberSince || currentDate,
        totalOrders: storedUser.totalOrders || 0,
        totalSpent: storedUser.totalSpent || 0
      };
    } catch (error: any) {
      throw new Error(error?.message || 'Google sign-in failed');
    }
  },

  // Logout
  async logout(): Promise<void> {
    try {
      await signOut(auth);
      localStorage.removeItem('isAuthenticated');
      localStorage.removeItem('userRole');
      localStorage.removeItem('currentUser');
    } catch (error: any) {
      throw new Error(error?.message || 'Logout failed');
    }
  },
};
