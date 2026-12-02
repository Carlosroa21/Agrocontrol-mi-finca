import React, { useMemo, useState } from 'react';
import { Edit2, Minus, Plus, Search, Trash2, Warehouse } from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import { FIELD_LIMITS, InventoryItem, InventoryItemType, ProductUnit } from '../types';
import { formatCurrency, formatNumber, UNIT_LABELS } from '../utils/formatters';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';

type FilterType = 'todos' | 'producto_cosechado' | 'empaque_insumo' | 'bajo_stock';

export const InventoryView: React.FC = () => {
  const {
    farmProfile,
    inventoryItems,
    createInventoryItem,
    updateInventoryItem,
    adjustInventoryQuantity,
    deleteInventoryItem,
  } = useAgro();

  const currency = farmProfile?.currency || 'COP';
  const [filter, setFilter] = useState<FilterType>('todos');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<InventoryItem | null>(null);
  const [itemType, setItemType] = useState<InventoryItemType>('producto_cosechado');
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<ProductUnit>('kg');
  const [quantity, setQuantity] = useState('0');
  const [minStock, setMinStock] = useState('0');
  const [unitValue, setUnitValue] = useState('0');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openNew = () => {
    setEditing(null);
    setItemType('producto_cosechado');
    setName('');
    setUnit('kg');
    setQuantity('');
    setMinStock('0');
    setUnitValue('0');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditing(item);
    setItemType(item.itemType);
    setName(item.name);
    setUnit(item.unit);
    setQuantity(String(item.quantity));
    setMinStock(String(item.minStock));
    setUnitValue(String(item.unitValue));
    setNotes(item.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        itemType,
        name,
        unit,
        quantity: Number(quantity) || 0,
        minStock: Number(minStock) || 0,
        unitValue: Number(unitValue) || 0,
        notes,
      };
      if (editing) {
        await updateInventoryItem(editing.id, payload);
      } else {
        await createInventoryItem(payload);
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return inventoryItems.filter((item) => {
      if (filter === 'producto_cosechado' && item.itemType !== 'producto_cosechado') return false;
      if (filter === 'empaque_insumo' && item.itemType !== 'empaque_insumo') return false;
      if (filter === 'bajo_stock' && !(item.minStock > 0 && item.quantity <= item.minStock)) {
        return false;
      }
      if (q && !item.name.toLowerCase().includes(q) && !item.notes.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [inventoryItems, filter, search]);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Bodega y Empaques</h1>
          <p className="text-sm text-slate-600">
            Controla tus productos listos para la venta y existencias de canastillas, costales o
            insumos.
          </p>
        </div>

        <button
          type="button"
          onClick={openNew}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Agregar a bodega
        </button>
      </div>

      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setFilter('todos')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === 'todos' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Todos ({inventoryItems.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('producto_cosechado')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === 'producto_cosechado'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600'
            }`}
          >
            Producto cosechado
          </button>
          <button
            type="button"
            onClick={() => setFilter('empaque_insumo')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === 'empaque_insumo' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Empaques e insumos
          </button>
          <button
            type="button"
            onClick={() => setFilter('bajo_stock')}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              filter === 'bajo_stock' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Stock bajo
          </button>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar producto o empaque..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Warehouse}
          title={
            inventoryItems.length === 0
              ? 'Tu bodega está vacía'
              : 'Sin elementos que coincidan con el filtro'
          }
          description={
            inventoryItems.length === 0
              ? 'Agrega manualmente tus productos cosechados, costales, canastillas o abonos. También se llenará cuando anotes cosechas con destino a bodega.'
              : 'Prueba cambiando el filtro o el texto de búsqueda.'
          }
          actionLabel={inventoryItems.length === 0 ? 'Agregar primer elemento' : undefined}
          onAction={inventoryItems.length === 0 ? openNew : undefined}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Artículo / Producto</th>
                  <th className="py-3 px-4">Tipo</th>
                  <th className="py-3 px-4 text-right">Existencia</th>
                  <th className="py-3 px-4 text-right">Valor ref.</th>
                  <th className="py-3 px-4 text-center">Ajuste rápido</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((item) => {
                  const isLow = item.minStock > 0 && item.quantity <= item.minStock;
                  return (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{item.name}</div>
                        {item.notes && (
                          <div className="text-xs text-slate-500 max-w-xs truncate">{item.notes}</div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 whitespace-nowrap">
                        {item.itemType === 'producto_cosechado'
                          ? 'Producto cosechado'
                          : 'Empaque / Insumo'}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div
                          className={`font-mono font-semibold tabular-nums ${
                            isLow ? 'text-amber-700' : 'text-slate-900'
                          }`}
                        >
                          {formatNumber(item.quantity)} {UNIT_LABELS[item.unit]}
                        </div>
                        {isLow && (
                          <div className="text-xs text-amber-700">
                            Bajo mínimo ({formatNumber(item.minStock)})
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {item.unitValue > 0
                          ? formatCurrency(item.quantity * item.unitValue, currency)
                          : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => adjustInventoryQuantity(item.id, -1)}
                            disabled={item.quantity <= 0}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 disabled:opacity-40"
                            aria-label="Restar uno"
                          >
                            <Minus className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => adjustInventoryQuantity(item.id, 1)}
                            className="w-9 h-9 inline-flex items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100"
                            aria-label="Sumar uno"
                          >
                            <Plus className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => openEdit(item)}
                          className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                          aria-label="Editar existencia"
                        >
                          <Edit2 className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => deleteInventoryItem(item.id)}
                          className="p-2 text-slate-500 hover:text-red-700 rounded-lg"
                          aria-label="Eliminar existencia"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar artículo de bodega' : 'Agregar a bodega'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Clasificación</label>
            <select
              value={itemType}
              onChange={(e) => setItemType(e.target.value as InventoryItemType)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="producto_cosechado">Producto cosechado (listo para venta)</option>
              <option value="empaque_insumo">Empaque o insumo (cajas, costales, abonos)</option>
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Nombre</label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.itemName}
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ej. Canastillas plásticas / Papa pastusa"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Unidad</label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as ProductUnit)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(UNIT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Cantidad</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Alerta mínimo</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Valor unitario</label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={unitValue}
                onChange={(e) => setUnitValue(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Notas (opcional)</label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.notesShort}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar en bodega'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
