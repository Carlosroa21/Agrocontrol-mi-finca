import React, { useState } from 'react';
import {
  Calendar,
  Cloud,
  DollarSign,
  HardDrive,
  LayoutDashboard,
  LogOut,
  Menu,
  Plus,
  Settings,
  ShoppingBag,
  Sprout,
  Warehouse,
  WifiOff,
  X,
} from 'lucide-react';
import { CalendarView } from './components/CalendarView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ExpensesProfitView } from './components/ExpensesProfitView';
import { FarmSettingsView } from './components/FarmSettingsView';
import { InventoryView } from './components/InventoryView';
import { OverviewView } from './components/OverviewView';
import { PlotsHarvestsView } from './components/PlotsHarvestsView';
import { PWAInstallButton } from './components/PWAInstallButton';
import { SalesCustomersView } from './components/SalesCustomersView';
import { WelcomeScreen } from './components/WelcomeScreen';
import { AgroProvider, useAgro } from './context/AgroContext';
import { ActiveSection } from './types';

const NAV_ITEMS: { id: ActiveSection; label: string; shortLabel: string; icon: React.ElementType }[] = [
  { id: 'resumen', label: 'Resumen', shortLabel: 'Resumen', icon: LayoutDashboard },
  { id: 'lotes_cosechas', label: 'Lotes y Cosechas', shortLabel: 'Cosechas', icon: Sprout },
  { id: 'bodega', label: 'Bodega y Empaques', shortLabel: 'Bodega', icon: Warehouse },
  { id: 'ventas', label: 'Ventas y Clientes', shortLabel: 'Ventas', icon: ShoppingBag },
  { id: 'costos', label: 'Costos y Ganancias', shortLabel: 'Gastos', icon: DollarSign },
  { id: 'calendario', label: 'Calendario', shortLabel: 'Agenda', icon: Calendar },
  { id: 'finca', label: 'Mi Finca', shortLabel: 'Finca', icon: Settings },
];

const SECTION_TITLES: Record<ActiveSection, string> = {
  resumen: 'Resumen',
  lotes_cosechas: 'Lotes y Cosechas',
  bodega: 'Bodega y Empaques',
  ventas: 'Ventas y Clientes',
  costos: 'Costos y Ganancias',
  calendario: 'Calendario',
  finca: 'Mi Finca',
};

const AgroWorkspace: React.FC = () => {
  const {
    authReady,
    storageMode,
    isOnline,
    user,
    farmProfile,
    actionFeedback,
    clearFeedback,
    logout,
  } = useAgro();

  const [section, setSection] = useState<ActiveSection>('resumen');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [triggerHarvest, setTriggerHarvest] = useState<'harvest' | null>(null);
  const [triggerSale, setTriggerSale] = useState<'sale' | null>(null);
  const [triggerExpense, setTriggerExpense] = useState<'expense' | null>(null);
  const [triggerTask, setTriggerTask] = useState<'task' | null>(null);

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-6">
        <div className="text-sm text-slate-600 font-medium">Cargando espacio de trabajo...</div>
      </div>
    );
  }

  if (storageMode === 'none') {
    return <WelcomeScreen />;
  }

  const handleQuickAction = (action: 'harvest' | 'sale' | 'expense' | 'task') => {
    if (action === 'harvest') {
      setSection('lotes_cosechas');
      setTriggerHarvest('harvest');
    } else if (action === 'sale') {
      setSection('ventas');
      setTriggerSale('sale');
    } else if (action === 'expense') {
      setSection('costos');
      setTriggerExpense('expense');
    } else if (action === 'task') {
      setSection('calendario');
      setTriggerTask('task');
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 bg-white border-r border-slate-200">
        <div className="h-16 px-6 flex items-center border-b border-slate-200">
          <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap">
            AgroControl
          </span>
        </div>

        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-emerald-50 text-emerald-800'
                    : 'text-slate-700 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-emerald-700' : 'text-slate-500'}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-200 space-y-3">
          <PWAInstallButton />

          <div className="flex items-center justify-between gap-2 px-2 text-xs text-slate-600">
            <div className="flex items-center gap-2 min-w-0">
              {storageMode === 'cloud' ? (
                <Cloud className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
              ) : (
                <HardDrive className="w-3.5 h-3.5 text-slate-600 shrink-0" />
              )}
              <span className="truncate">
                {storageMode === 'cloud' ? user?.email || 'En la nube' : 'Modo local'}
              </span>
            </div>
            <button
              type="button"
              onClick={logout}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded-md shrink-0"
              title="Salir"
              aria-label="Salir del espacio actual"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Column */}
      <div className="flex-1 lg:pl-64 flex flex-col min-h-screen pb-20 lg:pb-0">
        {/* Top Bar (3-zone contract) */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-lg"
              aria-label="Abrir menú"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex items-center gap-2 text-sm min-w-0 truncate">
              <span className="text-slate-500 hidden sm:inline truncate">
                {farmProfile?.farmName || 'AgroControl'}
              </span>
              <span className="text-slate-400 hidden sm:inline" aria-hidden="true">
                /
              </span>
              <span className="font-semibold text-slate-900 truncate">
                {SECTION_TITLES[section]}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => handleQuickAction('harvest')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs sm:text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Plus className="w-4 h-4" />
              Anotar cosecha
            </button>
          </div>
        </header>

        {/* Offline Connectivity Banner */}
        {!isOnline && (
          <div className="bg-amber-50 border-b border-amber-200 px-4 sm:px-6 py-2.5 flex items-center gap-2.5 text-xs sm:text-sm text-amber-900">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>
              Sin conexión a internet · Tus anotaciones se guardan en este dispositivo y se
              sincronizarán automáticamente al volver la señal.
            </span>
          </div>
        )}

        {/* Transient Action Feedback */}
        {actionFeedback && (
          <div className="bg-emerald-50 border-b border-emerald-200 px-4 sm:px-6 py-2.5 flex items-center justify-between gap-4 text-xs sm:text-sm text-emerald-900">
            <span>{actionFeedback}</span>
            <button
              type="button"
              onClick={clearFeedback}
              className="p-1 text-emerald-800 hover:text-emerald-950"
              aria-label="Cerrar aviso"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Active View */}
        <main className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
          {section === 'resumen' && (
            <OverviewView onNavigate={setSection} onQuickAction={handleQuickAction} />
          )}
          {section === 'lotes_cosechas' && (
            <PlotsHarvestsView
              externalTrigger={triggerHarvest}
              onConsumeExternalTrigger={() => setTriggerHarvest(null)}
            />
          )}
          {section === 'bodega' && <InventoryView />}
          {section === 'ventas' && (
            <SalesCustomersView
              externalTrigger={triggerSale}
              onConsumeExternalTrigger={() => setTriggerSale(null)}
            />
          )}
          {section === 'costos' && (
            <ExpensesProfitView
              externalTrigger={triggerExpense}
              onConsumeExternalTrigger={() => setTriggerExpense(null)}
            />
          )}
          {section === 'calendario' && (
            <CalendarView
              externalTrigger={triggerTask}
              onConsumeExternalTrigger={() => setTriggerTask(null)}
            />
          )}
          {section === 'finca' && <FarmSettingsView />}
        </main>
      </div>

      {/* Mobile Bottom Navigation (5 core thumb-reachable tabs) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 bg-white border-t border-slate-200 grid grid-cols-5">
        {NAV_ITEMS.slice(0, 5).map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`py-2 px-1 flex flex-col items-center justify-center gap-1 text-[11px] font-medium min-h-[56px] ${
                active ? 'text-emerald-700' : 'text-slate-600'
              }`}
            >
              <Icon className="w-5 h-5" />
              <span className="truncate max-w-full">{item.shortLabel}</span>
            </button>
          );
        })}
      </nav>

      {/* Mobile Full Drawer */}
      {mobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 z-50 bg-slate-900/50 flex"
          onClick={(e) => {
            if (e.target === e.currentTarget) setMobileMenuOpen(false);
          }}
        >
          <div className="w-72 max-w-[85vw] bg-white h-full flex flex-col justify-between p-4">
            <div className="space-y-4">
              <div className="flex items-center justify-between px-2 pb-3 border-b border-slate-200">
                <span className="font-display text-lg font-bold text-slate-900">AgroControl</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-2 text-slate-600 rounded-lg"
                  aria-label="Cerrar menú"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
              <div className="space-y-1">
                {NAV_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = section === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setSection(item.id);
                        setMobileMenuOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-3.5 py-3 rounded-lg text-sm font-medium ${
                        active ? 'bg-emerald-50 text-emerald-800' : 'text-slate-700'
                      }`}
                    >
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200 space-y-3">
              <PWAInstallButton />
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                }}
                className="w-full flex items-center gap-2 px-3 py-2.5 rounded-lg border border-slate-300 text-sm font-medium text-slate-800"
              >
                <LogOut className="w-4 h-4" />
                Cerrar / cambiar modo
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <AgroProvider>
        <AgroWorkspace />
      </AgroProvider>
    </ErrorBoundary>
  );
}
