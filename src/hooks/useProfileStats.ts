import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../services/supabase';
import { useAuthStore } from '../store/authStore';

export interface ProfileStats {
    total_ads: number;
    total_views: number;
    items_sold: number;
}

export function useProfileStats() {
    const { user } = useAuthStore();
    const [stats, setStats] = useState<ProfileStats>({
        total_ads: 0,
        total_views: 0,
        items_sold: 0,
    });
    const [loading, setLoading] = useState(true);

    const fetchStats = useCallback(async () => {
        if (!user) return;

        try {
            const { data, error } = await supabase.rpc('get_user_profile_stats', {
                p_user_id: user.id
            });

            if (error) {
                console.error('Error fetching profile stats:', error);
            } else if (data) {
                setStats(data);
            }
        } catch (error) {
            console.error('Unexpected error fetching stats:', error);
        } finally {
            setLoading(false);
        }
    }, [user]);

    useEffect(() => {
        fetchStats();
    }, [fetchStats]);

    return { stats, loading, refetch: fetchStats };
}
