import { create } from 'zustand';
import { api } from '../lib/api';

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,

  init: async () => {
    const token = localStorage.getItem('mindgrow_jwt');
    if (!token) {
      set({ user: null, isAuthenticated: false, isLoading: false });
      return;
    }
    
    try {
      const userData = await api.getMe();
      const user = { ...userData, id: userData.id || userData.user_id };
      set({ user, isAuthenticated: true, isLoading: false, error: null });
    } catch (error) {
      localStorage.removeItem('mindgrow_jwt');
      set({ user: null, isAuthenticated: false, isLoading: false, error: 'Session expired' });
    }
  },

  signIn: async (email, password) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.signIn(email, password);
      localStorage.setItem('mindgrow_jwt', data.access_token);
      set({ 
        user: { id: data.user_id || data.id, role: data.role, display_name: data.display_name },
        isAuthenticated: true,
        isLoading: false 
      });
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  signUp: async (email, password, displayName, role) => {
    set({ isLoading: true, error: null });
    try {
      const data = await api.signUp(email, password, displayName, role);
      localStorage.setItem('mindgrow_jwt', data.access_token);
      set({ 
        user: { id: data.user_id || data.id, role: data.role, display_name: data.display_name },
        isAuthenticated: true,
        isLoading: false 
      });
    } catch (error) {
      set({ error: error.message, isLoading: false });
      throw error;
    }
  },

  signOut: () => {
    localStorage.removeItem('mindgrow_jwt');
    set({ user: null, isAuthenticated: false });
  }
}));
