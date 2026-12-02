import React, { useMemo, useState } from 'react';
import { Download, Edit2, MapPin, Plus, Search, Sprout, Trash2, Wheat } from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import {
  AreaUnit,
  CropCategory,
  CropCycle,
  CycleStatus,
  FIELD_LIMITS,
  HarvestDestination,
  HarvestQuality,
  Plot,
  ProductUnit,
} from '../types';
import { downloadCsv } from '../utils/csvExport';
import {
  AREA_UNIT_LABELS,
  CROP_CATEGORY_LABELS,
  CYCLE_STATUS_LABELS,
  DESTINATION_LABELS,
  formatDateShort,
  formatNumber,
  QUALITY_LABELS,
  todayIsoDate,
  UNIT_LABELS,
} from '../utils/formatters';
import { EmptyState } from './EmptyState';
import { Modal } from './Modal';

type SubTab = 'cosechas' | 'siembras' | 'lotes';

interface PlotsHarvestsViewProps {
  externalTrigger?: 'harvest' | null;
  onConsumeExternalTrigger?: () => void;
}

export const PlotsHarvestsView: React.FC<PlotsHarvestsViewProps> = ({
  externalTrigger,
  onConsumeExternalTrigger,
}) => {
  const {
    plots,
    cropCycles,
    harvests,
    createPlot,
    updatePlot,
    deletePlot,
    createCropCycle,
    updateCropCycle,
    deleteCropCycle,
    createHarvest,
    deleteHarvest,
  } = useAgro();

  const [tab, setTab] = useState<SubTab>('cosechas');
  const [search, setSearch] = useState('');

  // Plot modal
  const [plotModalOpen, setPlotModalOpen] = useState(false);
  const [editingPlot, setEditingPlot] = useState<Plot | null>(null);
  const [plotName, setPlotName] = useState('');
  const [plotArea, setPlotArea] = useState('1');
  const [plotAreaUnit, setPlotAreaUnit] = useState<AreaUnit>('hectareas');
  const [plotSector, setPlotSector] = useState('');
  const [plotNotes, setPlotNotes] = useState('');

  // Cycle modal
  const [cycleModalOpen, setCycleModalOpen] = useState(false);
  const [editingCycle, setEditingCycle] = useState<CropCycle | null>(null);
  const [cyclePlotId, setCyclePlotId] = useState('');
  const [cycleCropName, setCycleCropName] = useState('');
  const [cycleCategory, setCycleCategory] = useState<CropCategory>('verdura');
  const [cycleSowingDate, setCycleSowingDate] = useState(todayIsoDate());
  const [cycleExpectedDate, setCycleExpectedDate] = useState(todayIsoDate());
  const [cycleStatus, setCycleStatus] = useState<CycleStatus>('activo');
  const [cycleNotes, setCycleNotes] = useState('');

  // Harvest modal
  const [harvestModalOpen, setHarvestModalOpen] = useState(false);
  const [harvCropName, setHarvCropName] = useState('');
  const [harvPlotId, setHarvPlotId] = useState('');
  const [harvCycleId, setHarvCycleId] = useState('');
  const [harvDate, setHarvDate] = useState(todayIsoDate());
  const [harvQty, setHarvQty] = useState('');
  const [harvUnit, setHarvUnit] = useState<ProductUnit>('kg');
  const [harvQuality, setHarvQuality] = useState<HarvestQuality>('primera');
  const [harvDest, setHarvDest] = useState<HarvestDestination>('bodega');
  const [harvAddToInv, setHarvAddToInv] = useState(true);
  const [harvNotes, setHarvNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const openNewHarvest = React.useCallback(() => {
    setTab('cosechas');
    setHarvCropName('');
    setHarvPlotId(plots[0]?.id || '');
    setHarvCycleId('');
    setHarvDate(todayIsoDate());
    setHarvQty('');
    setHarvUnit('kg');
    setHarvQuality('primera');
    setHarvDest('bodega');
    setHarvAddToInv(true);
    setHarvNotes('');
    setHarvestModalOpen(true);
  }, [plots]);

  React.useEffect(() => {
    if (externalTrigger === 'harvest') {
      openNewHarvest();
      onConsumeExternalTrigger?.();
    }
  }, [externalTrigger, openNewHarvest, onConsumeExternalTrigger]);

  const openNewPlot = () => {
    setEditingPlot(null);
    setPlotName('');
    setPlotArea('1');
    setPlotAreaUnit('hectareas');
    setPlotSector('');
    setPlotNotes('');
    setPlotModalOpen(true);
  };

  const openEditPlot = (p: Plot) => {
    setEditingPlot(p);
    setPlotName(p.name);
    setPlotArea(String(p.area));
    setPlotAreaUnit(p.areaUnit);
    setPlotSector(p.soilOrSector);
    setPlotNotes(p.notes);
    setPlotModalOpen(true);
  };

  const handleSavePlot = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!plotName.trim()) return;
    setSubmitting(true);
    try {
      const payload = {
        name: plotName,
        area: Number(plotArea) || 1,
        areaUnit: plotAreaUnit,
        soilOrSector: plotSector,
        notes: plotNotes,
      };
      if (editingPlot) {
        await updatePlot(editingPlot.id, payload);
      } else {
        await createPlot(payload);
      }
      setPlotModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const openNewCycle = () => {
    setEditingCycle(null);
    setCyclePlotId(plots[0]?.id || '');
    setCycleCropName('');
    setCycleCategory('verdura');
    setCycleSowingDate(todayIsoDate());
    setCycleExpectedDate(todayIsoDate());
    setCycleStatus('activo');
    setCycleNotes('');
    setCycleModalOpen(true);
  };

  const openEditCycle = (c: CropCycle) => {
    setEditingCycle(c);
    setCyclePlotId(c.plotId);
    setCycleCropName(c.cropName);
    setCycleCategory(c.category);
    setCycleSowingDate(c.sowingDate);
    setCycleExpectedDate(c.expectedHarvestDate);
    setCycleStatus(c.status);
    setCycleNotes(c.notes);
    setCycleModalOpen(true);
  };

  const handleSaveCycle = async (e: React.FormEvent) => {
    e.preventDefault();
    const plot = plots.find((p) => p.id === cyclePlotId);
    if (!cycleCropName.trim() || (!editingCycle && !plot)) return;
    setSubmitting(true);
    try {
      if (editingCycle) {
        await updateCropCycle(editingCycle.id, {
          cropName: cycleCropName,
          category: cycleCategory,
          sowingDate: cycleSowingDate,
          expectedHarvestDate: cycleExpectedDate,
          status: cycleStatus,
          notes: cycleNotes,
        });
      } else if (plot) {
        await createCropCycle({
          plotId: plot.id,
          plotName: plot.name,
          cropName: cycleCropName,
          category: cycleCategory,
          sowingDate: cycleSowingDate,
          expectedHarvestDate: cycleExpectedDate,
          status: cycleStatus,
          notes: cycleNotes,
        });
      }
      setCycleModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSelectCycleInHarvest = (cycleId: string) => {
    setHarvCycleId(cycleId);
    const found = cropCycles.find((c) => c.id === cycleId);
    if (found) {
      setHarvCropName(found.cropName);
      setHarvPlotId(found.plotId);
    }
  };

  const handleSaveHarvest = async (e: React.FormEvent) => {
    e.preventDefault();
    const qtyNum = Number(harvQty);
    if (!harvCropName.trim() || !Number.isFinite(qtyNum) || qtyNum <= 0) return;
    setSubmitting(true);
    try {
      const plot = plots.find((p) => p.id === harvPlotId);
      await createHarvest({
        plotId: plot?.id || '',
        plotName: plot?.name || 'General',
        cycleId: harvCycleId,
        cropName: harvCropName,
        harvestDate: harvDate,
        quantity: qtyNum,
        unit: harvUnit,
        quality: harvQuality,
        destination: harvDest,
        notes: harvNotes,
        addToInventory: harvAddToInv && harvDest === 'bodega',
      });
      setHarvestModalOpen(false);
    } finally {
      setSubmitting(false);
    }
  };

  const filteredHarvests = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return harvests;
    return harvests.filter(
      (h) =>
        h.cropName.toLowerCase().includes(q) ||
        h.plotName.toLowerCase().includes(q) ||
        h.notes.toLowerCase().includes(q)
    );
  }, [harvests, search]);

  const filteredCycles = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return cropCycles;
    return cropCycles.filter(
      (c) =>
        c.cropName.toLowerCase().includes(q) ||
        c.plotName.toLowerCase().includes(q) ||
        c.notes.toLowerCase().includes(q)
    );
  }, [cropCycles, search]);

  const filteredPlots = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return plots;
    return plots.filter(
      (p) =>
        p.name.toLowerCase().includes(q) ||
        p.soilOrSector.toLowerCase().includes(q) ||
        p.notes.toLowerCase().includes(q)
    );
  }, [plots, search]);

  const handleExportHarvests = () => {
    downloadCsv(
      `cosechas_${todayIsoDate()}.csv`,
      ['Fecha', 'Cultivo', 'Lote', 'Cantidad', 'Unidad', 'Calidad', 'Destino', 'Notas'],
      filteredHarvests.map((h) => [
        h.harvestDate,
        h.cropName,
        h.plotName,
        h.quantity,
        UNIT_LABELS[h.unit],
        QUALITY_LABELS[h.quality],
        DESTINATION_LABELS[h.destination],
        h.notes,
      ])
    );
  };

  return (
    <div className="space-y-6">
      {/* Header & Primary Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Lotes, Siembras y Cosechas
          </h1>
          <p className="text-sm text-slate-600">
            Registra tus parcelas, ciclos de cultivo y cada cosecha recogida.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {tab === 'cosechas' && (
            <>
              {filteredHarvests.length > 0 && (
                <button
                  type="button"
                  onClick={handleExportHarvests}
                  className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px] whitespace-nowrap"
                >
                  <Download className="w-4 h-4" />
                  Exportar CSV
                </button>
              )}
              <button
                type="button"
                onClick={openNewHarvest}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap"
              >
                <Plus className="w-4 h-4" />
                Anotar cosecha
              </button>
            </>
          )}
          {tab === 'siembras' && (
            <button
              type="button"
              onClick={openNewCycle}
              disabled={plots.length === 0}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors disabled:opacity-50 min-h-[44px] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Nueva siembra
            </button>
          )}
          {tab === 'lotes' && (
            <button
              type="button"
              onClick={openNewPlot}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px] whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              Nuevo lote
            </button>
          )}
        </div>
      </div>

      {/* Tabs + Search */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 rounded-lg self-start">
          <button
            type="button"
            onClick={() => setTab('cosechas')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'cosechas'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Cosechas ({harvests.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('siembras')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'siembras'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Siembras ({cropCycles.length})
          </button>
          <button
            type="button"
            onClick={() => setTab('lotes')}
            className={`px-3.5 py-2 text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
              tab === 'lotes'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Lotes ({plots.length})
          </button>
        </div>

        <div className="relative w-full sm:w-72">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar cultivo o lote..."
            className="w-full pl-9 pr-3 py-2 bg-white border border-slate-300 rounded-lg text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
      </div>

      {/* Tab Content: Cosechas */}
      {tab === 'cosechas' &&
        (filteredHarvests.length === 0 ? (
          <EmptyState
            icon={Wheat}
            title={search ? 'Sin coincidencias en cosechas' : 'Aún no has anotado cosechas'}
            description={
              search
                ? 'Prueba con otro nombre de cultivo o lote.'
                : 'Anota aquí cada cosecha que recojas en campo; si el destino es bodega, se suma automáticamente a tu inventario.'
            }
            actionLabel={!search ? 'Anotar primera cosecha' : undefined}
            onAction={!search ? openNewHarvest : undefined}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Fecha</th>
                    <th className="py-3 px-4">Cultivo y Lote</th>
                    <th className="py-3 px-4 text-right">Cantidad</th>
                    <th className="py-3 px-4">Calidad y Destino</th>
                    <th className="py-3 px-4">Notas</th>
                    <th className="py-3 px-4 text-right">Acción</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredHarvests.map((h) => (
                    <tr key={h.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDateShort(h.harvestDate)}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{h.cropName}</div>
                        <div className="text-xs text-slate-500">{h.plotName}</div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {formatNumber(h.quantity)} {UNIT_LABELS[h.unit]}
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-700 whitespace-nowrap">
                        <span>{QUALITY_LABELS[h.quality]}</span>
                        <span className="mx-1.5 text-slate-400" aria-hidden="true">
                          ·
                        </span>
                        <span>{DESTINATION_LABELS[h.destination]}</span>
                      </td>
                      <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate">
                        {h.notes || '—'}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          onClick={() => deleteHarvest(h.id)}
                          className="p-2 text-slate-500 hover:text-red-700 rounded-lg transition-colors"
                          aria-label="Eliminar cosecha"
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
        ))}

      {/* Tab Content: Siembras */}
      {tab === 'siembras' &&
        (plots.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title="Crea primero un lote para registrar siembras"
            description="Las siembras se asocian a un lote de tu finca para llevar el control de fechas y cosechas esperadas."
            actionLabel="Crear primer lote"
            onAction={() => {
              setTab('lotes');
              openNewPlot();
            }}
          />
        ) : filteredCycles.length === 0 ? (
          <EmptyState
            icon={Sprout}
            title={search ? 'Sin coincidencias en siembras' : 'No tienes siembras registradas'}
            description="Anota qué sembraste en cada lote y la fecha estimada en que esperas cosechar."
            actionLabel={!search ? 'Registrar primera siembra' : undefined}
            onAction={!search ? openNewCycle : undefined}
          />
        ) : (
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                    <th className="py-3 px-4">Cultivo</th>
                    <th className="py-3 px-4">Lote y Tipo</th>
                    <th className="py-3 px-4">Siembra</th>
                    <th className="py-3 px-4">Cosecha estimada</th>
                    <th className="py-3 px-4">Estado</th>
                    <th className="py-3 px-4 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {filteredCycles.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-medium text-slate-900">{c.cropName}</td>
                      <td className="py-3 px-4 text-xs text-slate-600">
                        {c.plotName} · {CROP_CATEGORY_LABELS[c.category]}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDateShort(c.sowingDate)}
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                        {formatDateShort(c.expectedHarvestDate)}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium whitespace-nowrap">
                        <span
                          className={
                            c.status === 'activo'
                              ? 'text-emerald-700'
                              : c.status === 'cosechado'
                                ? 'text-amber-700'
                                : 'text-slate-500'
                          }
                        >
                          {CYCLE_STATUS_LABELS[c.status]}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {c.status !== 'finalizado' && (
                          <button
                            type="button"
                            onClick={() => openEditCycle(c)}
                            className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                            aria-label="Editar siembra"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => deleteCropCycle(c.id)}
                          className="p-2 text-slate-500 hover:text-red-700 rounded-lg"
                          aria-label="Eliminar siembra"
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
        ))}

      {/* Tab Content: Lotes */}
      {tab === 'lotes' &&
        (filteredPlots.length === 0 ? (
          <EmptyState
            icon={MapPin}
            title={search ? 'Sin coincidencias en lotes' : 'Aún no has creado lotes'}
            description="Divide tu finca en lotes o parcelas (ej. Lote Norte, Invernadero 1) para organizar siembras, gastos y cosechas."
            actionLabel={!search ? 'Crear primer lote' : undefined}
            onAction={!search ? openNewPlot : undefined}
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredPlots.map((p) => (
              <div
                key={p.id}
                className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-semibold text-slate-900">
                      {p.name}
                    </h3>
                    <span className="font-mono text-xs font-medium text-slate-700 tabular-nums whitespace-nowrap">
                      {formatNumber(p.area)} {AREA_UNIT_LABELS[p.areaUnit]}
                    </span>
                  </div>
                  {p.soilOrSector && <p className="text-xs text-slate-600">{p.soilOrSector}</p>}
                  {p.notes && <p className="text-xs text-slate-500 pt-1">{p.notes}</p>}
                </div>

                <div className="flex items-center justify-end gap-1 border-t border-slate-100 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditPlot(p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-slate-700 hover:bg-slate-100"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                    Editar
                  </button>
                  <button
                    type="button"
                    onClick={() => deletePlot(p.id)}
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

      {/* Modal: Plot */}
      <Modal
        open={plotModalOpen}
        onClose={() => setPlotModalOpen(false)}
        title={editingPlot ? 'Editar lote' : 'Nuevo lote de cultivo'}
      >
        <form onSubmit={handleSavePlot} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Nombre del lote</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.plotName}
              value={plotName}
              onChange={(e) => setPlotName(e.target.value)}
              placeholder="Ej. Lote El Roble"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Área</label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                required
                value={plotArea}
                onChange={(e) => setPlotArea(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Unidad</label>
              <select
                value={plotAreaUnit}
                onChange={(e) => setPlotAreaUnit(e.target.value as AreaUnit)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(AREA_UNIT_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              Sector o tipo de suelo (opcional)
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.soilOrSector}
              value={plotSector}
              onChange={(e) => setPlotSector(e.target.value)}
              placeholder="Ej. Parte alta, suelo franco"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Notas (opcional)</label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.notesLong}
              value={plotNotes}
              onChange={(e) => setPlotNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>
          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setPlotModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar lote'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: CropCycle */}
      <Modal
        open={cycleModalOpen}
        onClose={() => setCycleModalOpen(false)}
        title={editingCycle ? 'Editar siembra' : 'Registrar nueva siembra'}
      >
        <form onSubmit={handleSaveCycle} className="space-y-4">
          {!editingCycle && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Lote</label>
              <select
                required
                value={cyclePlotId}
                onChange={(e) => setCyclePlotId(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Cultivo</label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.cropName}
                value={cycleCropName}
                onChange={(e) => setCycleCropName(e.target.value)}
                placeholder="Ej. Tomate chonto, Maíz, Mango"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Categoría</label>
              <select
                value={cycleCategory}
                onChange={(e) => setCycleCategory(e.target.value as CropCategory)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(CROP_CATEGORY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Fecha de siembra</label>
              <input
                type="date"
                required
                value={cycleSowingDate}
                onChange={(e) => setCycleSowingDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">
                Cosecha estimada
              </label>
              <input
                type="date"
                required
                value={cycleExpectedDate}
                onChange={(e) => setCycleExpectedDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Estado del ciclo</label>
            <select
              value={cycleStatus}
              onChange={(e) => setCycleStatus(e.target.value as CycleStatus)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              {Object.entries(CYCLE_STATUS_LABELS).map(([k, label]) => (
                <option key={k} value={k}>
                  {label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Notas (opcional)</label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.notesLong}
              value={cycleNotes}
              onChange={(e) => setCycleNotes(e.target.value)}
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setCycleModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar siembra'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal: Harvest */}
      <Modal
        open={harvestModalOpen}
        onClose={() => setHarvestModalOpen(false)}
        title="Anotar cosecha"
        subtitle="Registra exactamente lo cosechado hoy."
      >
        <form onSubmit={handleSaveHarvest} className="space-y-4">
          {cropCycles.filter((c) => c.status !== 'finalizado').length > 0 && (
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">
                Asociar a una siembra activa (opcional)
              </label>
              <select
                value={harvCycleId}
                onChange={(e) => handleSelectCycleInHarvest(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">Registro libre (sin siembra previa)</option>
                {cropCycles
                  .filter((c) => c.status !== 'finalizado')
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.cropName} — {c.plotName}
                    </option>
                  ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">
                Producto / Cultivo cosechado
              </label>
              <input
                type="text"
                required
                maxLength={FIELD_LIMITS.cropName}
                value={harvCropName}
                onChange={(e) => setHarvCropName(e.target.value)}
                placeholder="Ej. Tomate, Aguacate, Frijol"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Lote (opcional)</label>
              <select
                value={harvPlotId}
                onChange={(e) => setHarvPlotId(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                <option value="">General / Sin lote</option>
                {plots.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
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
                min="0.01"
                required
                value={harvQty}
                onChange={(e) => setHarvQty(e.target.value)}
                placeholder="0"
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
              />
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Unidad</label>
              <select
                value={harvUnit}
                onChange={(e) => setHarvUnit(e.target.value as ProductUnit)}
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
              <label className="block text-sm font-medium text-slate-800">Fecha</label>
              <input
                type="date"
                required
                value={harvDate}
                onChange={(e) => setHarvDate(e.target.value)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Calidad</label>
              <select
                value={harvQuality}
                onChange={(e) => setHarvQuality(e.target.value as HarvestQuality)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(QUALITY_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1.5">
              <label className="block text-sm font-medium text-slate-800">Destino</label>
              <select
                value={harvDest}
                onChange={(e) => setHarvDest(e.target.value as HarvestDestination)}
                className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
              >
                {Object.entries(DESTINATION_LABELS).map(([k, label]) => (
                  <option key={k} value={k}>
                    {label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {harvDest === 'bodega' && (
            <label className="flex items-center gap-2.5 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
              <input
                type="checkbox"
                checked={harvAddToInv}
                onChange={(e) => setHarvAddToInv(e.target.checked)}
                className="w-4 h-4 accent-emerald-700"
              />
              <span className="text-sm text-slate-800">
                Sumar esta cantidad automáticamente al inventario de bodega
              </span>
            </label>
          )}

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Notas (opcional)</label>
            <textarea
              rows={2}
              maxLength={FIELD_LIMITS.notesLong}
              value={harvNotes}
              onChange={(e) => setHarvNotes(e.target.value)}
              placeholder="Ej. Corte de la mañana, clima seco"
              className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setHarvestModalOpen(false)}
              className="px-4 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-700"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60"
            >
              {submitting ? 'Guardando...' : 'Guardar cosecha'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
