import React, { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  Calendar,
  CheckCircle2,
  CloudUpload,
  Package,
  Plus,
  Sprout,
  Warehouse,
} from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import { ActiveSection } from '../types';
import {
  currentMonthPrefix,
  formatCurrency,
  formatDateShort,
  formatNumber,
  TASK_TYPE_LABELS,
  todayIsoDate,
} from '../utils/formatters';

interface OverviewViewProps {
  onNavigate: (section: ActiveSection) => void;
  onQuickAction: (action: 'harvest' | 'sale' | 'expense' | 'task') => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({ onNavigate, onQuickAction }) => {
  const {
    farmProfile,
    plots,
    cropCycles,
    harvests,
    inventoryItems,
    sales,
    expenses,
    tasks,
    toggleTaskStatus,
    localPendingMigrationCount,
    migrateLocalToCloud,
    discardLocalPending,
    migrating,
    loadingData,
  } = useAgro();

  const currency = farmProfile?.currency || 'COP';
  const today = todayIsoDate();
  const monthPrefix = currentMonthPrefix();

  const stats = useMemo(() => {
    const monthHarvests = harvests.filter((h) => h.harvestDate.startsWith(monthPrefix));
    const totalHarvestQty = monthHarvests.reduce((acc, h) => acc + h.quantity, 0);

    const inventoryValue = inventoryItems.reduce(
      (acc, item) => acc + item.quantity * item.unitValue,
      0
    );

    const collectedSales = sales
      .filter((s) => s.paymentStatus === 'cobrado')
      .reduce((acc, s) => acc + s.totalAmount, 0);

    const receivableSales = sales
      .filter((s) => s.paymentStatus === 'por_cobrar')
      .reduce((acc, s) => acc + s.totalAmount, 0);

    const totalExpenses = expenses.reduce((acc, e) => acc + e.amount, 0);
    const netProfit = collectedSales - totalExpenses;

    return {
      monthHarvestCount: monthHarvests.length,
      totalHarvestQty,
      inventoryValue,
      collectedSales,
      receivableSales,
      totalExpenses,
      netProfit,
    };
  }, [harvests, inventoryItems, sales, expenses, monthPrefix]);

  const lowStockItems = useMemo(
    () => inventoryItems.filter((item) => item.minStock > 0 && item.quantity <= item.minStock),
    [inventoryItems]
  );

  const pendingTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.status === 'pendiente')
        .sort((a, b) => a.dueDate.localeCompare(b.dueDate))
        .slice(0, 6),
    [tasks]
  );

  const totalRecords =
    plots.length +
    cropCycles.length +
    harvests.length +
    inventoryItems.length +
    sales.length +
    expenses.length +
    tasks.length;

  return (
    <div className="space-y-8">
      {localPendingMigrationCount > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <CloudUpload className="w-5 h-5 text-amber-800 shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-slate-900">
                Tienes {localPendingMigrationCount} registros guardados localmente sin subir
              </p>
              <p className="text-sm text-slate-700">
                Puedes pasarlos ahora a tu cuenta en la nube para verlos desde cualquier dispositivo.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={migrating}
              onClick={migrateLocalToCloud}
              className="px-4 py-2 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-60 whitespace-nowrap"
            >
              {migrating ? 'Subiendo...' : 'Subir a mi cuenta'}
            </button>
            <button
              type="button"
              disabled={migrating}
              onClick={discardLocalPending}
              className="px-3 py-2 rounded-lg border border-slate-300 bg-white text-slate-700 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap"
            >
              Descartar
            </button>
          </div>
        </div>
      )}

      {/* Quick Actions Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {farmProfile?.farmName || 'Mi Finca'}
          </h1>
          <p className="text-sm text-slate-600">
            {farmProfile?.location
              ? `${farmProfile.location} · Resumen operativo`
              : 'Resumen general de cosechas, bodega, ventas y costos'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onQuickAction('harvest')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Anotar cosecha
          </button>
          <button
            type="button"
            onClick={() => onQuickAction('sale')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Nueva venta
          </button>
          <button
            type="button"
            onClick={() => onQuickAction('expense')}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Registrar gasto
          </button>
        </div>
      </div>

      {/* 4 KPI Summary Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-600">Cosechas de este mes</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {loadingData ? '—' : `${stats.monthHarvestCount} reg.`}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            {formatNumber(stats.totalHarvestQty)} unidades sumadas
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-600">Valor estimado en bodega</p>
          <p className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
            {loadingData ? '—' : formatCurrency(stats.inventoryValue, currency)}
          </p>
          <p className="text-xs text-slate-500">
            {inventoryItems.length} referencias en inventario
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-600">Ventas cobradas</p>
          <p className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
            {loadingData ? '—' : formatCurrency(stats.collectedSales, currency)}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Por cobrar: {formatCurrency(stats.receivableSales, currency)}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1.5">
          <p className="text-xs font-medium text-slate-600">Balance neto (Cobradas - Gastos)</p>
          <p
            className={`font-mono text-2xl font-semibold tabular-nums ${
              stats.netProfit >= 0 ? 'text-slate-900' : 'text-red-700'
            }`}
          >
            {loadingData ? '—' : formatCurrency(stats.netProfit, currency)}
          </p>
          <p className="text-xs text-slate-500 font-mono tabular-nums">
            Gastos totales: {formatCurrency(stats.totalExpenses, currency)}
          </p>
        </div>
      </div>

      {/* Zero-State First Steps Guide (Only shown when completely empty) */}
      {!loadingData && totalRecords === 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Tu espacio está en blanco y listo para empezar
            </h2>
            <p className="text-sm text-slate-600">
              No hay información precargada. Elige por dónde quieres comenzar a anotar tu finca:
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              type="button"
              onClick={() => onNavigate('lotes_cosechas')}
              className="text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-slate-50 transition-colors space-y-2"
            >
              <Sprout className="w-5 h-5 text-emerald-700" />
              <div className="font-semibold text-sm text-slate-900">
                1. Crear lotes y siembras
              </div>
              <p className="text-xs text-slate-600">
                Define tus parcelas, cultivos y fechas estimadas de cosecha.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onQuickAction('harvest')}
              className="text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-slate-50 transition-colors space-y-2"
            >
              <Package className="w-5 h-5 text-emerald-700" />
              <div className="font-semibold text-sm text-slate-900">
                2. Anotar tu primera cosecha
              </div>
              <p className="text-xs text-slate-600">
                Registra lo recogido hoy y súmalo directo a tu inventario de bodega.
              </p>
            </button>
            <button
              type="button"
              onClick={() => onNavigate('finca')}
              className="text-left p-4 rounded-xl border border-slate-200 hover:border-emerald-600 hover:bg-slate-50 transition-colors space-y-2"
            >
              <Warehouse className="w-5 h-5 text-emerald-700" />
              <div className="font-semibold text-sm text-slate-900">
                3. Configurar nombre y moneda
              </div>
              <p className="text-xs text-slate-600">
                Personaliza el nombre de tu finca, ubicación y moneda local.
              </p>
            </button>
          </div>
        </div>
      )}

      {/* Operational Two-Column Section: Upcoming Tasks & Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <Calendar className="w-4 h-4 text-slate-700" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Próximas labores de campo
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('calendario')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Ver calendario
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {pendingTasks.length === 0 ? (
            <div className="p-6 text-sm text-slate-600 flex items-center justify-between gap-4">
              <span>No tienes labores pendientes programadas.</span>
              <button
                type="button"
                onClick={() => onQuickAction('task')}
                className="px-3 py-2 rounded-lg border border-slate-300 text-xs font-medium text-slate-800 hover:bg-slate-50 whitespace-nowrap"
              >
                + Programar labor
              </button>
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {pendingTasks.map((task) => {
                const isOverdue = task.dueDate < today;
                return (
                  <li
                    key={task.id}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <p className="text-sm font-medium text-slate-900 truncate">{task.title}</p>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                        <span>{TASK_TYPE_LABELS[task.taskType]}</span>
                        {task.plotName && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>{task.plotName}</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span
                          className={`font-mono tabular-nums ${
                            isOverdue ? 'text-red-700 font-semibold' : ''
                          }`}
                        >
                          {formatDateShort(task.dueDate)}
                          {isOverdue ? ' (Vencida)' : ''}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => toggleTaskStatus(task.id, 'completada')}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-emerald-50 hover:border-emerald-600 hover:text-emerald-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      Hecha
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-slate-700" />
              <h2 className="font-display text-base font-semibold text-slate-900">
                Alertas de bodega y empaques
              </h2>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('bodega')}
              className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              Ir a bodega
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          {lowStockItems.length === 0 ? (
            <div className="p-6 text-sm text-slate-600">
              {inventoryItems.length === 0
                ? 'Cuando agregues productos o empaques con stock mínimo, las alertas aparecerán aquí.'
                : 'Todas las existencias registradas están por encima de su mínimo configurado.'}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {lowStockItems.map((item) => (
                <li
                  key={item.id}
                  className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-slate-50"
                >
                  <div className="min-w-0 space-y-0.5">
                    <p className="text-sm font-medium text-slate-900 truncate">{item.name}</p>
                    <p className="text-xs text-slate-600">
                      {item.itemType === 'empaque_insumo'
                        ? 'Empaque o insumo'
                        : 'Producto cosechado'}{' '}
                      · Mínimo {formatNumber(item.minStock)} {item.unit}
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-sm font-semibold text-amber-700 tabular-nums">
                      {formatNumber(item.quantity)} {item.unit}
                    </span>
                    <p className="text-xs text-amber-700">Stock bajo</p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
