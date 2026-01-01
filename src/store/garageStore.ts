import { create } from 'zustand';
import { supabase } from '../services/supabase';
import { Alert } from 'react-native';

export interface GarageVehicle {
    id: string;
    year: number;
    make: string;
    model: string;
    trim?: string;
    nickname?: string;
}

interface GarageState {
    vehicles: GarageVehicle[];
    isLoading: boolean;
    activeVehicleId: string | undefined; // For parts filtering
    fetchGarage: () => Promise<void>;
    addVehicle: (vehicle: Omit<GarageVehicle, 'id'>) => Promise<boolean>;
    removeVehicle: (id: string) => Promise<void>;
    setActiveVehicle: (id: string | undefined) => void;
}

export const useGarageStore = create<GarageState>((set, get) => ({
    vehicles: [],
    isLoading: false,
    activeVehicleId: undefined,

    fetchGarage: async () => {
        set({ isLoading: true });
        const { data: session } = await supabase.auth.getSession();
        if (!session.session?.user) {
            set({ vehicles: [], isLoading: false });
            return;
        }

        const { data, error } = await supabase
            .from('user_garage')
            .select('*')
            .order('created_at', { ascending: false });

        if (error) {
            console.error('Error fetching garage:', error);
            Alert.alert('Error', 'Failed to load your garage.');
        } else {
            set({ vehicles: data as GarageVehicle[] });
            // Set first vehicle as active if none selected
            if (data && data.length > 0 && !get().activeVehicleId) {
                set({ activeVehicleId: data[0].id });
            }
        }
        set({ isLoading: false });
    },

    addVehicle: async (vehicle) => {
        const { vehicles } = get();
        if (vehicles.length >= 5) {
            Alert.alert('Garage Full', 'You can only add up to 5 vehicles.');
            return false;
        }

        const { data: session } = await supabase.auth.getSession();
        if (!session.session?.user) {
            Alert.alert('Error', 'You must be logged in to add vehicles.');
            return false;
        }

        set({ isLoading: true });
        const { data, error } = await supabase
            .from('user_garage')
            .insert([{
                user_id: session.session.user.id,
                ...vehicle
            }])
            .select()
            .single();

        if (error) {
            console.error('Error adding vehicle:', error);
            if (error.message.includes('Garage limit reached')) {
                Alert.alert('Garage Full', 'You have reached the limit of 5 vehicles.');
            } else {
                Alert.alert('Error', 'Failed to add vehicle.');
            }
            set({ isLoading: false });
            return false;
        }

        set((state) => ({
            vehicles: [data as GarageVehicle, ...state.vehicles],
            isLoading: false,
            activeVehicleId: data.id // Auto-select new vehicle
        }));
        return true;
    },

    removeVehicle: async (id) => {
        const { error } = await supabase
            .from('user_garage')
            .delete()
            .eq('id', id);

        if (error) {
            console.error('Error removing vehicle:', error);
            Alert.alert('Error', 'Failed to remove vehicle.');
        } else {
            set((state) => ({
                vehicles: state.vehicles.filter(v => v.id !== id),
                activeVehicleId: state.activeVehicleId === id ? undefined : state.activeVehicleId
            }));
        }
    },

    setActiveVehicle: (id) => set({ activeVehicleId: id }),
}));
