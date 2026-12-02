import React, { useState } from 'react';
import { Check, Copy, Download, Smartphone, X } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'primary' | 'subtle' }> = ({
  variant = 'subtle',
}) => {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  };

  const handleCopyUrl = async () => {
    try {
      await navigator.clipboard.writeText(window.location.origin);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2500);
    } catch {
      // ignore
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={
          variant === 'primary'
            ? 'inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors whitespace-nowrap shrink-0 min-h-[44px]'
            : 'inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0 min-h-[40px]'
        }
      >
        {isIOS ? (
          <Smartphone className="w-4 h-4 shrink-0" />
        ) : (
          <Download className="w-4 h-4 shrink-0" />
        )}
        Descargar en el celular
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
          onClick={(e) => {
            if (e.target === e.currentTarget) setShowGuide(false);
          }}
        >
          <div className="w-full max-w-md rounded-xl bg-white border border-slate-200 p-6 space-y-5">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <img
                  src="/app-icon.png"
                  alt="Icono de AgroControl"
                  className="w-14 h-14 rounded-2xl border border-slate-200 object-cover shrink-0"
                />
                <div>
                  <h3 className="font-display text-lg font-semibold text-slate-900">
                    Instalar AgroControl en tu celular
                  </h3>
                  <p className="text-xs text-slate-600">
                    Se agregará con este ícono del campo y funcionará sin internet.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="p-2 text-slate-500 hover:text-slate-900 rounded-lg"
                aria-label="Cerrar"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {isIOS ? (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">En iPhone o iPad (Safari):</p>
                <ol className="space-y-1.5 list-decimal list-inside">
                  <li>
                    Abre el enlace en <strong>Safari</strong> (no dentro de otra app).
                  </li>
                  <li>
                    Toca el botón <strong>Compartir</strong> en la barra inferior.
                  </li>
                  <li>
                    Elige <strong>Agregar a inicio</strong> y confirma.
                  </li>
                </ol>
              </div>
            ) : (
              <div className="p-4 rounded-lg bg-slate-50 border border-slate-200 space-y-2 text-sm text-slate-700">
                <p className="font-semibold text-slate-900">En Android (Google Chrome):</p>
                <ol className="space-y-1.5 list-decimal list-inside">
                  <li>
                    Abre este enlace directamente en <strong>Chrome</strong> en tu celular.
                  </li>
                  <li>
                    Toca el menú de tres puntos (<strong>⋮</strong>) arriba a la derecha.
                  </li>
                  <li>
                    Selecciona <strong>Instalar aplicación</strong> o{' '}
                    <strong>Agregar a la pantalla principal</strong>.
                  </li>
                </ol>
              </div>
            )}

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <button
                type="button"
                onClick={handleCopyUrl}
                className="flex-1 inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-sm font-medium hover:bg-slate-50 transition-colors min-h-[44px]"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-700" /> : <Copy className="w-4 h-4" />}
                {copied ? 'Enlace copiado' : 'Copiar enlace de la app'}
              </button>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="px-5 py-2.5 rounded-lg bg-emerald-700 text-white text-sm font-medium hover:bg-emerald-800 transition-colors min-h-[44px]"
              >
                Entendido
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
