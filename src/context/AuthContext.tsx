'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, setDoc } from 'firebase/firestore';
import { auth, db, googleProvider, isAdminEmail, isFirebaseConfigured } from '@/lib/firebase';
import { PRESET_AVATARS, type UserProfile } from '@/types';
import { useToast } from '@/context/ToastContext';

interface AuthContextValue {
  user: User | null;
  profile: UserProfile | null;
  loading: boolean;
  isAdmin: boolean;
  isPmOrAdmin: boolean;
  isDemoMode: boolean;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function buildInitialProfile(user: User): UserProfile {
  return {
    uid: user.uid,
    email: user.email ?? '',
    displayName: user.displayName || 'Nowy Twórca',
    discordHandle: '',
    avatarUrl: user.photoURL || PRESET_AVATARS[0].url,
    bio: '',
    portfolioLinks: {},
    primaryRole: 'Inna / dopiero szukam ścieżki',
    secondaryRoles: [],
    experienceLevel: 'Nowicjusz',
    experienceDetails: '',
    stats: {
      tech: 5,
      art: 5,
      design: 5,
      audio: 3,
      communication: 7,
      organization: 6,
    },
    skills: [],
    hoursPerWeek: 6,
    preferredTimes: ['Dni robocze wieczorem (18:00–23:00)'],
    timezone: 'Europe/Warsaw (CET)',
    isMentor: false,
    mentoringTopics: '',
    needsMentor: true,
    availabilityStatus: 'Aktywny',
    appRole: 'member',
    hasCompletedProfile: false,
    updatedAt: new Date().toISOString(),
  };
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const { showToast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState<boolean>(isFirebaseConfigured);

  useEffect(() => {
    if (!isFirebaseConfigured || !auth || !db) {
      setLoading(false);
      return;
    }

    let unsubProfile: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (firebaseUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }

      setUser(firebaseUser);
      if (!firebaseUser) {
        setProfile(null);
        setLoading(false);
        return;
      }

      const userRef = doc(db!, 'users', firebaseUser.uid);

      try {
        const snap = await getDoc(userRef);
        if (!snap.exists()) {
          const initial = buildInitialProfile(firebaseUser);
          await setDoc(userRef, initial);
        }
      } catch (err) {
        console.error('Błąd synchronizacji profilu:', err);
      }

      unsubProfile = onSnapshot(
        userRef,
        (docSnap) => {
          if (docSnap.exists()) {
            setProfile(docSnap.data() as UserProfile);
          } else {
            setProfile(null);
          }
          setLoading(false);
        },
        (err) => {
          console.error('Błąd nasłuchu profilu:', err);
          setLoading(false);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    if (!isFirebaseConfigured || !auth || !googleProvider) {
      showToast(
        'Tryb podglądu Demo (Read-Only)',
        'info',
        'Skonfiguruj zmienne Firebase w .env.local, aby włączyć logowanie przez Google.'
      );
      return;
    }
    try {
      await signInWithPopup(auth, googleProvider);
      showToast('Zalogowano pomyślnie przez Google', 'success');
    } catch (err) {
      console.error(err);
      showToast(
        'Nie udało się zalogować',
        'error',
        'Sprawdź konfigurację Google Auth w Firebase Console lub zezwól na wyskakujące okienka.'
      );
    }
  }, [showToast]);

  const signOutUser = useCallback(async () => {
    if (!auth) return;
    try {
      await signOut(auth);
      showToast('Wylogowano z konta', 'info');
    } catch (err) {
      console.error(err);
      showToast('Błąd wylogowania', 'error');
    }
  }, [showToast]);

  const isAdmin =
    Boolean(profile?.appRole === 'admin') || isAdminEmail(user?.email);
  const isPmOrAdmin = isAdmin || profile?.appRole === 'pm';

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        loading,
        isAdmin,
        isPmOrAdmin,
        isDemoMode: !isFirebaseConfigured,
        signInWithGoogle,
        signOutUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth musi być użyty wewnątrz AuthProvider.');
  }
  return ctx;
}
