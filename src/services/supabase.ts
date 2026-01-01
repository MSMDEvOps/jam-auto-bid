import 'react-native-url-polyfill/auto';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createClient } from '@supabase/supabase-js';

// App Configuration
const SUPABASE_URL = 'https://vezszwcrgxoytlirbbrv.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZlenN6d2NyZ3hveXRsaXJiYnJ2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjcyMDIyMTMsImV4cCI6MjA4Mjc3ODIxM30.pActxF35ozGv99TgBqj8le3iGxHO2dQU1pV5_N4ox2k';

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: {
        storage: AsyncStorage,
        autoRefreshToken: true,
        persistSession: true,
        detectSessionInUrl: false,
    },
});
