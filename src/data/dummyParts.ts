export interface PartCompatibility {
    make: string;
    model: string;
    yearStart: number;
    yearEnd: number;
}

export interface Part {
    id: string;
    title: string;
    category: 'Engine' | 'Body' | 'Electrical' | 'Suspension' | 'Interiors' | 'Wheels' | 'Lighting' | 'Maintenance';
    price: number;
    condition: 'New OEM' | 'Aftermarket' | 'Used - Like New' | 'Used - Good' | 'Salvage';
    stock_quantity: number;
    part_number: string;
    compatibility: PartCompatibility[];
    image_url: string; // Renamed from image
    images?: string[];
    description: string;
    rating: number;
    reviews: number;
    seller_id?: string; // Added for compatibility with DB
    seller_phone?: string;
    created_at?: string;
    view_count?: number;
    seller_name?: string; // Appended via join
}

export const DUMMY_PARTS: Part[] = [
    {
        id: 'p1',
        title: 'Toyota Corolla 2014-2019 Headlight Assembly (Right)',
        category: 'Lighting',
        price: 15000,
        condition: 'Used - Like New',
        stock_quantity: 4,
        part_number: '81110-02E60',
        compatibility: [
            { make: 'Toyota', model: 'Corolla', yearStart: 2014, yearEnd: 2019 }
        ],
        image_url: 'https://images.unsplash.com/photo-1606764532650-da0864293806?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        description: 'Genuine OEM right side headlight assembly. No cracks, clear lens. Removed from a low mileage vehicle.',
        rating: 4.8,
        reviews: 12
    },
    {
        id: 'p2',
        title: 'Honda Civic Brake Pads - Front Set',
        category: 'Maintenance',
        price: 4500,
        condition: 'New OEM',
        stock_quantity: 20,
        part_number: '45022-T2F-A01',
        compatibility: [
            { make: 'Honda', model: 'Civic', yearStart: 2016, yearEnd: 2021 },
            { make: 'Honda', model: 'Accord', yearStart: 2013, yearEnd: 2017 }
        ],
        image_url: 'https://images.unsplash.com/photo-1486262715619-67b85e0b08d3?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        description: 'Brand new OEM Honda brake pads. Includes shims and grease. High performance and quiet stopping power.',
        rating: 5.0,
        reviews: 45
    },
    {
        id: 'p3',
        title: 'Universal 12V Car Battery - 650 CCA',
        category: 'Electrical',
        price: 18000,
        condition: 'New OEM',
        stock_quantity: 15,
        part_number: 'BAT-650-UNI',
        compatibility: [
            { make: 'Universal', model: 'Universal', yearStart: 1990, yearEnd: 2024 }
        ],
        image_url: 'https://plus.unsplash.com/premium_photo-1661380486018-c0b72c21960e?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        description: 'Heavy duty maintenance free battery. 2 year warranty. Fits most mid-size sedans and SUVs.',
        rating: 4.5,
        reviews: 8
    },
    {
        id: 'p4',
        title: 'Subaru Impreza WRX STI Spoiler',
        category: 'Body',
        price: 35000,
        condition: 'Used - Good',
        stock_quantity: 1,
        part_number: '96061VA000NN',
        compatibility: [
            { make: 'Subaru', model: 'Impreza', yearStart: 2015, yearEnd: 2020 },
            { make: 'Subaru', model: 'WRX', yearStart: 2015, yearEnd: 2020 }
        ],
        image_url: 'https://images.unsplash.com/photo-1494976388531-d1058494cdd8?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        description: 'Original STI wing. painted WR Blue. Has minor scratches on the underside, otherwise perfect condition.',
        rating: 4.9,
        reviews: 3
    },
    {
        id: 'p5',
        title: 'Synthetic Motor Oil 5W-30 - 5 Gallon',
        category: 'Maintenance',
        price: 8500,
        condition: 'New OEM',
        stock_quantity: 50,
        part_number: 'OIL-5W30-SYN',
        compatibility: [
            { make: 'Universal', model: 'Universal', yearStart: 1900, yearEnd: 2025 }
        ],
        image_url: 'https://images.unsplash.com/photo-1579051888496-6e42841498b5?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        description: 'Full synthetic formula for advanced protection against engine wear.',
        rating: 4.7,
        reviews: 156
    },
    {
        id: 'p6',
        title: '17" Alloy Rim - Matte Black',
        category: 'Wheels',
        price: 22000,
        condition: 'Aftermarket',
        stock_quantity: 12,
        part_number: 'WHEEL-17-BLK',
        compatibility: [
            { make: 'Universal', model: 'Universal', yearStart: 2000, yearEnd: 2025 }
        ],
        image_url: 'https://images.unsplash.com/photo-1599814522923-d38d35661445?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80',
        description: 'Sporty matte black finish. Ensure bolt pattern matches your vehicle before purchasing.',
        rating: 4.2,
        reviews: 5
    }
];

export const PART_CATEGORIES = [
    { id: 'all', label: 'All Parts' },
    { id: 'Maintenance', label: 'Maintenance' },
    { id: 'Body', label: 'Body Parts' },
    { id: 'Engine', label: 'Engine' },
    { id: 'Electrical', label: 'Electrical' },
    { id: 'Wheels', label: 'Wheels & Tires' },
    { id: 'Lighting', label: 'Lighting' },
    { id: 'Interiors', label: 'Interior' },
    { id: 'Suspension', label: 'Suspension' },
];
