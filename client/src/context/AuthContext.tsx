import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type { Session, User } from '@supabase/supabase-js';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { Artist, Genre, Profile } from '../types';

export interface ProfileUpdateInput {
  username?: string;
  displayName?: string;
  bio?: string;
  location?: string;
  avatarUrl?: string;
  publicCollection?: boolean;
}

export interface ActivateArtistInput {
  name: string;
  bio?: string;
  location?: string;
  genres?: Genre[];
  avatarUrl?: string;
  headerUrl?: string;
  socialLinks?: Artist['links'];
}

export interface AuthContextValue {
  user: User | null;
  profile: Profile | null;
  artistProfile: Artist | null;
  session: Session | null;
  accessToken: string | null;
  loading: boolean;
  supabaseConfigured: boolean;
  isPasswordRecovery: boolean;
  clearPasswordRecovery: () => void;
  signUp: (
    email: string,
    password: string,
    username: string,
    displayName: string
  ) => Promise<{ needsEmailVerification: boolean }>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
  requestPasswordReset: (email: string) => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  updateProfile: (data: ProfileUpdateInput) => Promise<Profile>;
  uploadAvatar: (file: File) => Promise<string>;
  activateArtistProfile: (
    data: ActivateArtistInput
  ) => Promise<{ profile: Profile; artist: Artist }>;
  refreshProfile: () => Promise<void>;
}

const USERNAME_REGEX = /^[a-z0-9_-]{3,30}$/;

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [artistProfile, setArtistProfile] = useState<Artist | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [isPasswordRecovery, setIsPasswordRecovery] = useState<boolean>(false);

  const accessToken = session?.access_token ?? null;
  const supabaseConfigured = Boolean(supabase && isSupabaseConfigured);

  const clearPasswordRecovery = useCallback(() => {
    setIsPasswordRecovery(false);
  }, []);

  const fetchMe = useCallback(async (token: string) => {
    try {
      const res = await fetch('/api/auth/me', {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        return;
      }
      const data = await res.json();
      if (data.profile) {
        setProfile(data.profile);
      }
      setArtistProfile(data.artistProfile ?? null);
    } catch {
      // Keep existing state if server is temporarily unreachable
    }
  }, []);

  const refreshProfile = useCallback(async () => {
    if (!accessToken) return;
    await fetchMe(accessToken);
  }, [accessToken, fetchMe]);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      setLoading(false);
      return;
    }

    let mounted = true;

    const initSession = async () => {
      try {
        const { data, error } = await client.auth.getSession();
        if (!mounted) return;
        if (error) {
          setSession(null);
          setUser(null);
          setProfile(null);
          setArtistProfile(null);
          return;
        }

        const currentSession = data.session ?? null;
        setSession(currentSession);
        setUser(currentSession?.user ?? null);

        if (currentSession?.access_token) {
          await fetchMe(currentSession.access_token);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    initSession();

    const {
      data: { subscription },
    } = client.auth.onAuthStateChange(async (event, nextSession) => {
      if (!mounted) return;

      if (event === 'PASSWORD_RECOVERY') {
        setIsPasswordRecovery(true);
      }

      setSession(nextSession ?? null);
      setUser(nextSession?.user ?? null);

      if (nextSession?.access_token) {
        await fetchMe(nextSession.access_token);
      } else {
        setProfile(null);
        setArtistProfile(null);
      }
      setLoading(false);
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [fetchMe]);

  const requireSupabaseClient = () => {
    if (!supabase || !isSupabaseConfigured) {
      throw new Error(
        'Supabase authentication is not configured. Set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY in your environment to enable accounts.'
      );
    }
    return supabase;
  };

  const signUp = async (
    email: string,
    password: string,
    username: string,
    displayName: string
  ): Promise<{ needsEmailVerification: boolean }> => {
    const client = requireSupabaseClient();
    const normalizedUsername = username.trim().toLowerCase();
    const cleanDisplayName = displayName.trim();

    if (!USERNAME_REGEX.test(normalizedUsername)) {
      throw new Error(
        'Username must be 3-30 characters and contain only lowercase letters, numbers, underscores, or hyphens.'
      );
    }

    if (!cleanDisplayName) {
      throw new Error('Display name is required.');
    }

    let signUpError: any = null;
    try {
      const { data, error } = await client.auth.signUp({
        email: email.trim(),
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth`,
          data: {
            username: normalizedUsername,
            display_name: cleanDisplayName,
          },
        },
      });

      if (error) {
        signUpError = error;
      } else if (data.session?.access_token) {
        setSession(data.session);
        setUser(data.user ?? data.session.user);
        await fetchMe(data.session.access_token);
        return { needsEmailVerification: false };
      } else if (data.user) {
        return { needsEmailVerification: true };
      }
    } catch (err: any) {
      signUpError = err;
    }

    if (signUpError) {
      const errMsg = String(signUpError?.message || '').toLowerCase();
      const isRateLimit =
        errMsg.includes('rate limit') ||
        errMsg.includes('over_email_send_rate_limit') ||
        errMsg.includes('security purposes');

      if (isRateLimit) {
        // Fallback: server-side admin creation confirms email immediately and bypasses SMTP limits
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            email: email.trim(),
            password,
            username: normalizedUsername,
            displayName: cleanDisplayName,
          }),
        });

        const json = await res.json().catch(() => ({}));
        if (res.ok && json.success) {
          // Instantly sign in since account was created with email_confirm: true
          await signIn(email, password);
          return { needsEmailVerification: false };
        }

        throw new Error(
          json.error ||
            'Email rate limit exceeded on Supabase. In Supabase Dashboard -> Authentication -> Providers -> Email, turn off "Confirm email" to avoid sending verification emails.'
        );
      }

      throw new Error(signUpError.message || 'Unable to create account.');
    }

    return { needsEmailVerification: true };
  };

  const signIn = async (email: string, password: string): Promise<void> => {
    const client = requireSupabaseClient();
    const { data, error } = await client.auth.signInWithPassword({
      email: email.trim(),
      password,
    });

    if (error) {
      const errMsg = error.message.toLowerCase();
      // If email is not confirmed because rate limit prevented sending or confirming
      if (errMsg.includes('email not confirmed')) {
        try {
          const res = await fetch('/api/auth/signup', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ email: email.trim(), password }),
          });
          if (res.ok) {
            const retry = await client.auth.signInWithPassword({
              email: email.trim(),
              password,
            });
            const retrySession = retry.data?.session;
            if (retrySession?.access_token) {
              setSession(retrySession);
              setUser(retry.data?.user ?? retrySession.user);
              await fetchMe(retrySession.access_token);
              return;
            }
          }
        } catch {
          // Fall through
        }
      }
      throw new Error(error.message || 'Invalid email or password.');
    }

    if (data.session?.access_token) {
      setSession(data.session);
      setUser(data.user ?? data.session.user);
      await fetchMe(data.session.access_token);
    }
  };

  const signOut = async (): Promise<void> => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setUser(null);
    setProfile(null);
    setArtistProfile(null);
    setIsPasswordRecovery(false);
  };

  const requestPasswordReset = async (email: string): Promise<void> => {
    const client = requireSupabaseClient();
    const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: `${window.location.origin}/auth?mode=reset`,
    });

    if (error) {
      throw new Error(error.message || 'Failed to send password reset email.');
    }
  };

  const updatePassword = async (newPassword: string): Promise<void> => {
    const client = requireSupabaseClient();
    if (newPassword.length < 8) {
      throw new Error('Password must be at least 8 characters long.');
    }

    const { error } = await client.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw new Error(error.message || 'Failed to update password.');
    }

    setIsPasswordRecovery(false);
  };

  const updateProfile = async (data: ProfileUpdateInput): Promise<Profile> => {
    if (!accessToken) {
      throw new Error('You must be signed in to update your profile.');
    }

    const res = await fetch('/api/profiles/me', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.profile) {
      throw new Error(json.error || 'Failed to update profile.');
    }

    setProfile(json.profile);
    return json.profile;
  };

  const uploadAvatar = async (file: File): Promise<string> => {
    if (!accessToken || !user) {
      throw new Error('You must be signed in to upload an avatar.');
    }

    if (!file.type.startsWith('image/')) {
      throw new Error('Please choose a valid image file (PNG, JPG, WebP, or GIF).');
    }

    if (file.size > 5 * 1024 * 1024) {
      throw new Error('Avatar image must be 5 MB or smaller.');
    }

    // Prefer backend /api/uploads endpoint when available
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('type', 'avatar');

      const uploadRes = await fetch('/api/uploads', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
        body: formData,
      });

      if (uploadRes.ok) {
        const payload = await uploadRes.json();
        const url = payload.url || payload.data?.url || payload.publicUrl;
        if (typeof url === 'string' && url.length > 0) {
          return url;
        }
      } else if (uploadRes.status !== 404) {
        const errPayload = await uploadRes.json().catch(() => ({}));
        throw new Error(errPayload.error || 'Avatar upload failed.');
      }
    } catch (err: any) {
      // Fall through to direct Supabase Storage upload only when /api/uploads is absent or network-unavailable
      if (err?.message && err.message !== 'Failed to fetch') {
        throw err;
      }
    }

    const client = requireSupabaseClient();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'png';
    const filePath = `${user.id}/avatar-${Date.now()}.${ext}`;

    const { error: storageError } = await client.storage
      .from('avatars')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true,
        contentType: file.type,
      });

    if (storageError) {
      throw new Error(
        storageError.message ||
          'Failed to upload avatar. Ensure the "avatars" storage bucket is configured.'
      );
    }

    const { data: publicData } = client.storage.from('avatars').getPublicUrl(filePath);
    if (!publicData?.publicUrl) {
      throw new Error('Uploaded avatar but could not resolve public URL.');
    }

    return publicData.publicUrl;
  };

  const activateArtistProfile = async (
    data: ActivateArtistInput
  ): Promise<{ profile: Profile; artist: Artist }> => {
    if (!accessToken) {
      throw new Error('You must be signed in to activate an artist profile.');
    }

    const res = await fetch('/api/profiles/activate-artist', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${accessToken}`,
      },
      body: JSON.stringify(data),
    });

    const json = await res.json().catch(() => ({}));
    if (!res.ok || !json.profile || !json.artist) {
      throw new Error(json.error || json.message || 'Failed to activate artist profile.');
    }

    setProfile(json.profile);
    setArtistProfile(json.artist);

    return {
      profile: json.profile,
      artist: json.artist,
    };
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        artistProfile,
        session,
        accessToken,
        loading,
        supabaseConfigured,
        isPasswordRecovery,
        clearPasswordRecovery,
        signUp,
        signIn,
        signOut,
        requestPasswordReset,
        updatePassword,
        updateProfile,
        uploadAvatar,
        activateArtistProfile,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
};
