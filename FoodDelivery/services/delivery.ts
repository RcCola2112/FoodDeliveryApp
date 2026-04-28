/**
 * Delivery service
 * Handles delivery tracking and estimation
 */

export interface DeliveryInfo {
  orderId: string;
  driverName?: string;
  driverPhone?: string;
  vehicleNumber?: string;
  currentLocation?: { lat: number; lng: number };
  deliveryLocation?: { lat: number; lng: number };
  estimatedTime: Date;
  status: 'pending' | 'assigned' | 'picked_up' | 'on_the_way' | 'delivered';
}

class DeliveryService {
  private deliveries: Map<string, DeliveryInfo> = new Map();

  getDeliveryInfo(orderId: string): DeliveryInfo | undefined {
    return this.deliveries.get(orderId);
  }

  createDeliveryRecord(orderId: string, estimatedTime: Date): DeliveryInfo {
    const delivery: DeliveryInfo = {
      orderId,
      estimatedTime,
      status: 'pending',
    };

    this.deliveries.set(orderId, delivery);

    setTimeout(() => {
      this.updateDeliveryStatus(orderId, 'assigned', {
        driverName: `Driver ${Math.floor(Math.random() * 1000)}`,
        driverPhone: '+1234567890',
        vehicleNumber: `DLV${Math.floor(Math.random() * 9999)}`,
      });
    }, 3000);

    setTimeout(() => {
      this.updateDeliveryStatus(orderId, 'picked_up');
    }, 6000);

    setTimeout(() => {
      this.updateDeliveryStatus(orderId, 'on_the_way');
    }, 9000);

    setTimeout(() => {
      this.updateDeliveryStatus(orderId, 'delivered');
    }, 18000);

    return delivery;
  }

  private updateDeliveryStatus(orderId: string, status: DeliveryInfo['status'], updates?: Partial<DeliveryInfo>): void {
    const delivery = this.deliveries.get(orderId);
    if (delivery) {
      delivery.status = status;
      Object.assign(delivery, updates);
    }
  }

  estimateDeliveryTime(distance: string): Date {
    const km = parseFloat(distance);
    const estimatedMinutes = Math.round(km * 2 + 10);
    const estimatedTime = new Date();
    estimatedTime.setMinutes(estimatedTime.getMinutes() + estimatedMinutes);
    return estimatedTime;
  }

  calculateDeliveryFee(distance: string): number {
    const km = parseFloat(distance);
    const fee = 40 + Math.round(km * 10);
    return fee;
  }

  getAllDeliveries(): DeliveryInfo[] {
    return Array.from(this.deliveries.values());
  }

  getActiveDeliveries(): DeliveryInfo[] {
    return Array.from(this.deliveries.values()).filter((d) => d.status !== 'delivered');
  }

  cancelDelivery(orderId: string): boolean {
    const delivery = this.deliveries.get(orderId);
    if (delivery && delivery.status === 'pending') {
      this.deliveries.delete(orderId);
      return true;
    }
    return false;
  }
}

export const deliveryService = new DeliveryService();
