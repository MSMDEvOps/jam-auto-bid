/**
 * Helper utilities for User/Profile logic
 */

export interface Profile {
    id: string;
    full_name?: string;
    email?: string;
    account_type?: 'personal' | 'business';
    business_name?: string;
    avatar_url?: string;
    // ... any other fields
}

/**
 * Returns the appropriate display name for a user.
 * If account_type is 'business', returns business_name (or full_name if missing).
 * Otherwise returns full_name.
 */
export const getDisplayName = (profile: any) => { // Using any to be flexible with join results
    if (!profile) return 'Unknown User';

    // Handle Supabase join structure where profile might be nested or flat
    const p = profile.profiles || profile;

    if (p.account_type === 'business' && p.business_name) {
        return p.business_name;
    }
    return p.full_name || 'Jam User';
};
