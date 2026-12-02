import React, { useMemo, useState } from 'react';
import {
  Calendar as CalendarIcon,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Circle,
  Edit2,
  Plus,
  Trash2,
} from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import { FIELD_LIMITS, FieldTask, TaskPriority, TaskStatus, TaskType } from '../types';
import {
  formatDateShort,
  TASK_PRIORITY_LABELS,
  TASK_TYPE_LABELS,
  todayIsoDate,
} from '../utils/formatters';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';

type FilterStatus = 'pendiente' | 'vencida' | 'completada' | 'todas';

interface CalendarViewProps {
  externalTrigger?: 'task' | null;
  onConsumeExternalTrigger?: () => void;
}

const MONTH_NAMES = [
  'Enero',
  'Febrero',
  'Marzo',
  'Abril',
  'Mayo',
  'Junio',
  'Julio',
  'Agosto',
  'Septiembre',
  'Octubre',
  'Noviembre',
  'Diciembre',
];

export const CalendarView: React.FC<CalendarViewProps> = ({
  externalTrigger,
  onConsumeExternalTrigger,
}) => {
  const { plots, tasks, createTask, updateTask, toggleTaskStatus, deleteTask } = useAgro();
  const today = todayIsoDate();

  const [statusFilter, setStatusFilter] = useState<FilterStatus>('pendiente');
  const [typeFilter, setTypeFilter] = useState<'todos' | TaskType>('todos');

  const now = new Date();
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());
  const [selectedDay, setSelectedDay] = useState<string | null>(null);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<FieldTask | null>(null);
  const [title, setTitle] = useState('');
  const [taskType, setTaskType] = useState<TaskType>('riego');
  const [plotId, setPlotId] = useState('');
  const [dueDate, setDueDate] = useState(todayIsoDate());
  const [priority, setPriority] = useState<TaskPriority>('normal');
  const [status, setStatus] = useState<TaskStatus>('pendiente');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openNew = React.useCallback(
    (prefillDate?: string) => {
      setEditing(null);
      setTitle('');
      setTaskType('riego');
      setPlotId('');
      setDueDate(prefillDate || todayIsoDate());
      setPriority('normal');
      setStatus('pendiente');
      setNotes('');
      setModalOpen(true);
    },
    []
  );

  React.useEffect(() => {
    if (externalTrigger === 'task') {
      openNew();
      onConsumeExternalTrigger?.();
    }
  }, [externalTrigger, openNew, onConsumeExternalTrigger]);

  const openEdit = (t: FieldTask) => {
    setEditing(t);
    setTitle(t.title);
    setTaskType(t.taskType);
    setPlotId(t.plotId);
    setDueDate(t.dueDate);
    setPriority(t.priority);
    setStatus(t.status);
    setNotes(t.notes);
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSubmitting(true);
    try {
      const plot = plots.find((p) => p.id === plotId);
      if (editing) {
        await updateTask(editing.id, {
          title,
          taskType,
          plotId: plot?.id || '',
          plotName: plot?.name || '',
          dueDate,
          priority,
          status,
          notes,
        });
      } else {
        await createTask({
          title,
          taskType,
          plotId: plot?.id || '',
          plotName: plot?.name || '',
          dueDate,
          priority,
          notes,
        });
      }
      setModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const monthCells = useMemo(() => {
    const firstDay = new Date(viewYear, viewMonth, 1);
    const startWeekday = (firstDay.getDay() + 6) % 7; // Monday = 0
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (string | null)[] = [];
    for (let i = 0; i < startWeekday; i += 1) cells.push(null);
    for (let d = 1; d <= daysInMonth; d += 1) {
      const iso = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      cells.push(iso);
    }
    return cells;
  }, [viewYear, viewMonth]);

  const tasksByDate = useMemo(() => {
    const map = new Map<string, FieldTask[]>();
    for (const t of tasks) {
      const list = map.get(t.dueDate) || [];
      list.push(t);
      map.set(t.dueDate, list);
    }
    return map;
  }, [tasks]);

  const filteredTasks = useMemo(() => {
    return tasks.filter((t) => {
      if (selectedDay && t.dueDate !== selectedDay) return false;
      if (typeFilter !== 'todos' && t.taskType !== typeFilter) return false;
      if (statusFilter === 'pendiente' && t.status !== 'pendiente') return false;
      if (statusFilter === 'completada' && t.status !== 'completada') return false;
      if (statusFilter === 'vencida' && !(t.status === 'pendiente' && t.dueDate < today)) {
        return false;
      }
      return true;
    });
  }, [tasks, selectedDay, typeFilter, statusFilter, today]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Calendario de Labores
          </h1>
          <p className="text-sm text-slate-600">
            Programa riegos, fertilizaciones, controles fitosanitarios y fechas de cosecha.
          </p>
        </div>

        <button
          type="button"
          onClick={() => openNew(selectedDay || undefined)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          Programar labor
        </button>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Monthly Calendar Grid */}
        <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-semibold text-slate-900">
              {MONTH_NAMES[viewMonth]} {viewYear}
            </h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={prevMonth}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={nextMonth}
                className="p-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-slate-700"
                aria-label="Mes siguiente"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1 text-center text-xs font-medium text-slate-500">
            <span>Lu</span>
            <span>Ma</span>
            <span>Mi</span>
            <span>Ju</span>
            <span>Vi</span>
            <span>Sá</span>
            <span>Do</span>
          </div>

          <div className="grid grid-cols-7 gap-1">
            {monthCells.map((iso, idx) => {
              if (!iso) return <div key={`empty-${idx}`} className="h-10" />;
              const dayTasks = tasksByDate.get(iso) || [];
              const hasPending = dayTasks.some((t) => t.status === 'pendiente');
              const isSelected = selectedDay === iso;
              const isToday = iso === today;
              const dayNum = Number(iso.slice(8));

              return (
                <button
                  key={iso}
                  type="button"
                  onClick={() => setSelectedDay(isSelected ? null : iso)}
                  className={`h-10 rounded-lg font-mono text-xs tabular-nums flex flex-col items-center justify-center border transition-colors ${
                    isSelected
                      ? 'bg-emerald-700 text-white border-emerald-700 font-semibold'
                      : isToday
                        ? 'bg-emerald-50 text-emerald-900 border-emerald-300 font-semibold'
                        : 'bg-white text-slate-800 border-transparent hover:bg-slate-100'
                  }`}
                >
                  <span>{dayNum}</span>
                  {dayTasks.length > 0 && (
                    <span
                      className={`text-[10px] leading-none ${
                        isSelected
                          ? 'text-emerald-100'
                          : hasPending
                            ? 'text-amber-700 font-semibold'
                            : 'text-emerald-700'
                      }`}
                    >
                      {dayTasks.length}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {selectedDay && (
            <div className="flex items-center justify-between pt-2 border-t border-slate-200 text-xs">
              <span className="text-slate-700">
                Filtrando día: <strong className="font-mono">{formatDateShort(selectedDay)}</strong>
              </span>
              <button
                type="button"
                onClick={() => setSelectedDay(null)}
                className="font-medium text-emerald-700 hover:underline"
              >
                Ver todo el mes
              </button>
            </div>
          )}
        </div>

        {/* Agenda & Filter Controls */}
        <div className="xl:col-span-7 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
              <button
                type="button"
                onClick={() => setStatusFilter('pendiente')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === 'pendiente' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Pendientes
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('vencida')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === 'vencida' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Vencidas
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('completada')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === 'completada'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                Completadas
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter('todas')}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                  statusFilter === 'todas' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Todas
              </button>
            </div>

            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'todos' | TaskType)}
              className="px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs sm:text-sm text-slate-800 self-start"
            >
              <option value="todos">Todos los tipos</option>
              {Object.entries(TASK_TYPE_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          {filteredTasks.length === 0 ? (
            <EmptyState
              icon={CalendarIcon}
              title={
                tasks.length === 0
                  ? 'No tienes labores programadas aún'
                  : 'No hay labores en esta vista'
              }
              description="Anota fechas de riego, aplicación de abonos o días de cosecha para no olvidar ninguna actividad en tus lotes."
              actionLabel="Programar labor"
              onAction={() => openNew(selectedDay || undefined)}
            />
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden divide-y divide-slate-200">
              {filteredTasks.map((t) => {
                const isDone = t.status === 'completada';
                const isOverdue = !isDone && t.dueDate < today;
                return (
                  <div
                    key={t.id}
                    className="p-4 flex items-start justify-between gap-3 hover:bg-slate-50"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() =>
                          toggleTaskStatus(t.id, isDone ? 'pendiente' : 'completada')
                        }
                        className={`mt-0.5 shrink-0 rounded-full p-1 transition-colors ${
                          isDone
                            ? 'text-emerald-700 hover:text-emerald-800'
                            : 'text-slate-400 hover:text-emerald-700'
                        }`}
                        aria-label={isDone ? 'Reabrir labor' : 'Marcar como completada'}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-5 h-5" />
                        ) : (
                          <Circle className="w-5 h-5" />
                        )}
                      </button>

                      <div className="min-w-0 space-y-1">
                        <p
                          className={`text-sm font-medium ${
                            isDone ? 'line-through text-slate-500' : 'text-slate-900'
                          }`}
                        >
                          {t.title}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-slate-600">
                          <span>{TASK_TYPE_LABELS[t.taskType]}</span>
                          {t.plotName && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span>{t.plotName}</span>
                            </>
                          )}
                          <span aria-hidden="true">·</span>
                          <span
                            className={`font-mono tabular-nums ${
                              isOverdue ? 'text-red-700 font-semibold' : ''
                            }`}
                          >
                            {formatDateShort(t.dueDate)}
                            {isOverdue ? ' (Vencida)' : ''}
                          </span>
                          {t.priority === 'alta' && !isDone && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-amber-700 font-semibold">Prioritaria</span>
                            </>
                          )}
                        </div>
                        {t.notes && <p className="text-xs text-slate-500">{t.notes}</p>}
                      </div>
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => openEdit(t)}
                        className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                        aria-label="Editar labor"
                      >
                        <Edit2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteTask(t.id)}
                        className="p-2 text-slate-500 hover:text-red-700 rounded-lg"
                        aria-label="Eliminar labor"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Editar labor agrícola' : 'Programar labor agrícola'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Descripción de la labor</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.taskTitle}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ej. Riego por goteo lote norte / Abonar tomate"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Tipo de labor</label>
              <select
                value={taskType}
                onChange={(e) => setTaskType(e.target.value as TaskType)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(TASK_TYPE_LABELS).map(([k, label]) => (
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
                <option value="">General</option>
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
              <label className="block text-sm font-medium text-slate-800">Fecha programada</label>
              <input
                type="date"
                required
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Prioridad</label>
              <select
                value={priority}
                onChange={(e) => setPriority(e.target.value as TaskPriority)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(TASK_PRIORITY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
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
              {submitting ? 'Guardando...' : 'Guardar labor'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
