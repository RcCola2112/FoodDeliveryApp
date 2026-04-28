export type Coordinates = {
  latitude: number;
  longitude: number;
};

export type RiderSession = {
  token: string;
  userId: string;
  riderProfileId: string;
  name: string;
  email: string | null;
  phone: string | null;
  role?: string | null;
  roleId?: string | null;
  onShift: boolean;
  rating: number;
  vehicle: Record<string, unknown>;
  status: string;
};

export type RiderOrderItem = {
  name: string;
  qty: number;
  unitPrice?: number;
  lineTotal?: number;
  options?: Record<string, unknown> | null;
};

export type RiderOrder = {
  id: string;
  status: string;
  earnings: number;
  pickupDistance: string;
  customerDistance: string;
  restaurant: {
    id: string;
    name: string;
    address: string;
    coords: Coordinates | null;
  };
  customer: {
    id: string;
    name: string;
    address: string;
    coords: Coordinates | null;
  };
  assignmentStatus?: string | null;
  acceptedAt?: string | null;
  pickedUpAt?: string | null;
  deliveredAt?: string | null;
  instructions?: string;
  items?: RiderOrderItem[];
  total?: number;
  subtotal?: number;
  deliveryFee?: number;
  currency?: string;
  placedAt?: string;
  riderName?: string | null;
  riderPhone?: string | null;
  customerPhone?: string | null;
  deliveryProof?: {
    imageUrl: string;
    notes?: string | null;
    latitude?: number | null;
    longitude?: number | null;
    uploadedAt?: string | null;
  } | null;
};

export type RiderHomeData = {
  online: boolean;
  stats: {
    ordersToday: number;
    earningsToday: number;
    earningsMonth?: number;
    earningsWeek?: number;
    activityMonth?: number;
    rating: number;
  };
  availableOrders: RiderOrder[];
  mapRestaurants: Array<{
    id: string;
    name: string;
    coords: Coordinates | null;
  }>;
};

export type RiderOrdersData = {
  active: RiderOrder[];
  history: RiderOrder[];
};

export type RiderEarningsData = {
  cards: Array<{
    id: string;
    title: string;
    amount: number;
  }>;
  recentDeliveries: RiderOrder[];
};

export type RiderNotification = {
  id: string;
  title: string;
  body: string;
  channel?: string | null;
  status?: string | null;
  created_at?: string;
};

export type RiderProfile = {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  profilePicture?: string | null;
  vehicle: string;
  plate: string;
  rating: number;
  deliveries: number;
  status: string;
  onShift: boolean;
};