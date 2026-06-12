'use client';

import { create } from 'zustand';
import { FilterState, DEFAULT_FILTERS } from '@/types';

interface FilterStore extends FilterState {
  setFilter: (key: keyof FilterState, value: string) => void;
  resetFilters: () => void;
  setFilters: (filters: Partial<FilterState>) => void;
  getActiveFilterCount: () => number;
}

export const useFilterStore = create<FilterStore>((set, get) => ({
  ...DEFAULT_FILTERS,

  setFilter: (key, value) => set({ [key]: value }),

  resetFilters: () => set({ ...DEFAULT_FILTERS }),

  setFilters: (filters) => set({ ...filters }),

  getActiveFilterCount: () => {
    const state = get();
    let count = 0;
    if (state.quarter) count++;
    if (state.semester) count++;
    if (state.month) count++;
    if (state.platform) count++;
    if (state.status) count++;
    if (state.pic) count++;
    if (state.category) count++;
    return count;
  },
}));

// Auth store
interface AuthStore {
  userId: number | null;
  username: string | null;
  role: 'admin' | 'viewer' | null;
  setAuth: (userId: number, username: string, role: 'admin' | 'viewer') => void;
  clearAuth: () => void;
  isAdmin: () => boolean;
}

export const useAuthStore = create<AuthStore>((set, get) => ({
  userId: null,
  username: null,
  role: null,

  setAuth: (userId, username, role) => set({ userId, username, role }),
  clearAuth: () => set({ userId: null, username: null, role: null }),
  isAdmin: () => get().role === 'admin',
}));
