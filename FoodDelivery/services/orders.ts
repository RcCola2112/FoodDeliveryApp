/**
 * Order service
 * Handles order creation, retrieval, and status updates
 */

import { authService } from './auth';
import { db, type Order, type OrderItem } from './database';

export interface CreateOrderRequest {
  restaurantId: string;
  items: OrderItem[];
  subtotal: number;
  deliveryFee: number;
  serviceFee: number;
  deliveryAddress: string;
}

export interface OrderResponse {
  success: boolean;
  message: string;
  order?: Order;
}

class OrderService {
  createOrder(request: CreateOrderRequest): OrderResponse {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      return { success: false, message: 'User not authenticated' };
    }

    if (!request.restaurantId || !request.items || request.items.length === 0) {
      return { success: false, message: 'Invalid order data' };
    }

    const total = request.subtotal + request.deliveryFee + request.serviceFee;

    try {
      const order: Omit<Order, 'id' | 'createdAt'> = {
        userId: currentUser.id,
        restaurantId: request.restaurantId,
        items: request.items,
        subtotal: request.subtotal,
        deliveryFee: request.deliveryFee,
        serviceFee: request.serviceFee,
        total,
        status: 'pending',
        deliveryAddress: request.deliveryAddress,
      };

      const createdOrder = db.addOrder(order);

      setTimeout(() => {
        db.updateOrderStatus(createdOrder.id, 'confirmed', new Date(Date.now() + 30 * 60000));
      }, 2000);

      setTimeout(() => {
        db.updateOrderStatus(createdOrder.id, 'preparing');
      }, 5000);

      setTimeout(() => {
        db.updateOrderStatus(createdOrder.id, 'out_for_delivery', new Date(Date.now() + 20 * 60000));
      }, 10000);

      setTimeout(() => {
        db.updateOrderStatus(createdOrder.id, 'delivered', new Date());
      }, 20000);

      return {
        success: true,
        message: 'Order created successfully',
        order: createdOrder,
      };
    } catch {
      return { success: false, message: 'Failed to create order' };
    }
  }

  getUserOrders(): Order[] {
    const currentUser = authService.getCurrentUser();
    if (!currentUser) {
      return [];
    }
    return db.getOrdersByUserId(currentUser.id);
  }

  getOrderById(orderId: string): Order | undefined {
    const order = db.getOrderById(orderId);
    const currentUser = authService.getCurrentUser();

    if (order && order.userId === currentUser?.id) {
      return order;
    }

    return undefined;
  }

  cancelOrder(orderId: string): OrderResponse {
    const order = this.getOrderById(orderId);
    if (!order) {
      return { success: false, message: 'Order not found' };
    }

    if (order.status !== 'pending' && order.status !== 'confirmed') {
      return { success: false, message: 'Order cannot be cancelled at this stage' };
    }

    const updated = db.updateOrderStatus(orderId, 'cancelled');
    return {
      success: true,
      message: 'Order cancelled successfully',
      order: updated,
    };
  }

  getOrderStatus(orderId: string): string | null {
    const order = this.getOrderById(orderId);
    return order?.status || null;
  }

  getEstimatedDeliveryTime(orderId: string): Date | null {
    const order = this.getOrderById(orderId);
    return order?.estimatedDeliveryTime || null;
  }

  getAllOrders(): Order[] {
    return db.getAllOrders();
  }
}

export const orderService = new OrderService();
