/**
 * In-memory database service
 * Stores all app data - will be replaced with a real database later
 */

export interface User {
  id: string;
  email: string;
  password: string;
  name: string;
  phone: string;
  createdAt: Date;
}

export interface Order {
  id: string;
  userId: string;
  restaurantId: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  total: number;
  status: 'pending' | 'confirmed' | 'preparing' | 'out_for_delivery' | 'delivered' | 'cancelled';
  deliveryAddress: string;
  createdAt: Date;
  estimatedDeliveryTime?: Date;
}

export interface OrderItem {
  menuItemId: string;
  name: string;
  price: number;
  quantity: number;
}

class Database {
  private users: Map<string, User> = new Map();
  private orders: Map<string, Order> = new Map();
  private orderIdCounter = 1000;
  private userIdCounter = 100;

  addUser(user: Omit<User, 'id' | 'createdAt'>): User {
    const id = `user_${this.userIdCounter++}`;
    const newUser: User = { ...user, id, createdAt: new Date() };
    this.users.set(id, newUser);
    return newUser;
  }

  getUserByEmail(email: string): User | undefined {
    return Array.from(this.users.values()).find((u) => u.email === email);
  }

  getUserById(id: string): User | undefined {
    return this.users.get(id);
  }

  updateUser(id: string, updates: Partial<User>): User | undefined {
    const user = this.users.get(id);
    if (!user) return undefined;
    const updated = { ...user, ...updates };
    this.users.set(id, updated);
    return updated;
  }

  getAllUsers(): User[] {
    return Array.from(this.users.values());
  }

  addOrder(order: Omit<Order, 'id' | 'createdAt'>): Order {
    const id = `order_${this.orderIdCounter++}`;
    const newOrder: Order = { ...order, id, createdAt: new Date() };
    this.orders.set(id, newOrder);
    return newOrder;
  }

  getOrderById(id: string): Order | undefined {
    return this.orders.get(id);
  }

  getOrdersByUserId(userId: string): Order[] {
    return Array.from(this.orders.values()).filter((o) => o.userId === userId);
  }

  updateOrderStatus(id: string, status: Order['status'], estimatedDeliveryTime?: Date): Order | undefined {
    const order = this.orders.get(id);
    if (!order) return undefined;
    const updated = { ...order, status, estimatedDeliveryTime: estimatedDeliveryTime || order.estimatedDeliveryTime };
    this.orders.set(id, updated);
    return updated;
  }

  getAllOrders(): Order[] {
    return Array.from(this.orders.values());
  }
}

export const db = new Database();
