export const riderProfile = {
  id: 'r1',
  name: 'Alex Rider',
  phone: '+1 555 987 654',
  vehicle: 'Scooter',
  plate: 'RDR-1234',
  rating: 4.9,
  deliveries: 1240,
  avatar: null,
};

export const restaurants = [
  { id: 'res1', name: 'Sushi House', coords: { latitude: 37.78825, longitude: -122.4324 } },
  { id: 'res2', name: 'Pizza Plaza', coords: { latitude: 37.7897, longitude: -122.435 } },
];

export const customers = [
  { id: 'cus1', name: 'John Doe', coords: { latitude: 37.7905, longitude: -122.434 }, address: '123 Market St' },
  { id: 'cus2', name: 'Jane Smith', coords: { latitude: 37.7875, longitude: -122.430 }, address: '456 Mission St' },
];

export const orders = [
  { id: 'ORD-1001', restaurant: restaurants[0], customer: customers[0], earnings: 5.5, pickupDistance: '0.6 km', customerDistance: '2.1 km', status: 'available', items: [{ name: 'Salmon Roll', qty: 2 }, { name: 'Miso Soup', qty: 1 }] },
  { id: 'ORD-1002', restaurant: restaurants[1], customer: customers[1], earnings: 7.75, pickupDistance: '1.2 km', customerDistance: '3.4 km', status: 'available', items: [{ name: 'Margherita', qty: 1 }] },
  { id: 'ORD-0999', restaurant: restaurants[0], customer: customers[1], earnings: 6.0, pickupDistance: '0.3 km', customerDistance: '1.1 km', status: 'delivered', items: [{ name: 'Tuna Roll', qty: 1 }] },
];

export const earnings = [
  { id: 'e1', title: 'Today', amount: 64.5 },
  { id: 'e2', title: 'This Week', amount: 420.75 },
  { id: 'e3', title: 'This Month', amount: 1789.25 },
];

export const notifications = [
  { id: 'n1', title: 'New order available', body: 'ORD-1002 is nearby' },
  { id: 'n2', title: 'Payment received', body: '₱12.50 added to wallet' },
  { id: 'n3', title: 'Order cancelled', body: 'ORD-0998 was cancelled by restaurant' },
];
