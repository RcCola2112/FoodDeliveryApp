/**
 * Authentication service
 * Handles user sign up, sign in, logout, and session management
 */

import { db, type User } from './database';

export interface AuthResponse {
  success: boolean;
  message: string;
  user?: User;
  token?: string;
}

class AuthService {
  private currentUser: User | null = null;
  private currentToken: string | null = null;

  private generateToken(userId: string): string {
    return `token_${userId}_${Date.now()}`;
  }

  signup(email: string, password: string, name: string, phone: string): AuthResponse {
    if (!email || !password || !name || !phone) {
      return { success: false, message: 'All fields are required' };
    }

    if (email.length < 5) {
      return { success: false, message: 'Email must be at least 5 characters' };
    }

    if (password.length < 6) {
      return { success: false, message: 'Password must be at least 6 characters' };
    }

    if (db.getUserByEmail(email)) {
      return { success: false, message: 'Email already registered' };
    }

    try {
      const user = db.addUser({ email, password, name, phone });
      const token = this.generateToken(user.id);
      this.currentUser = user;
      this.currentToken = token;

      return {
        success: true,
        message: 'Account created successfully',
        user,
        token,
      };
    } catch {
      return { success: false, message: 'Signup failed' };
    }
  }

  signin(email: string, password: string): AuthResponse {
    if (!email || !password) {
      return { success: false, message: 'Email and password are required' };
    }

    const user = db.getUserByEmail(email);

    if (!user) {
      return { success: false, message: 'User not found' };
    }

    if (user.password !== password) {
      return { success: false, message: 'Invalid password' };
    }

    const token = this.generateToken(user.id);
    this.currentUser = user;
    this.currentToken = token;

    return {
      success: true,
      message: 'Signed in successfully',
      user,
      token,
    };
  }

  signout(): AuthResponse {
    this.currentUser = null;
    this.currentToken = null;
    return { success: true, message: 'Signed out successfully' };
  }

  getCurrentUser(): User | null {
    return this.currentUser;
  }

  getCurrentToken(): string | null {
    return this.currentToken;
  }

  isAuthenticated(): boolean {
    return !!this.currentUser && !!this.currentToken;
  }

  restoreSession(token: string): AuthResponse {
    const parts = token.split('_');
    if (parts.length >= 3 && parts[0] === 'token') {
      const userId = parts[1];
      const user = db.getUserById(userId);
      if (user) {
        this.currentUser = user;
        this.currentToken = token;
        return { success: true, message: 'Session restored', user };
      }
    }
    return { success: false, message: 'Invalid token' };
  }
}

export const authService = new AuthService();
