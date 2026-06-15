import { create } from 'zustand';
import type { PlanResult } from '../types';
import { solvePlan } from '../engine/solver';
import { maxProducible, type AvailableResource } from '../engine/availability';

const STORAGE_KEY = 'satisfactory-planner';

export type PlannerMode = 'target' | 'resources';

/** Shape of a saved factory configuration (snapshot of the planner inputs). */
export interface SavedFactory {
  mode: PlannerMode;
  targetItem: string;
  targetRate: number;
  available: AvailableResource[];
  tier: number;
  overclock: boolean;
  clockPercent: number;
}

interface PersistedState {
  tier: number;
  overclock: boolean;
  clockPercent: number;
  savedFactories: Record<string, SavedFactory>;
}

function loadPersisted(): Partial<PersistedState> {
  if (typeof localStorage === 'undefined') return {};
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return {};
    return parsed as Partial<PersistedState>;
  } catch {
    return {};
  }
}

function savePersisted(state: PersistedState): void {
  if (typeof localStorage === 'undefined') return;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore (e.g. storage quota / privacy mode)
  }
}

export interface PlannerState {
  tier: number;
  mode: PlannerMode;
  overclock: boolean;
  clockPercent: number;
  targetItem: string;
  targetRate: number;
  available: AvailableResource[];
  savedFactories: Record<string, SavedFactory>;

  // setters
  setTier: (tier: number) => void;
  setMode: (mode: PlannerMode) => void;
  setOverclock: (overclock: boolean) => void;
  setClockPercent: (clockPercent: number) => void;
  setTargetItem: (itemId: string) => void;
  setTargetRate: (rate: number) => void;
  setAvailable: (available: AvailableResource[]) => void;
  setAvailableResource: (item: string, ratePerMin: number) => void;
  removeAvailableResource: (item: string) => void;

  // computed
  computePlan: () => PlanResult;
  computeMaxProducible: () => ReturnType<typeof maxProducible>;

  // saved factories
  saveFactory: (name: string) => void;
  loadFactory: (name: string) => void;
  deleteFactory: (name: string) => void;
  exportJSON: () => string;
  importJSON: (json: string) => void;
}

const persisted = loadPersisted();

function persist(state: PlannerState): void {
  savePersisted({
    tier: state.tier,
    overclock: state.overclock,
    clockPercent: state.clockPercent,
    savedFactories: state.savedFactories,
  });
}

export const useStore = create<PlannerState>((set, get) => ({
  tier: persisted.tier ?? 8,
  mode: 'target',
  overclock: persisted.overclock ?? false,
  clockPercent: persisted.clockPercent ?? 100,
  targetItem: 'reinforced_iron_plate',
  targetRate: 60,
  available: [],
  savedFactories: persisted.savedFactories ?? {},

  setTier: (tier) => {
    set({ tier });
    persist(get());
  },
  setMode: (mode) => set({ mode }),
  setOverclock: (overclock) => {
    set({ overclock });
    persist(get());
  },
  setClockPercent: (clockPercent) => {
    set({ clockPercent });
    persist(get());
  },
  setTargetItem: (itemId) => set({ targetItem: itemId }),
  setTargetRate: (rate) => set({ targetRate: rate }),
  setAvailable: (available) => set({ available }),
  setAvailableResource: (item, ratePerMin) => {
    const current = get().available;
    const idx = current.findIndex((a) => a.item === item);
    if (idx >= 0) {
      const next = current.slice();
      next[idx] = { item, ratePerMin };
      set({ available: next });
    } else {
      set({ available: [...current, { item, ratePerMin }] });
    }
  },
  removeAvailableResource: (item) => {
    set({ available: get().available.filter((a) => a.item !== item) });
  },

  computePlan: () => {
    const state = get();
    return solvePlan(state.targetItem, state.targetRate, state.tier, {
      overclock: state.overclock,
      clockPercent: state.clockPercent,
    });
  },
  computeMaxProducible: () => {
    const state = get();
    return maxProducible(state.targetItem, state.available, state.tier, {
      overclock: state.overclock,
      clockPercent: state.clockPercent,
    });
  },

  saveFactory: (name) => {
    const state = get();
    const snapshot: SavedFactory = {
      mode: state.mode,
      targetItem: state.targetItem,
      targetRate: state.targetRate,
      available: state.available,
      tier: state.tier,
      overclock: state.overclock,
      clockPercent: state.clockPercent,
    };
    const savedFactories = { ...state.savedFactories, [name]: snapshot };
    set({ savedFactories });
    persist(get());
  },
  loadFactory: (name) => {
    const snapshot = get().savedFactories[name];
    if (!snapshot) return;
    set({
      mode: snapshot.mode,
      targetItem: snapshot.targetItem,
      targetRate: snapshot.targetRate,
      available: snapshot.available,
      tier: snapshot.tier,
      overclock: snapshot.overclock,
      clockPercent: snapshot.clockPercent ?? 100,
    });
    persist(get());
  },
  deleteFactory: (name) => {
    const savedFactories = { ...get().savedFactories };
    delete savedFactories[name];
    set({ savedFactories });
    persist(get());
  },
  exportJSON: () => {
    const state = get();
    const snapshot: SavedFactory = {
      mode: state.mode,
      targetItem: state.targetItem,
      targetRate: state.targetRate,
      available: state.available,
      tier: state.tier,
      overclock: state.overclock,
      clockPercent: state.clockPercent,
    };
    return JSON.stringify(snapshot, null, 2);
  },
  importJSON: (json) => {
    try {
      const parsed = JSON.parse(json) as Partial<SavedFactory>;
      const updates: Partial<PlannerState> = {};
      if (parsed.mode === 'target' || parsed.mode === 'resources') updates.mode = parsed.mode;
      if (typeof parsed.targetItem === 'string') updates.targetItem = parsed.targetItem;
      if (typeof parsed.targetRate === 'number') updates.targetRate = parsed.targetRate;
      if (Array.isArray(parsed.available)) updates.available = parsed.available;
      if (typeof parsed.tier === 'number') updates.tier = parsed.tier;
      if (typeof parsed.overclock === 'boolean') updates.overclock = parsed.overclock;
      if (typeof parsed.clockPercent === 'number') updates.clockPercent = parsed.clockPercent;
      set(updates);
      persist(get());
    } catch {
      // ignore invalid JSON
    }
  },
}));
