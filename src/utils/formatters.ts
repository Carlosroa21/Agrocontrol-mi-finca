import {
  AreaUnit,
  BuyerType,
  CropCategory,
  CurrencyCode,
  CycleStatus,
  DeliveryStatus,
  ExpenseCategory,
  HarvestDestination,
  HarvestQuality,
  PaymentStatus,
  ProductUnit,
  TaskPriority,
  TaskStatus,
  TaskType,
} from '../types';

export function todayIsoDate(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function currentMonthPrefix(): string {
  return todayIsoDate().slice(0, 7);
}

export function formatCurrency(amount: number, currency: CurrencyCode = 'COP'): string {
  const zeroDecimals = currency === 'COP' || currency === 'CLP';
  try {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency,
      minimumFractionDigits: zeroDecimals ? 0 : 2,
      maximumFractionDigits: zeroDecimals ? 0 : 2,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toLocaleString('es-CO')}`;
  }
}

export function formatNumber(val: number): string {
  return new Intl.NumberFormat('es-CO', {
    maximumFractionDigits: 2,
  }).format(val);
}

export function formatDateShort(iso: string): string {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso || '—';
  const [y, m, d] = iso.split('-').map(Number);
  const date = new Date(y, m - 1, d);
  return date.toLocaleDateString('es-CO', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const UNIT_LABELS: Record<ProductUnit, string> = {
  kg: 'kg',
  arrobas: 'arrobas',
  bultos: 'bultos',
  cajas: 'cajas',
  unidades: 'unidades',
  litros: 'litros',
};

export const AREA_UNIT_LABELS: Record<AreaUnit, string> = {
  hectareas: 'hectáreas',
  fanegadas: 'fanegadas',
  manzanas: 'manzanas',
  metros2: 'm²',
};

export const CROP_CATEGORY_LABELS: Record<CropCategory, string> = {
  fruta: 'Fruta',
  verdura: 'Verdura / Hortaliza',
  grano: 'Grano / Cereal',
  otro: 'Otro cultivo',
};

export const CYCLE_STATUS_LABELS: Record<CycleStatus, string> = {
  activo: 'En desarrollo',
  cosechado: 'En cosecha',
  finalizado: 'Finalizado',
};

export const QUALITY_LABELS: Record<HarvestQuality, string> = {
  primera: 'Primera',
  segunda: 'Segunda',
  industrial: 'Industrial / Merma',
};

export const DESTINATION_LABELS: Record<HarvestDestination, string> = {
  bodega: 'Bodega',
  venta_directa: 'Venta directa',
  consumo_semilla: 'Consumo / Semilla',
};

export const BUYER_TYPE_LABELS: Record<BuyerType, string> = {
  mayorista: 'Mayorista',
  plaza_mercado: 'Plaza de mercado',
  restaurante: 'Restaurante',
  tienda: 'Tienda / Supermercado',
  consumidor_final: 'Consumidor final',
};

export const DELIVERY_STATUS_LABELS: Record<DeliveryStatus, string> = {
  pendiente: 'Entrega pendiente',
  entregado: 'Entregado',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  por_cobrar: 'Por cobrar',
  cobrado: 'Cobrado',
};

export const EXPENSE_CATEGORY_LABELS: Record<ExpenseCategory, string> = {
  semillas: 'Semillas y plántulas',
  fertilizantes: 'Fertilizantes y abonos',
  fitosanitarios: 'Control fitosanitario',
  mano_de_obra: 'Mano de obra / Jornales',
  empaques: 'Empaques y materiales',
  transporte: 'Transporte y fletes',
  otros: 'Otros gastos',
};

export const TASK_TYPE_LABELS: Record<TaskType, string> = {
  riego: 'Riego',
  fertilizacion: 'Fertilización',
  fitosanitario: 'Control fitosanitario',
  cosecha: 'Cosecha programada',
  otro: 'Otra labor',
};

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  normal: 'Normal',
  alta: 'Prioritaria',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  pendiente: 'Pendiente',
  completada: 'Completada',
};
