export type AuthStackParamList = {
    Login: undefined;
    Signup: undefined;
    VerifyEmail: { email: string };
};

export type RootStackParamList = {
    Auth: undefined;
    Main: undefined;
    VehicleDetail: { vehicle: import('../data/dummyVehicles').Vehicle };
    PartDetail: { part: import('../data/dummyParts').Part };
    Chat: { conversationId?: string; recipientId?: string; subject?: string };
    AuctionDetail: { vehicle: import('../data/dummyVehicles').Vehicle };
    Negotiation: {
        vehicle?: import('../data/dummyVehicles').Vehicle;
        conversationId?: string;
        otherUserName?: string;
        subjectType?: 'vehicle' | 'part';
    };
    AdminDashboard: undefined;
    AddListing: undefined;
    UserManagement: undefined;
    ManageListings: undefined;
    PostAd: undefined;
    FinalizeAuction: { vehicleId: string };
    CompleteProfile: undefined;
};

export type MainTabParamList = {
    Home: undefined;
    Auctions: undefined;
    Parts: undefined;
    Inbox: undefined;
    Profile: undefined;
};
