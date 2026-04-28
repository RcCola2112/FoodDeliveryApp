/**
 * Restaurant service
 * Handles restaurant search, filtering, and menu retrieval
 */

import { RESTAURANTS } from '@/lib/mock';

export interface MenuItem {
  id: string;
  name: string;
  description?: string;
  price: number;
  image?: string;
  category?: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  rating: number;
  distance: string;
  deliveryTime?: string;
  deliveryFee?: number;
  minOrder?: number;
  image: any;
  menu?: MenuItem[];
}

class RestaurantService {
  private restaurants = RESTAURANTS;

  getAllRestaurants(): Restaurant[] {
    return this.restaurants;
  }

  getRestaurantById(id: string): Restaurant | undefined {
    return this.restaurants.find((r) => r.id === id);
  }

  searchRestaurants(query: string): Restaurant[] {
    if (!query) return this.restaurants;

    const lowercaseQuery = query.toLowerCase();
    return this.restaurants.filter(
      (r) =>
        r.name.toLowerCase().includes(lowercaseQuery) ||
        r.cuisine.toLowerCase().includes(lowercaseQuery)
    );
  }

  filterByCuisine(cuisine: string): Restaurant[] {
    if (!cuisine || cuisine === 'All') {
      return this.restaurants;
    }
    return this.restaurants.filter((r) => r.cuisine === cuisine);
  }

  getAvailableCuisines(): string[] {
    const cuisines = new Set(this.restaurants.map((r) => r.cuisine));
    return Array.from(cuisines);
  }

  getRestaurantMenu(restaurantId: string): MenuItem[] {
    const mockMenus: Record<string, MenuItem[]> = {
      r1: [
        { id: 'item_1', name: 'Margherita Pizza', description: 'Fresh mozzarella, tomato, basil', price: 299 },
        { id: 'item_2', name: 'Pepperoni Pizza', description: 'Tomato, mozzarella, pepperoni', price: 349 },
        { id: 'item_3', name: 'Pasta Carbonara', description: 'Creamy sauce, bacon, parmesan', price: 279 },
        { id: 'item_4', name: 'Caesar Salad', description: 'Romaine, parmesan, croutons', price: 199 },
      ],
      r2: [
        { id: 'item_5', name: 'Fried Chicken Bucket', description: '6 pieces of crispy fried chicken', price: 499 },
        { id: 'item_6', name: 'Burger Combo', description: 'Burger with fries and drink', price: 349 },
        { id: 'item_7', name: 'Chicken Wings', description: '10 wings with sauce', price: 279 },
        { id: 'item_8', name: 'Fries', description: 'Crispy golden fries', price: 99 },
      ],
      r3: [
        { id: 'item_9', name: 'Bulgogi Bowl', description: 'Beef, vegetables, rice', price: 399 },
        { id: 'item_10', name: 'Kimchi Fried Rice', description: 'Spicy fried rice with kimchi', price: 329 },
        { id: 'item_11', name: 'Korean Fried Chicken', description: 'Crispy with gochujang sauce', price: 449 },
        { id: 'item_12', name: 'Bibimbap', description: 'Mixed vegetables, egg, sauce', price: 379 },
      ],
    };

    return mockMenus[restaurantId] || [];
  }

  getMenuItem(restaurantId: string, itemId: string): MenuItem | undefined {
    const menu = this.getRestaurantMenu(restaurantId);
    return menu.find((item) => item.id === itemId);
  }

  getTopRatedRestaurants(limit: number = 5): Restaurant[] {
    return [...this.restaurants].sort((a, b) => b.rating - a.rating).slice(0, limit);
  }

  getRecentRestaurants(limit: number = 5): Restaurant[] {
    return this.restaurants.slice(0, limit);
  }
}

export const restaurantService = new RestaurantService();
