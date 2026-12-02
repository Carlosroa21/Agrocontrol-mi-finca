import React, { useMemo, useState } from 'react';
import { Download, Edit2, Plus, Search, ShoppingBag, Trash2, Users } from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import {
  BuyerType,
  Customer,
  DeliveryStatus,
  FIELD_LIMITS,
  PaymentStatus,
  ProductUnit,
} from '../types';
import { downloadCsv } from '../utils/csvExport';
import {
  BUYER_TYPE_LABELS,
  DELIVERY_STATUS_LABELS,
  formatCurrency,
  formatDateShort,
  formatNumber,
  PAYMENT_STATUS_LABELS,
  todayIsoDate,
  UNIT_LABELS,
} from '../utils/formatters';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';

type SubTab = 'ventas' | 'clientes';

interface SalesCustomersViewProps {
  externalTrigger?: 'sale' | null;
  onConsumeExternalTrigger?: () => void;
}

export const SalesCustomersView: React.FC<SalesCustomersViewProps> = ({
  externalTrigger,
  onConsumeExternalTrigger,
}) => {
  const {
    farmProfile,
    customers,
    sales,
    inventoryItems,
    createCustomer,
    updateCustomer,
    deleteCustomer,
    createSale,
    updateSaleStatus,
    deleteSale,
  } = useAgro();

  const currency = farmProfile?.currency || 'COP';
  const [tab, setTab] = useState<SubTab>('ventas');
  const [search, setSearch] = useState('');

  // Sale modal state
  const [saleModalOpen, setSaleModalOpen] = useState(false);
  const [saleCustomerId, setSaleCustomerId] = useState('');
  const [saleCustomerName, setSaleCustomerName] = useState('');
  const [saleInvId, setSaleInvId] = useState('');
  const [saleProductName, setSaleProductName] = useState('');
  const [saleQty, setSaleQty] = useState('');
  const [saleUnit, setSaleUnit] = useState<ProductUnit>('kg');
  const [saleUnitPrice, setSaleUnitPrice] = useState('');
  const [saleDate, setSaleDate] = useState(todayIsoDate());
  const [saleDelivery, setSaleDelivery] = useState<DeliveryStatus>('entregado');
  const [salePayment, setSalePayment] = useState<PaymentStatus>('cobrado');
  const [saleDeductInv, setSaleDeductInv] = useState(true);
  const [saleNotes, setSaleNotes] = useState('');

  // Customer modal state
  const [custModalOpen, setCustModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [custName, setCustName] = useState('');
  const [custType, setCustType] = useState<BuyerType>('plaza_mercado');
  const [custPhone, setCustPhone] = useState('');
  const [custZone, setCustZone] = useState('');
  const [custNotes, setCustNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const harvestedInventory = useMemo(
    () => inventoryItems.filter((i) => i.itemType === 'producto_cosechado'),
    [inventoryItems]
  );

  const openNewSale = React.useCallback(() => {
    setTab('ventas');
    setSaleCustomerId(customers[0]?.id || '');
    setSaleCustomerName(customers[0]?.name || '');
    setSaleInvId('');
    setSaleProductName('');
    setSaleQty('');
    setSaleUnit('kg');
    setSaleUnitPrice('');
    setSaleDate(todayIsoDate());
    setSaleDelivery('entregado');
    setSalePayment('cobrado');
    setSaleDeductInv(true);
    setSaleNotes('');
    setSaleModalOpen(true);
  }, [customers]);

  React.useEffect(() => {
    if (externalTrigger === 'sale') {
      openNewSale();
      onConsumeExternalTrigger?.();
    }
  }, [externalTrigger, openNewSale, onConsumeExternalTrigger]);

  const handleSelectCustomer = (id: string) => {
    setSaleCustomerId(id);
    const found = customers.find((c) => c.id === id);
    if (found) setSaleCustomerName(found.name);
    else setSaleCustomerName('');
  };

  const handleSelectInventory = (id: string) => {
    setSaleInvId(id);
    const found = harvestedInventory.find((i) => i.id === id);
    if (found) {
      setSaleProductName(found.name);
      setSaleUnit(found.unit);
      if (found.unitValue > 0) setSaleUnitPrice(String(found.unitValue));
    }
  };

  const handleSaveSale = async (e: React.FormEvent) => {
    e.preventDefault();
    const qtyNum = Number(saleQty);
    if (!saleCustomerName.trim() || !saleProductName.trim() || !Number.isFinite(qtyNum) || qtyNum <= 0) {
      return;
    }
    setSubmitting(true);
    try {
      await createSale({
        customerId: saleCustomerId,
        customerName: saleCustomerName,
        inventoryItemId: saleInvId,
        productName: saleProductName,
        quantity: qtyNum,
        unit: saleUnit,
        unitPrice: Number(saleUnitPrice) || 0,
        saleDate,
        deliveryStatus: saleDelivery,
        paymentStatus: salePayment,
        notes: saleNotes,
        deductFromInventory: saleDeductInv && !!saleInvId,
      });
      setSaleModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openNewCustomer = () => {
    setEditingCustomer(null);
    setCustName('');
    setCustType('plaza_mercado');
    setCustPhone('');
    setCustZone('');
    setCustNotes('');
    setCustModalOpen(true);
  };

  const openEditCustomer = (c: Customer) => {
    setEditingCustomer(c);
    setCustName(c.name);
    setCustType(c.buyerType);
    setCustPhone(c.phone);
    setCustZone(c.zone);
    setCustNotes(c.notes);
    setCustModalOpen(true);
  };

  const handleSaveCustomer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!custName.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        name: custName,
        buyerType: custType,
        phone: custPhone,
        zone: custZone,
        notes: custNotes,
      };
      if (editingCustomer) {
        await updateCustomer(editingCustomer.id, payload);
      } else {
        await createCustomer(payload);
      }
      setCustModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredSales = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return sales;
    return sales.filter(
      (s) =>
        s.customerName.toLowerCase().includes(q) ||
        s.productName.toLowerCase().includes(q) ||
        s.notes.toLowerCase().includes(q)
    );
  }, [sales, search]);

  const filteredCustomers = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return customers;
    return customers.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.zone.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q)
    );
  }, [customers, search]);

  const totalLive = (Number(saleQty) || 0) * (Number(saleUnitPrice) || 0);

  const handleExportSales = () => {
    downloadCsv(
      `ventas_${todayIsoDate()}.csv`,
      [
        'Fecha',
        'Cliente',
        'Producto',
        'Cantidad',
        'Unidad',
        'Precio Unitario',
        'Total',
        'Entrega',
        'Pago',
        'Notas',
      ],
      filteredSales.map((s) => [
        s.saleDate,
        s.customerName,
        s.productName,
        s.quantity,
        UNIT_LABELS[s.unit],
        s.unitPrice,
        s.totalAmount,
        DELIVERY_STATUS_LABELS[s.deliveryStatus],
        PAYMENT_STATUS_LABELS[s.paymentStatus],
        s.notes,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Ventas, Pedidos y Clientes
          </h1>
          <p className="text-sm text-slate-600">
            Registra pedidos, entregas, cobros pendientes y tus compradores habituales.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'ventas' ? (
            <>
              {filteredSales.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportSales}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px] whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Exportar CSV
                </button>
              )}
              <button
                type="button"
                onClick={openNewSale}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Nueva venta
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={openNewCustomer}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Nuevo cliente
            </button>
          )}
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('ventas')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'ventas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Ventas y pedidos ({sales.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('clientes')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'clientes' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
            }`}
          >
            Clientes ({customers.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder={tab === 'ventas' ? 'Buscar cliente o producto...' : 'Buscar cliente o zona...'}
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {tab === 'ventas' &&
        (filteredSales.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title={search ? 'Sin coincidencias en ventas' : 'Aún no hay ventas anotadas'}
            description="Anota cada pedido o venta directa; si seleccionas un producto de bodega, se descuenta automáticamente de tus existencias."
            actionLabel={!search ? 'Registrar primera venta' : undefined}
            onAction={!search ? openNewSale : undefined}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Cliente y Producto</th>
                    <th className="py-3 px-4 text-right">Cantidad</th>
                    <th className="py-3 px-4 text-right">Total</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredSales.map((s) => {
                    const isClosed =
                      s.deliveryStatus === 'entregado' && s.paymentStatus === 'cobrado';
                    return (
                      <tr key={s.id} className="hover:bg-slate-50">
                        <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {formatDateShort(s.saleDate)}
                        </td>
                        <td className="py-3 px-4">
                          <div className="font-medium text-slate-900">{s.customerName}</div>
                          <div className="text-xs text-slate-600">{s.productName}</div>
                        </td>
                        <td className="py-3 px-4 text-right font-mono text-slate-800 tabular-nums whitespace-nowrap">
                          {formatNumber(s.quantity)} {UNIT_LABELS[s.unit]}
                        </td>
                        <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                          {formatCurrency(s.totalAmount, currency)}
                        </td>
                        <td className="py-3 px-4 text-xs whitespace-nowrap">
                          <div className="flex flex-col gap-0.5">
                            <span
                              className={
                                s.deliveryStatus === 'entregado'
                                  ? 'text-emerald-700 font-medium'
                                  : 'text-amber-700 font-medium'
                              }
                            >
                              {DELIVERY_STATUS_LABELS[s.deliveryStatus]}
                            </span>
                            <span
                              className={
                                s.paymentStatus === 'cobrado'
                                  ? 'text-slate-600'
                                  : 'text-red-700 font-medium'
                              }
                            >
                              {PAYMENT_STATUS_LABELS[s.paymentStatus]}
                            </span>
                          </div>
                        </td>
                        <td className="py-3 px-4 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            {!isClosed && s.deliveryStatus === 'pendiente' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSaleStatus(s.id, {
                                    deliveryStatus: 'entregado',
                                    paymentStatus: s.paymentStatus,
                                    notes: s.notes,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-800 hover:bg-slate-50"
                              >
                                Entregado
                              </button>
                            )}
                            {!isClosed && s.paymentStatus === 'por_cobrar' && (
                              <button
                                type="button"
                                onClick={() =>
                                  updateSaleStatus(s.id, {
                                    deliveryStatus: s.deliveryStatus,
                                    paymentStatus: 'cobrado',
                                    notes: s.notes,
                                  })
                                }
                                className="px-2.5 py-1.5 rounded-lg border border-emerald-600 bg-emerald-50 text-xs font-medium text-emerald-800 hover:bg-emerald-100"
                              >
                                Marcar cobrado
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => deleteSale(s.id)}
                              className="p-2 text-slate-500 hover:text-red-700 rounded-lg"
                              aria-label="Eliminar venta"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        ))}

      {tab === 'clientes' &&
        (filteredCustomers.length === 0 ? (
          <EmptyState
            icon={Users}
            title={search ? 'Sin clientes que coincidan' : 'Tu directorio de clientes está vacío'}
            description="Guarda los compradores, plazas o restaurantes a los que vendes tus cosechas."
            actionLabel={!search ? 'Agregar primer cliente' : undefined}
            onAction={!search ? openNewCustomer : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredCustomers.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <h3 className="font-display text-base font-semibold text-slate-900">{c.name}</h3>
                  <div className="text-xs text-slate-600">
                    <span>{BUYER_TYPE_LABELS[c.buyerType]}</span>
                    {c.zone && (
                      <>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span>{c.zone}</span>
                      </>
                    )}
                  </div>
                  {c.phone && (
                    <p className="text-xs font-mono text-slate-700 tabular-nums">{c.phone}</p>
                  )}
                  {c.notes && <p className="text-xs text-slate-500 pt-1">{c.notes}</p>}
                </div>

                <div className="flex items-center justify-end gap-1 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditCustomer(c)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCustomer(c.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-red-700 hover:bg-red-50"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Eliminar
                  </button>
                </div>
              </div>
            ))}
          </div>
        ))}

      {/* Modal: Sale */}
      <Modal open={saleModalOpen} onClose={() => setSaleModalOpen(false)} title="Registrar venta">
        <form onSubmit={handleSaveSale} className="space-y-4">
          {customers.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">
                Seleccionar cliente guardado (opcional)
              </label>
              <select
                value={saleCustomerId}
                onChange={(e) => handleSelectCustomer(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">Escribir otro comprador</option>
                {customers.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Nombre del comprador</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.customerName}
              value={saleCustomerName}
              onChange={(e) => setSaleCustomerName(e.target.value)}
              placeholder="Ej. Don Luis - Plaza Central"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          {harvestedInventory.length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">
                Tomar producto de bodega (opcional)
              </label>
              <select
                value={saleInvId}
                onChange={(e) => handleSelectInventory(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">Venta directa sin descontar de bodega</option>
                {harvestedInventory.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name} (Disponible: {formatNumber(item.quantity)} {item.unit})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Producto vendido</label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.itemName}
                value={saleProductName}
                onChange={(e) => setSaleProductName(e.target.value)}
                placeholder="Ej. Tomate chonto"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Fecha de venta</label>
              <input
                type="date"
                required
                value={saleDate}
                onChange={(e) => setSaleDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Cantidad</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={saleQty}
                onChange={(e) => setSaleQty(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Unidad</label>
              <select
                value={saleUnit}
                onChange={(e) => setSaleUnit(e.target.value as ProductUnit)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(UNIT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Precio c/u</label>
              <input
                type="number"
                step="0.01"
                min="0"
                required
                value={saleUnitPrice}
                onChange={(e) => setSaleUnitPrice(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-sm">
            <span className="text-slate-600">Total calculado</span>
            <span className="font-mono font-semibold text-slate-900 tabular-nums">
              {formatCurrency(totalLive, currency)}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Entrega</label>
              <select
                value={saleDelivery}
                onChange={(e) => setSaleDelivery(e.target.value as DeliveryStatus)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="entregado">Entregado</option>
                <option value="pendiente">Entrega pendiente</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Pago</label>
              <select
                value={salePayment}
                onChange={(e) => setSalePayment(e.target.value as PaymentStatus)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="cobrado">Cobrado</option>
                <option value="por_cobrar">Por cobrar</option>
              </select>
            </div>
          </div>

          {saleInvId && (
            <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={saleDeductInv}
                onChange={(e) => setSaleDeductInv(e.target.checked)}
                className="w-4 h-4 accent-emerald-700"
              />
              <span className="text-sm text-slate-800">
                Descontar automáticamente de la bodega al guardar
              </span>
            </label>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Notas (opcional)</label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.notesShort}
              value={saleNotes}
              onChange={(e) => setSaleNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setSaleModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar venta'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Customer */}
      <Modal
        open={custModalOpen}
        onClose={() => setCustModalOpen(false)}
        title={editingCustomer ? 'Editar cliente' : 'Nuevo cliente'}
      >
        <form onSubmit={handleSaveCustomer} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Nombre o negocio</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.customerName}
              value={custName}
              onChange={(e) => setCustName(e.target.value)}
              placeholder="Ej. Mercado Campesino La 14"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Tipo</label>
              <select
                value={custType}
                onChange={(e) => setCustType(e.target.value as BuyerType)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(BUYER_TYPE_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Teléfono</label>
              <input
                type="text"
                maxLength={FIELD_LIMITS.phone}
                value={custPhone}
                onChange={(e) => setCustPhone(e.target.value)}
                placeholder="Ej. 310 555 0192"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Ciudad o zona</label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.zone}
              value={custZone}
              onChange={(e) => setCustZone(e.target.value)}
              placeholder="Ej. Centro / Vereda El Valle"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Notas (opcional)</label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.notesShort}
              value={custNotes}
              onChange={(e) => setCustNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCustModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar cliente'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
