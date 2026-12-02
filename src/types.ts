export type CurrencyCode = 'COP' | 'USD' | 'MXN' | 'PEN' | 'ARS' | 'CLP' | 'EUR';
export type AreaUnit = 'hectareas' | 'fanegadas' | 'manzanas' | 'metros2';
export type ProductUnit = 'kg' | 'arrobas' | 'bultos' | 'cajas' | 'unidades' | 'litros';
export type CropCategory = 'fruta' | 'verdura' | 'grano' | 'otro';
export type CycleStatus = 'activo' | 'cosechado' | 'finalizado';
export type HarvestQuality = 'primera' | 'segunda' | 'industrial';
export type HarvestDestination = 'bodega' | 'venta_directa' | 'consumo_semilla';
export type InventoryItemType = 'producto_cosechado' | 'empaque_insumo';
export type BuyerType = 'mayorista' | 'plaza_mercado' | 'restaurante' | 'tienda' | 'consumidor_final';
export type DeliveryStatus = 'pendiente' | 'entregado';
export type PaymentStatus = 'por_cobrar' | 'cobrado';
export type ExpenseCategory =
  | 'semillas'
  | 'fertilizantes'
  | 'fitosanitarios'
  | 'mano_de_obra'
  | 'empaques'
  | 'transporte'
  | 'otros';
export type TaskType = 'riego' | 'fertilizacion' | 'fitosanitario' | 'cosecha' | 'otro';
export type TaskPriority = 'normal' | 'alta';
export type TaskStatus = 'pendiente' | 'completada';

export interface FarmProfile {
  id: string;
  ownerId: string;
  farmName: string;
  location: string;
  currency: CurrencyCode;
  totalArea: number;
  areaUnit: AreaUnit;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Plot {
  id: string;
  ownerId: string;
  name: string;
  area: number;
  areaUnit: AreaUnit;
  soilOrSector: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CropCycle {
  id: string;
  ownerId: string;
  plotId: string;
  plotName: string;
  cropName: string;
  category: CropCategory;
  sowingDate: string;
  expectedHarvestDate: string;
  status: CycleStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Harvest {
  id: string;
  ownerId: string;
  plotId: string;
  plotName: string;
  cycleId: string;
  cropName: string;
  harvestDate: string;
  quantity: number;
  unit: ProductUnit;
  quality: HarvestQuality;
  destination: HarvestDestination;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryItem {
  id: string;
  ownerId: string;
  itemType: InventoryItemType;
  name: string;
  unit: ProductUnit;
  quantity: number;
  minStock: number;
  unitValue: number;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Customer {
  id: string;
  ownerId: string;
  name: string;
  buyerType: BuyerType;
  phone: string;
  zone: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Sale {
  id: string;
  ownerId: string;
  customerId: string;
  customerName: string;
  inventoryItemId: string;
  productName: string;
  quantity: number;
  unit: ProductUnit;
  unitPrice: number;
  totalAmount: number;
  saleDate: string;
  deliveryStatus: DeliveryStatus;
  paymentStatus: PaymentStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface Expense {
  id: string;
  ownerId: string;
  concept: string;
  category: ExpenseCategory;
  plotId: string;
  plotName: string;
  amount: number;
  expenseDate: string;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface FieldTask {
  id: string;
  ownerId: string;
  title: string;
  taskType: TaskType;
  plotId: string;
  plotName: string;
  dueDate: string;
  priority: TaskPriority;
  status: TaskStatus;
  notes: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type ActiveSection =
  | 'resumen'
  | 'lotes_cosechas'
  | 'bodega'
  | 'ventas'
  | 'costos'
  | 'calendario'
  | 'finca';

// Boundaries synchronized with firebase-blueprint.json
export const FIELD_LIMITS = {
  farmName: 100,
  location: 120,
  plotName: 80,
  soilOrSector: 100,
  cropName: 80,
  itemName: 100,
  customerName: 100,
  phone: 40,
  zone: 100,
  concept: 120,
  taskTitle: 120,
  notesShort: 300,
  notesLong: 400,
  idMax: 128,
} as const;

export const ISO_DATE_PATTERN = /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/;
