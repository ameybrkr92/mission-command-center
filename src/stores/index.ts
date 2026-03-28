/**
 * Zustand Stores — Client-side state management
 * 
 * Inspired by Clawith's ultra-lightweight zustand stores.
 * Only for UI state that doesn't belong in server state (React Query).
 */

import { create } from 'zustand';

// ─── App Store: sidebar, theme, selected entity ────────────────────

interface AppState {
  sidebarCollapsed: boolean;
  toggleSidebar: () => void;
  selectedAgentId: string | null;
  setSelectedAgent: (id: string | null) => void;
  commandPaletteOpen: boolean;
  setCommandPaletteOpen: (open: boolean) => void;
  activePanel: string | null;
  setActivePanel: (panel: string | null) => void;
}

export const useAppStore = create<AppState>((set) => ({
  sidebarCollapsed: false,
  toggleSidebar: () => set((s) => ({ sidebarCollapsed: !s.sidebarCollapsed })),
  selectedAgentId: null,
  setSelectedAgent: (id) => set({ selectedAgentId: id }),
  commandPaletteOpen: false,
  setCommandPaletteOpen: (open) => set({ commandPaletteOpen: open }),
  activePanel: null,
  setActivePanel: (panel) => set({ activePanel: panel }),
}));

// ─── Theme Store ───────────────────────────────────────────────────

type Theme = 'dark' | 'light' | 'system';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
}

export const useThemeStore = create<ThemeState>((set) => ({
  theme: (localStorage.getItem('mc-theme') as Theme) || 'dark',
  setTheme: (theme) => {
    localStorage.setItem('mc-theme', theme);
    set({ theme });
  },
}));

// ─── Notification Store ────────────────────────────────────────────

interface Toast {
  id: string;
  title: string;
  description?: string;
  type: 'info' | 'success' | 'warning' | 'error';
  duration?: number;
}

interface NotificationState {
  toasts: Toast[];
  addToast: (toast: Omit<Toast, 'id'>) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

export const useNotificationStore = create<NotificationState>((set) => ({
  toasts: [],
  addToast: (toast) =>
    set((s) => ({
      toasts: [...s.toasts, { ...toast, id: crypto.randomUUID() }],
    })),
  removeToast: (id) =>
    set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
  clearToasts: () => set({ toasts: [] }),
}));
