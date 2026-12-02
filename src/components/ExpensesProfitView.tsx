import React, { useMemo, useState } from 'react';
import { DollarSign, Download, Edit2, Plus, Search, Trash2 } from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import { Expense, ExpenseCategory, FIELD_LIMITS } from '../types';
import { downloadCsv } from '../utils/csvExport';
import {
  EXPENSE_CATEGORY_LABELS,
  formatCurrency,
  formatDateShort,
  todayIsoDate,
} from '../utils/formatters';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';

interface ExpensesProfitViewProps {
  externalTrigger?: 'expense' | null;
  onConsumeExternalTrigger?: () => void;
}

export const ExpensesProfitView: React.FC<ExpensesProfitViewProps> = ({
  externalTrigger,
  onConsumeExternalTrigger,
}) => {
  const {
    farmProfile,
    plots,
    sales,
    expenses,
    createExpense,
    updateExpense,
    deleteExpense,
  } = useAgro();

  const currency = farmProfile?.currency || 'COP';
  const [catFilter, setCatFilter] = useState<'todas' | ExpenseCategory>('todas');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Expense | null>(null);
  const [concept, setConcept] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('fertilizantes');
  const [plotId, setPlotId] = useState('');
  const [amount, setAmount] = useState('');
  const [expenseDate, setExpenseDate] = useState(todayIsoDate());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openNew = React.useCallback(() => {
    setEditing(null);
    setConcept('');
    setCategory('fertilizantes');
    setPlotId('');
    setAmount('');
    setExpenseDate(todayIsoDate());
    setNotes('');
    setModalOpen(true);
  }, []);

  React.useEffect(() => {
    if (externalTrigger === 'expense') {
      openNew();
      onConsumeExternalTrigger?.();
    }
  }, [externalTrigger, openNew, onConsumeExternalTrigger]);

  const openEdit = (exp: Expense) => {
    setEditing(exp);
    setConcept(exp.concept);
    setCategory(exp.category);
    setPlotId(exp.plotId);
    setAmount(String(exp.amount));
    setExpenseDate(exp.expenseDate);
    setNotes(exp.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const numAmount = Number(amount);
    if (!concept.trim() || !Number.isFinite(numAmount) || numAmount <= 0) return;
    setSubmitting(true);
    try {
      const plot = plots.find((p) => p.id === plotId);
      const payload = {
        concept,
        category,
        plotId: plot?.id || '',
        plotName: plot?.name || '',
        amount: numAmount,
        expenseDate,
        notes,
      };
      if (editing) {
        await updateExpense(editing.id, payload);
      } else {
        await createExpense(payload);
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const financials = useMemo(() => {
    const collected = sales
      .filter((s) => s.paymentStatus === 'cobrado')
      .reduce((acc, s) => acc + s.totalAmount, 0);
    const pending = sales
      .filter((s) => s.paymentStatus === 'por_cobrar')
      .reduce((acc, s) => acc + s.totalAmount, 0);
    const totalCosts = expenses.reduce((acc, e) => acc + e.amount, 0);
    const net = collected - totalCosts;

    const byCategory = new Map<ExpenseCategory, number>();
    for (const e of expenses) {
      byCategory.set(e.category, (byCategory.get(e.category) || 0) + e.amount);
    }

    const breakdown = Array.from(byCategory.entries())
      .map(([cat, total]) => ({
        cat,
        label: EXPENSE_CATEGORY_LABELS[cat],
        total,
        pct: totalCosts > 0 ? Math.round((total / totalCosts) * 100) : 0,
      }))
      .sort((a, b) => b.total - a.total);

    return { collected, pending, totalCosts, net, breakdown };
  }, [sales, expenses]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return expenses.filter((e) => {
      if (catFilter !== 'todas' && e.category !== catFilter) return false;
      if (
        q &&
        !e.concept.toLowerCase().includes(q) &&
        !e.plotName.toLowerCase().includes(q) &&
        !e.notes.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [expenses, catFilter, search]);

  const handleExportExpenses = () => {
    downloadCsv(
      `gastos_${todayIsoDate()}.csv`,
      ['Fecha', 'Concepto', 'Categoría', 'Lote', 'Monto', 'Notas'],
      filtered.map((e) => [
        e.expenseDate,
        e.concept,
        EXPENSE_CATEGORY_LABELS[e.category],
        e.plotName || 'General',
        e.amount,
        e.notes,
      ])
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">Costos y Ganancias</h1>
          <p className="text-sm text-slate-600">
            Controla gastos de insumos, jornales y empaques frente a tus ingresos por ventas.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleExportExpenses}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              Exportar CSV
            </button>
          )}
          <button
            type="button"
            onClick={openNew}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Registrar gasto
          </button>
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-600">Ingresos cobrados</p>
          <p className="font-mono text-xl font-semibold text-emerald-700 tabular-nums">
            {formatCurrency(financials.collected, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-600">Ventas por cobrar</p>
          <p className="font-mono text-xl font-semibold text-amber-700 tabular-nums">
            {formatCurrency(financials.pending, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-600">Costos y jornales</p>
          <p className="font-mono text-xl font-semibold text-slate-900 tabular-nums">
            {formatCurrency(financials.totalCosts, currency)}
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-1">
          <p className="text-xs font-medium text-slate-600">Ganancia neta real</p>
          <p
            className={`font-mono text-xl font-semibold tabular-nums ${
              financials.net >= 0 ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {formatCurrency(financials.net, currency)}
          </p>
        </div>
      </div>

      {/* Category Distribution */}
      {financials.breakdown.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Distribución de gastos por rubro
          </h2>
          <div className="space-y-3">
            {financials.breakdown.map((row) => (
              <div key={row.cat} className="space-y-1">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <span className="font-medium text-slate-800">{row.label}</span>
                  <span className="font-mono text-slate-700 tabular-nums">
                    {formatCurrency(row.total, currency)} ({row.pct}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-emerald-700 rounded-full"
                    style={{ width: `${Math.max(3, row.pct)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Filter & Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as 'todas' | ExpenseCategory)}
          className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-800 self-start"
        >
          <option value="todas">Todas las categorías ({expenses.length})</option>
          {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, label]) => (
            <option key={k} value={k}>
              {label}
            </option>
          ))}
        </select>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar concepto o lote..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={DollarSign}
          title={
            expenses.length === 0
              ? 'Aún no has registrado gastos'
              : 'Sin gastos que coincidan con el filtro'
          }
          description="Anota compras de semillas, abonos, jornales, empaques o transporte para conocer la ganancia real de tus cosechas."
          actionLabel={expenses.length === 0 ? 'Registrar primer gasto' : undefined}
          onAction={expenses.length === 0 ? openNew : undefined}
        />
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                  <th className="py-3 px-4">Fecha</th>
                  <th className="py-3 px-4">Concepto</th>
                  <th className="py-3 px-4">Rubro y Lote</th>
                  <th className="py-3 px-4 text-right">Monto</th>
                  <th className="py-3 px-4 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((exp) => (
                  <tr key={exp.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                      {formatDateShort(exp.expenseDate)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">{exp.concept}</div>
                      {exp.notes && (
                        <div className="text-xs text-slate-500 max-w-xs truncate">{exp.notes}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-xs text-slate-600">
                      <span>{EXPENSE_CATEGORY_LABELS[exp.category]}</span>
                      {exp.plotName && (
                        <>
                          <span className="mx-1.5" aria-hidden="true">
                            ·
                          </span>
                          <span>{exp.plotName}</span>
                        </>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(exp.amount, currency)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => openEdit(exp)}
                        className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                        aria-label="Editar gasto"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteExpense(exp.id)}
                        className="p-2 text-slate-500 hover:text-red-700 rounded-lg"
                        aria-label="Eliminar gasto"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar gasto' : 'Registrar gasto o jornal'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Concepto del gasto</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.concept}
              value={concept}
              onChange={(e) => setConcept(e.target.value)}
              placeholder="Ej. 3 bultos de abono triple 15 / 2 jornales desyerba"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Categoría</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(EXPENSE_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Lote (opcional)</label>
              <select
                value={plotId}
                onChange={(e) => setPlotId(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">Gasto general de la finca</option>
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Monto</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Fecha</label>
              <input
                type="date"
                required
                value={expenseDate}
                onChange={(e) => setExpenseDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono"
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
              {submitting ? 'Guardando...' : 'Guardar gasto'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
