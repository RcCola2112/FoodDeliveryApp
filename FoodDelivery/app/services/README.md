# Backend Services Architecture

This folder contains the backend logic for the FoodDelivery app. All services are currently in-memory and will be replaced with API calls later when the backend database is set up.

## Services Overview

### 1. **Database Service** (`database.ts`)
In-memory data storage for users, orders, and other entities.

**Key Methods:**
- `addUser()` - Create a new user
- `getUserByEmail()`, `getUserById()` - Retrieve users
- `updateUser()` - Update user info
- `addOrder()` - Create an order
- `getOrdersByUserId()` - Get user's orders
- `updateOrderStatus()` - Update order status

---

### 2. **Auth Service** (`auth.ts`)
Handles authentication, sign up, sign in, and session management.

**Key Methods:**
- `signup(email, password, name, phone)` - Register a new user
- `signin(email, password)` - Log in a user
- `signout()` - Log out current user
- `getCurrentUser()` - Get authenticated user
- `isAuthenticated()` - Check if user is logged in
- `restoreSession(token)` - Restore session from token

**Usage:**
```typescript
import { authService } from '@/app/(services)';

// Sign up
const response = authService.signup('user@email.com', 'password123', 'John', '1234567890');

// Sign in
const response = authService.signin('user@email.com', 'password123');

// Check if logged in
if (authService.isAuthenticated()) {
  const user = authService.getCurrentUser();
}
```

---

### 3. **User Service** (`users.ts`)
Manages user profiles and account settings.

**Key Methods:**
- `getCurrentProfile()` - Get authenticated user's profile
- `updateProfile()` - Update user info (name, phone, email)
- `changePassword()` - Change password
- `getUserById()` - Get user by ID

**Usage:**
```typescript
import { userService } from '@/app/(services)';

// Update profile
const response = userService.updateProfile({
  name: 'Jane Doe',
  phone: '9876543210'
});

// Change password
const response = userService.changePassword('oldPassword', 'newPassword');
```

---

### 4. **Restaurant Service** (`restaurants.ts`)
Handles restaurant data, search, and menu retrieval.

**Key Methods:**
- `getAllRestaurants()` - Get all restaurants
- `getRestaurantById(id)` - Get specific restaurant
- `searchRestaurants(query)` - Search by name/cuisine
- `filterByCuisine(cuisine)` - Filter by cuisine type
- `getRestaurantMenu(restaurantId)` - Get restaurant's menu
- `getMenuItem(restaurantId, itemId)` - Get specific menu item

**Usage:**
```typescript
import { restaurantService } from '@/app/(services)';

// Get all restaurants
const restaurants = restaurantService.getAllRestaurants();

// Search restaurants
const results = restaurantService.searchRestaurants('pizza');

// Get menu for a restaurant
const menu = restaurantService.getRestaurantMenu('restaurant_id');

// Get a specific menu item
const item = restaurantService.getMenuItem('restaurant_id', 'item_id');
```

---

### 5. **Order Service** (`orders.ts`)
Handles order creation, retrieval, and status tracking.

**Key Methods:**
- `createOrder(request)` - Create a new order
- `getUserOrders()` - Get orders for current user
- `getOrderById(orderId)` - Get specific order
- `cancelOrder(orderId)` - Cancel an order
- `getOrderStatus(orderId)` - Get order status
- `getEstimatedDeliveryTime(orderId)` - Get ETA

**Usage:**
```typescript
import { orderService } from '@/app/(services)';

// Create an order
const response = orderService.createOrder({
  restaurantId: '1',
  items: [{ menuItemId: 'item_1', name: 'Pizza', price: 299, quantity: 2 }],
  subtotal: 598,
  deliveryFee: 50,
  serviceFee: 30,
  deliveryAddress: '123 Main St'
});

// Get user's orders
const orders = orderService.getUserOrders();

// Get order details
const order = orderService.getOrderById('order_id');
```

**Order Status Flow:**
- `pending` → `confirmed` → `preparing` → `out_for_delivery` → `delivered`

---

### 6. **Payment Service** (`payment.ts`)
Processes payments and handles transaction records.

**Key Methods:**
- `processPayment(request)` - Process a payment
- `getPaymentStatus(orderId)` - Get payment status
- `refundPayment(orderId)` - Refund a payment
- `validatePaymentMethod()` - Validate payment method
- `getSupportedPaymentMethods()` - Get available payment options

**Supported Payment Methods:**
- Credit Card
- Debit Card
- Digital Wallet
- UPI

**Usage:**
```typescript
import { paymentService } from '@/app/(services)';

// Process payment with credit card
const response = paymentService.processPayment({
  orderId: 'order_123',
  amount: 678,
  paymentMethod: { id: '1', type: 'credit_card', name: 'My Card' },
  cardDetails: {
    number: '4532123456789876',
    cvv: '123',
    expiryDate: '12/25'
  }
});

// Get payment methods
const methods = paymentService.getSupportedPaymentMethods();
```

---

### 7. **Delivery Service** (`delivery.ts`)
Tracks delivery status and calculates delivery fees/times.

**Key Methods:**
- `getDeliveryInfo(orderId)` - Get delivery details
- `createDeliveryRecord()` - Create delivery for order
- `estimateDeliveryTime(distance)` - Estimate ETA
- `calculateDeliveryFee(distance)` - Calculate delivery fee
- `getActiveDeliveries()` - Get ongoing deliveries
- `cancelDelivery(orderId)` - Cancel delivery

**Usage:**
```typescript
import { deliveryService } from '@/app/(services)';

// Estimate delivery time
const eta = deliveryService.estimateDeliveryTime('2.5 km');

// Calculate delivery fee
const fee = deliveryService.calculateDeliveryFee('2.5 km');

// Get delivery info
const delivery = deliveryService.getDeliveryInfo('order_123');
```

**Delivery Status Flow:**
- `pending` → `assigned` → `picked_up` → `on_the_way` → `delivered`

---

## Migration to Backend API

When you're ready to add a backend database, follow these steps:

1. **Replace Database Service**: Replace in-memory storage with API calls
2. **Update Auth Service**: Use token-based authentication (JWT)
3. **Update Order Service**: Fetch from backend endpoints
4. **Keep Service Interfaces**: Don't change method signatures
5. **Error Handling**: Add proper error handling for network failures

### Example Migration Pattern:

```typescript
// Before (in-memory)
createOrder(request: CreateOrderRequest): OrderResponse {
  const order = db.addOrder(order);
  return { success: true, order };
}

// After (with API)
async createOrder(request: CreateOrderRequest): Promise<OrderResponse> {
  const response = await fetch('/api/orders', {
    method: 'POST',
    body: JSON.stringify(request),
    headers: { 'Authorization': `Bearer ${authService.getCurrentToken()}` }
  });
  const data = await response.json();
  return data;
}
```

---

## Mock Data Simulation

Services include:
- **Automatic order status transitions** - Orders progress through statuses automatically
- **Delivery tracking simulation** - Delivery status updates over time
- **Payment processing mock** - 95% success rate
- **Mock menu data** - Sample items per restaurant

All simulations use `setTimeout` to mimic real-world delays. These can be removed when connected to a real backend.

---

## Notes

- **No Database Required**: All data persists only during app session
- **No Real Payments**: Payment processing is mocked
- **No Real Location**: Delivery tracking uses mock data
- **Single User Session**: Only one user can be logged in at a time
- **Future Enhancement**: Add local storage for persistence between sessions

---

For questions or updates, refer to the individual service files.
