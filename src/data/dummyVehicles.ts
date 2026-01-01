export interface Vehicle {
    id: string;
    title: string;
    price: number;
    condition: 'New' | 'Used' | 'Damaged' | 'As-Is';
    year: number;
    make: string;
    model: string;
    mileage: number;
    image: string;
    location: string;
    endTime?: string; // For auctions
    bids?: number;
}

export const DUMMY_VEHICLES: Vehicle[] = [
    {
        id: '1',
        title: '2020 Toyota Axio',
        price: 1500000,
        condition: 'Used',
        year: 2020,
        make: 'Toyota',
        model: 'Axio',
        mileage: 45000,
        image: 'https://images.unsplash.com/photo-1583121274602-3e2820c69888?auto=format&fit=crop&q=80',
        location: 'Kingston',
    },
    {
        id: '2',
        title: '2023 Honda Civic',
        price: 3500000,
        condition: 'New',
        year: 2023,
        make: 'Honda',
        model: 'Civic',
        mileage: 100,
        image: 'https://images.unsplash.com/photo-1605559424843-9e4c228bf1c2?auto=format&fit=crop&q=80',
        location: 'Montego Bay',
    },
    {
        id: '3',
        title: '2018 Subaru Impreza (Wrecked)',
        price: 600000,
        condition: 'Damaged',
        year: 2018,
        make: 'Subaru',
        model: 'Impreza',
        mileage: 60000,
        image: 'https://images.unsplash.com/photo-1619405399517-d7fce0f13302?auto=format&fit=crop&q=80',
        location: 'Mandeville',
        endTime: new Date(Date.now() + 86400000).toISOString(), // 24h from now
        bids: 12,
    },
    {
        id: '4',
        title: '2015 BMW 3 Series',
        price: 2200000,
        condition: 'Used',
        year: 2015,
        make: 'BMW',
        model: '3 Series',
        mileage: 72000,
        image: 'https://images.unsplash.com/photo-1555215695-3004980adade?auto=format&fit=crop&q=80',
        location: 'Portmore',
    },
];
