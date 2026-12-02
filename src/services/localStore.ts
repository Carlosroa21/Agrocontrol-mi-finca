import {
  CropCycle,
  Customer,
  Expense,
  FarmProfile,
  FieldTask,
  Harvest,
  InventoryItem,
  Plot,
  Sale,
} from '../types';

export interface LocalAgroState {
  farmProfile: FarmProfile | null;
  plots: Plot[];
  cropCycles: CropCycle[];
  harvests: Harvest[];
  inventoryItems: InventoryItem[];
  customers: Customer[];
  sales: Sale[];
  expenses: Expense[];
  tasks: FieldTask[];
}

const STORAGE_KEY = 'agrocontrol_local_workspace_v1';
const MODE_KEY = 'agrocontrol_preferred_mode_v1';

export const EMPTY_LOCAL_STATE: LocalAgroState = {
  farmProfile: null,
  plots: [],
  cropCycles: [],
  harvests: [],
  inventoryItems: [],
  customers: [],
  sales: [],
  expenses: [],
  tasks: [],
};

export function loadLocalWorkspace(): LocalAgroState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...EMPTY_LOCAL_STATE };
    const parsed = JSON.parse(raw) as Partial<LocalAgroState>;
    return {
      farmProfile: parsed.farmProfile ?? null,
      plots: Array.isArray(parsed.plots) ? parsed.plots : [],
      cropCycles: Array.isArray(parsed.cropCycles) ? parsed.cropCycles : [],
      harvests: Array.isArray(parsed.harvests) ? parsed.harvests : [],
      inventoryItems: Array.isArray(parsed.inventoryItems) ? parsed.inventoryItems : [],
      customers: Array.isArray(parsed.customers) ? parsed.customers : [],
      sales: Array.isArray(parsed.sales) ? parsed.sales : [],
      expenses: Array.isArray(parsed.expenses) ? parsed.expenses : [],
      tasks: Array.isArray(parsed.tasks) ? parsed.tasks : [],
    };
  } catch {
    return { ...EMPTY_LOCAL_STATE };
  }
}

export function saveLocalWorkspace(state: LocalAgroState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (err) {
    console.error('No se pudo guardar en almacenamiento local:', err);
  }
}

export function clearLocalWorkspace(): void {
  try {
    localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function countLocalRecords(state: LocalAgroState): number {
  return (
    (state.farmProfile ? 1 : 0) +
    state.plots.length +
    state.cropCycles.length +
    state.harvests.length +
    state.inventoryItems.length +
    state.customers.length +
    state.sales.length +
    state.expenses.length +
    state.tasks.length
  );
}

export function getPreferredMode(): 'local' | null {
  try {
    return localStorage.getItem(MODE_KEY) === 'local' ? 'local' : null;
  } catch {
    return null;
  }
}

export function setPreferredMode(mode: 'local' | null): void {
  try {
    if (mode === 'local') {
      localStorage.setItem(MODE_KEY, 'local');
    } else {
      localStorage.removeItem(MODE_KEY);
    }
  } catch {
    // ignore
  }
}

export function generateLocalId(prefix: string): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}_${Date.now()}_${rand}`;
}
