/**
 * La planta 3D del tratamiento seleccionado.
 *  - Panel cerrado: la escena ocupa TODA la pantalla y los textos flotan encima.
 *  - Panel abierto (primer tercio): diseño ordenado en columna — logo y selector arriba,
 *    planta centrada en su propio espacio y botón abajo, sin que nada se superponga.
 * Tocar raíces u hojas abre su biología en el panel derecho.
 */
import { lazy, Suspense, useState } from 'react';
import { TREATMENTS, TREATMENT_IDS } from '../../config/experiment';
import { useSnapshot } from '../../store/igrisStore';
import { useUi } from '../../state/ui';
import { useIsMobile } from '../../state/useIsMobile';
import { Segmented } from '../common/primitives';
import { ModelBoundary } from '../three/FittedModel';
import type { BioZone, TagKind } from './PlantScene';
import { sceneDataFor } from './useSceneData';
import { IconAnalysis, IgrisButton } from '../common/IgrisButton';
import { FieldDevicesButton } from '../field/FieldDevices';
import { usePlantSpecies } from '../../state/species';

const PlantScene = lazy(() => import('./PlantScene'));

/** Logo original de IGRIS (public/igris/logo.png). Si aún no está, se muestra el nombre. */
function Logo({ className = 'h-24' }: { className?: string }) {
  const [missing, setMissing] = useState(false);
  if (missing)
    return (
      <div>
        <div className="bg-gradient-to-r from-[#a6e07a] via-[#5fd6e6] to-[#7cc3ff] bg-clip-text text-2xl font-bold tracking-[0.22em] text-transparent">IGRIS</div>
        <p className="text-[11px] text-white/85">Intelligent Growth Response &amp; Interaction System</p>
      </div>
    );
  // Logo con fondo transparente y halo: va directo sobre el fondo oscuro.
  // logo-recorte.png es una copia sin márgenes vacíos del original (logo.png).
  return (
    <img
      src="/igris/logo-recorte.png"
      alt="IGRIS"
      draggable={false}
      onError={(e) => {
        const img = e.currentTarget;
        if (!img.src.endsWith('/igris/logo.png')) img.src = '/igris/logo.png';
        else setMissing(true);
      }}
      className={`${className} w-auto object-contain drop-shadow-[0_2px_10px_rgba(0,0,0,0.35)]`}
    />
  );
}

export function PlantStage() {
  const species = usePlantSpecies();
  const s = useSnapshot();
  const ui = useUi();
  const mobile = useIsMobile();
  // Escritorio con panel abierto: columna ordenada. Móvil con panel abierto: franja superior mínima.
  const compact = ui.panelOpen && !mobile;
  const mini = ui.panelOpen && mobile;
  const tr = ui.treatment;
  const t = TREATMENTS[tr];
  const plant = ui.selectedPlant && s.plantById.get(ui.selectedPlant)?.treatmentId === tr ? ui.selectedPlant : null;
  const zone: BioZone | null = !ui.explorerOpen ? null : ui.section === 'microbiome' ? 'roots' : ui.section === 'proteins' ? 'leaves' : null;

  const openZone = (z: BioZone) => {
    ui.setSection(z === 'roots' ? 'microbiome' : 'proteins');
    ui.setExplorerOpen(true);
  };
  /** Etiqueta tocada: suelo → historial de humedad del tratamiento; aire/luz → sección Ambiente. */
  const openTag = (k: TagKind) => {
    if (k === 'soil') {
      ui.setSection('history');
      ui.setExplorerOpen(true);
    } else {
      ui.setExplorerOpen(false);
      ui.setTab('environment');
    }
  };

  const header = (
    <>
      <header
        className={`${compact ? 'relative shrink-0' : 'pointer-events-none absolute inset-x-0 top-0 z-10'} flex items-start justify-between ${
          mobile ? (mini ? 'gap-2 px-3 pt-2' : 'gap-3 px-3 pt-3') : 'gap-4 px-6 pt-5'
        }`}
      >
        <div className="pointer-events-auto">
          <Logo className={mini ? 'h-9' : mobile ? 'h-14' : 'h-24'} />
        </div>
        <div className="pointer-events-auto">
          <Segmented
            size={mobile ? 'sm' : 'md'}
            value={tr}
            onChange={(id) => {
              ui.setTreatment(id);
              ui.openPlant(null);
            }}
            options={TREATMENT_IDS.map((id) => ({
              value: id,
              label: (
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full" style={{ background: TREATMENTS[id].color }} />
                  {id}
                </span>
              ),
            }))}
          />
        </div>
      </header>
      {!mini && (
        <div className={`${compact ? 'relative shrink-0 pt-3' : `pointer-events-none absolute left-0 z-10 ${mobile ? 'top-[76px]' : 'top-[128px]'}`} ${mobile ? 'px-3' : 'px-6'}`}>
          <p className="text-sm font-medium text-white">
            {tr} · {t.label}
          </p>
          <p className="text-xs text-white/85">{plant ? `Planta ${plant}` : 'Media del tratamiento'} · datos en vivo</p>
        </div>
      )}
    </>
  );

  const analysisButton = (
    <IgrisButton
      onClick={() => {
        ui.setExplorerOpen(false);
        ui.setTab('analysis');
      }}
      aria-label="Análisis IGRIS"
      aria-pressed={ui.tab === 'analysis' && !ui.explorerOpen}
      active={ui.tab === 'analysis' && !ui.explorerOpen}
      icon={<IconAnalysis />}
      kicker="Análisis"
      title="IGRIS"
      size={compact || mobile ? 'md' : 'lg'}
      className="pointer-events-auto"
    />
  );

  return (
    <aside className={`relative h-full min-h-0 overflow-hidden ${compact ? 'flex flex-col' : ''}`}>
      {/* Mismo orden en ambos modos: así la escena 3D no se vuelve a montar al abrir/cerrar el panel. */}
      {header}

      {/* Escena 3D: pantalla completa (panel cerrado) o su propio espacio recortado (panel abierto). */}
      <div
        className={`${compact ? 'relative min-h-0 flex-1 overflow-hidden' : 'absolute inset-0'} bg-[radial-gradient(ellipse_at_50%_48%,rgba(214,245,190,0.30),rgba(120,220,230,0.10)_38%,transparent_65%)]`}
      >
        {s.status === 'ready' && (
          <ModelBoundary fallback={<div className="grid h-full place-items-center text-sm text-white/85">No se pudo mostrar la planta 3D.</div>}>
            <Suspense fallback={<div className="grid h-full place-items-center text-sm text-white/85">Cargando planta 3D…</div>}>
              <PlantScene data={sceneDataFor(s, tr, plant)} accent={t.color} sceneKey={`${tr}-${plant ?? 'mean'}`} zone={zone} onZone={openZone} onTag={openTag} compact={compact} mini={mini} species={species} />
            </Suspense>
          </ModelBoundary>
        )}
      </div>

      {compact ? (
        <div className="flex shrink-0 flex-wrap items-center justify-center gap-3 px-6 pt-2 pb-4">
          {analysisButton}
          <FieldDevicesButton compact />
        </div>
      ) : (
        <div
          className={`pointer-events-none absolute z-10 flex ${mobile ? 'bottom-2 left-3 flex-col items-start gap-2' : 'bottom-4 left-6 items-center gap-3'}`}
        >
          {analysisButton}
          <FieldDevicesButton compact={mobile} />
        </div>
      )}
    </aside>
  );
}
