import React, { useEffect, useState } from 'react';
import { Cloud, HardDrive, Save, Wifi, WifiOff } from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import { AreaUnit, CurrencyCode, FIELD_LIMITS } from '../types';
import { AREA_UNIT_LABELS } from '../utils/formatters';
import { PWAInstallButton } from './PWAInstallButton';

export const FarmSettingsView: React.FC = () => {
  const {
    farmProfile,
    saveFarmProfile,
    storageMode,
    user,
    isOnline,
    signInWithGoogle,
    logout,
    authError,
  } = useAgro();

  const [farmName, setFarmName] = useState(farmProfile?.farmName || '');
  const [location, setLocation] = useState(farmProfile?.location || '');
  const [currency, setCurrency] = useState<CurrencyCode>(farmProfile?.currency || 'COP');
  const [totalArea, setTotalArea] = useState(
    farmProfile?.totalArea !== undefined ? String(farmProfile.totalArea) : '0'
  );
  const [areaUnit, setAreaUnit] = useState<AreaUnit>(farmProfile?.areaUnit || 'hectareas');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (farmProfile) {
      setFarmName(farmProfile.farmName);
      setLocation(farmProfile.location);
      setCurrency(farmProfile.currency);
      setTotalArea(String(farmProfile.totalArea));
      setAreaUnit(farmProfile.areaUnit);
    }
  }, [farmProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!farmName.trim()) return;
    setSaving(true);
    try {
      await saveFarmProfile({
        farmName,
        location,
        currency,
        totalArea: Number(totalArea) || 0,
        areaUnit,
      });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-slate-900">Mi Finca y Respaldo</h1>
        <p className="text-sm text-slate-600">
          Personaliza los datos de tu finca, la moneda y el modo de sincronización con o sin
          internet.
        </p>
      </div>

      {/* Farm Profile Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
      >
        <h2 className="font-display text-base font-semibold text-slate-900">
          Información de la finca
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Nombre de la finca</label>
            <input
              type="text"
              required
              maxLength={FIELD_LIMITS.farmName}
              value={farmName}
              onChange={(e) => setFarmName(e.target.value)}
              placeholder="Ej. Finca La Esperanza"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">
              Vereda, municipio o región
            </label>
            <input
              type="text"
              maxLength={FIELD_LIMITS.location}
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="Ej. Yopal, Casanare"
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Moneda</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm bg-white"
            >
              <option value="COP">COP (Peso colombiano)</option>
              <option value="USD">USD (Dólar)</option>
              <option value="MXN">MXN (Peso mexicano)</option>
              <option value="PEN">PEN (Sol peruano)</option>
              <option value="ARS">ARS (Peso argentino)</option>
              <option value="CLP">CLP (Peso chileno)</option>
              <option value="EUR">EUR (Euro)</option>
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Área total</label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={totalArea}
              onChange={(e) => setTotalArea(e.target.value)}
              className="w-full px-3 py-2.5 border border-slate-300 rounded-lg text-sm font-mono tabular-nums"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-sm font-medium text-slate-800">Unidad de área</label>
            <select
              value={areaUnit}
              onChange={(e) => setAreaUnit(e.target.value as AreaUnit)}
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

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 disabled:opacity-60 min-h-[44px]"
          >
            <Save className="w-4 h-4" />
            {saving ? 'Guardando...' : 'Guardar configuración'}
          </button>
        </div>
      </form>

      {/* Sync & Offline Status */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-base font-semibold text-slate-900">
            Sincronización, cuenta e instalación
          </h2>
          <PWAInstallButton />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              {storageMode === 'cloud' ? (
                <Cloud className="w-4 h-4 text-emerald-700" />
              ) : (
                <HardDrive className="w-4 h-4 text-slate-700" />
              )}
              <span>
                {storageMode === 'cloud'
                  ? 'Cuenta en la nube activa'
                  : 'Modo local (solo este dispositivo)'}
              </span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {storageMode === 'cloud'
                ? `Conectado como ${user?.email || 'usuario'}. Tus cambios se guardan sin internet en el dispositivo y sincronizan automáticamente al volver la señal.`
                : 'Tus anotaciones se guardan localmente en este dispositivo. Cuando tengas internet puedes iniciar sesión con Google para respaldarlas en la nube.'}
            </p>
          </div>

          <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-1.5">
            <div className="flex items-center gap-2 font-semibold text-slate-900">
              {isOnline ? (
                <Wifi className="w-4 h-4 text-emerald-700" />
              ) : (
                <WifiOff className="w-4 h-4 text-amber-700" />
              )}
              <span>{isOnline ? 'Conexión a internet disponible' : 'Trabajando sin internet'}</span>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              {isOnline
                ? 'Sincronización activa en tiempo real.'
                : 'Puedes seguir anotando cosechas, ventas, gastos y tareas normalmente; todo queda guardado.'}
            </p>
          </div>
        </div>

        {authError && (
          <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
            {authError}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          {storageMode === 'local' ? (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px]"
            >
              <Cloud className="w-4 h-4" />
              Conectar cuenta de Google para respaldar en la nube
            </button>
          ) : (
            <button
              type="button"
              onClick={logout}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px]"
            >
              Cerrar sesión
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
