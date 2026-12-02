import React, { useState } from 'react';
import { Cloud, HardDrive, Sprout, WifiOff } from 'lucide-react';
import { useAgro } from '../context/AgroContext';
import { PWAInstallButton } from './PWAInstallButton';

export const WelcomeScreen: React.FC = () => {
  const { signInWithGoogle, enterLocalOfflineMode, authError, isOnline } = useAgro();
  const [imgError, setImgError] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="bg-white border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-8">
        <span className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
          AgroControl
        </span>
        <div className="flex items-center gap-3 shrink-0">
          <PWAInstallButton />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-8">
        <div className="max-w-5xl w-full bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 lg:grid-cols-2 items-stretch">
          <div className="p-6 sm:p-10 flex flex-col justify-between space-y-8">
            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <img
                  src="/app-icon.png"
                  alt="Icono de AgroControl"
                  className="w-12 h-12 rounded-xl border border-slate-200 object-cover shrink-0"
                />
                <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-slate-600">
                  <span>Cultivos variados</span>
                  <span aria-hidden="true">·</span>
                  <span>Bodega y ventas</span>
                  <span aria-hidden="true">·</span>
                  <span>Con y sin internet</span>
                </div>
              </div>

              <h1
                className="font-display text-3xl sm:text-4xl font-bold text-slate-900 leading-tight max-w-xl"
                style={{ textWrap: 'balance' }}
              >
                Tu cuaderno de campo claro, en blanco y listo para cada cosecha
              </h1>

              <p className="text-base text-slate-700 leading-relaxed">
                Registra tus lotes, siembras, cosechas diarias, inventario de bodega, ventas,
                costos y calendario de labores desde cero. Funciona aunque pierdas la señal en la
                finca y sincroniza cuando vuelves a conectarte.
              </p>
            </div>

            <div className="space-y-3">
              {!isOnline && (
                <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 text-sm">
                  <WifiOff className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>
                    En este momento no tienes internet. Puedes entrar directo en modo local para
                    anotar tus cosechas y subirlas a tu cuenta después.
                  </span>
                </div>
              )}

              {authError && (
                <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-800 text-sm">
                  {authError}
                </div>
              )}

              <button
                type="button"
                onClick={signInWithGoogle}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg bg-emerald-700 text-white text-base font-medium hover:bg-emerald-800 transition-colors min-h-[48px]"
              >
                <Cloud className="w-5 h-5 shrink-0" />
                Continuar con Google (Nube + Offline)
              </button>

              <button
                type="button"
                onClick={enterLocalOfflineMode}
                className="w-full inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-lg border border-slate-300 bg-white text-slate-900 text-base font-medium hover:bg-slate-50 transition-colors min-h-[48px]"
              >
                <HardDrive className="w-5 h-5 shrink-0 text-slate-700" />
                Entrar sin internet (solo este dispositivo)
              </button>

              <p className="text-xs text-slate-500 pt-1">
                Sin datos de ejemplo precargados: cada lote, cosecha y gasto lo anotas tú.
              </p>
            </div>
          </div>

          <div className="relative min-h-[260px] lg:min-h-full bg-slate-100">
            {!imgError ? (
              <img
                src="/src/assets/images/hero_agro_field_1796174151948.jpg"
                alt="Cultivos variados en parcela agrícola familiar al amanecer"
                referrerPolicy="no-referrer"
                onError={() => setImgError(true)}
                className="w-full h-full object-cover lg:h-full"
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center bg-gradient-to-br from-emerald-50 to-slate-100">
                <Sprout className="w-12 h-12 text-emerald-700 mb-3" />
                <p className="text-sm font-medium text-slate-700">
                  Gestión agrícola pensada para el campo
                </p>
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
