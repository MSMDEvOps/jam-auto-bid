import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { Session, User } from '@supabase/supabase-js';
import { Alert } from 'react-native';

interface AuthState {
    user: User | null;
    session: Session | null;
    profile: any | null; // Profile data from 'profiles' table
    isLoading: boolean;
    isAuthenticated: boolean;

    // Actions
    signInWithOtp: (email: string) => Promise<boolean>;
    verifyOtp: (email: string, token: string) => Promise<boolean>;
    signOut: () => Promise<void>;
    checkSession: () => Promise<void>;
    signInWithPassword: (email: string, password: string) => Promise<boolean>;
    completeSignup: (password: string) => Promise<boolean>;
    refreshProfile: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
    user: null,
    session: null,
    profile: null,
    isLoading: true,
    isAuthenticated: false,

    signInWithOtp: async (email: string) => {
        set({ isLoading: true });
        const { error } = await supabase.auth.signInWithOtp({
            email,
            options: {
                shouldCreateUser: true, // Auto-signup
            },
        });

        set({ isLoading: false });
        if (error) {
            console.error('OTP Error:', error);
            Alert.alert('Login Failed', error.message);
            return false;
        }
        return true;
    },

    verifyOtp: async (email: string, token: string) => {
        set({ isLoading: true });
        const { data, error } = await supabase.auth.verifyOtp({
            email,
            token,
            type: 'email',
        });

        if (error) {
            console.error('Verify Error:', error);
            Alert.alert('Verification Failed', error.message);
            set({ isLoading: false });
            return false;
        }

        if (data.session) {
            // Fetch or Create Profile
            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', data.session.user.id)
                .single();

            // If no profile exists (first login), create one placeholder
            if (!profile) {
                await supabase.from('profiles').insert([{
                    id: data.session.user.id,
                    email: data.session.user.email,
                }]);
            }

            set({
                user: data.user,
                session: data.session,
                profile: profile,
                isAuthenticated: true,
                isLoading: false
            });
            return true;
        }
        set({ isLoading: false });
        return false;
    },

    signOut: async () => {
        await supabase.auth.signOut();
        set({ user: null, session: null, profile: null, isAuthenticated: false });
    },

    checkSession: async () => {
        set({ isLoading: true });

        try {
            const { data, error } = await supabase.auth.getSession();

            if (error) {
                console.log('Session check error, logging out:', error.message);
                throw error;
            }

            if (data.session) {
                const { data: profile } = await supabase
                    .from('profiles')
                    .select('*')
                    .eq('id', data.session.user.id)
                    .single();

                set({
                    user: data.session.user,
                    session: data.session,
                    profile: profile || null, // Handle missing profile gracefully
                    isAuthenticated: true
                });
            } else {
                // No session found
                set({ user: null, session: null, profile: null, isAuthenticated: false });
            }
        } catch (error) {
            // Force sign out on error to clear stale state
            await supabase.auth.signOut();
            set({ user: null, session: null, profile: null, isAuthenticated: false });
        } finally {
            set({ isLoading: false });
        }
    },
    completeSignup: async (password: string) => {
        set({ isLoading: true });
        const { error: updateError } = await supabase.auth.updateUser({ password });

        if (updateError) {
            Alert.alert('Error', updateError.message);
            set({ isLoading: false });
            return false;
        }

        // Mark profile as complete
        const { error: profileError } = await supabase
            .from('profiles')
            .update({ password_set: true })
            .eq('id', get().user?.id);

        if (profileError) {
            console.error('Profile Update Error:', profileError);
            // Non-blocking, but good to know
        }

        // Update local state
        set(state => ({
            profile: { ...state.profile, password_set: true },
            isLoading: false
        }));
        return true;
    },
    refreshProfile: async () => {
        const user = get().user;
        if (!user) return;

        try {
            const { data: profile, error } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', user.id)
                .single();

            if (profile) {
                set({ profile });
            }
        } catch (error) {
            console.error('Error refreshing profile:', error);
        }
    },
    signInWithPassword: async (email, password) => {
        set({ isLoading: true });
        const { data, error } = await supabase.auth.signInWithPassword({
            email,
            password,
        });

        if (error) {
            Alert.alert('Login Failed', error.message);
            set({ isLoading: false });
            return false;
        }

        if (data.session) {
            const { data: profile } = await supabase
                .from('profiles')
                .select('*')
                .eq('id', data.session.user.id)
                .single();

            set({
                user: data.session.user,
                session: data.session,
                profile: profile,
                isAuthenticated: true,
                isLoading: false
            });
            return true;
        }
        set({ isLoading: false });
        return false;
    },
}));
