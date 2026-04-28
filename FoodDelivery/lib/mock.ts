export const RESTAURANTS = [
  {
    id: 'r1',
    name: 'Burger Haven',
    rating: 4.8,
    cuisine: 'Fast Food',
    priceLevel: 2,
    distance: '1.3 km',
    deliveryTime: '15-25 min',
    image: {
      uri: 'https://images.unsplash.com/photo-1568901346375-23c9450c58cd?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    id: 'r2',
    name: 'Sushi Delight',
    rating: 4.7,
    cuisine: 'Japanese',
    priceLevel: 3,
    distance: '2.0 km',
    deliveryTime: '20-30 min',
    image: {
      uri: 'https://images.unsplash.com/photo-1579871494447-9811cf80d66c?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    id: 'r3',
    name: 'Spice House',
    rating: 4.6,
    cuisine: 'Filipino',
    priceLevel: 2,
    distance: '1.1 km',
    deliveryTime: '20-30 min',
    image: {
      uri: 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=1000&q=80',
    },
  },
  {
    id: 'r4',
    name: 'K-Town Grill',
    rating: 4.5,
    cuisine: 'Korean',
    priceLevel: 2,
    distance: '2.8 km',
    deliveryTime: '25-35 min',
    image: {
      uri: 'https://images.unsplash.com/photo-1553163147-622ab57be1c7?auto=format&fit=crop&w=1000&q=80',
    },
  },
];

export const MENU = {
  r1: [
    { id: 'm1', name: 'Cheeseburger', price: 220, description: 'Grilled beef patty with cheese.' },
    { id: 'm2', name: 'Loaded Fries', price: 120, description: 'Crispy fries with cheese sauce.' },
  ],
  r2: [
    { id: 'm3', name: 'Salmon Maki', price: 280, description: 'Fresh salmon sushi roll.' },
    { id: 'm4', name: 'Chicken Katsu', price: 260, description: 'Crispy katsu with rice.' },
  ],
  r3: [
    { id: 'm5', name: 'Chicken Inasal', price: 190, description: 'Chargrilled chicken with rice.' },
    { id: 'm6', name: 'Pancit Canton', price: 160, description: 'Stir-fried noodles with veggies.' },
  ],
  r4: [
    { id: 'm7', name: 'Bibimbap', price: 240, description: 'Rice bowl with vegetables and egg.' },
    { id: 'm8', name: 'Korean Fried Chicken', price: 320, description: 'Crispy chicken with spicy glaze.' },
  ],
};

export const SAMPLE_ADDRESS = {
  id: 'a1',
  label: 'Home',
  details: '123 Main St, City',
};
