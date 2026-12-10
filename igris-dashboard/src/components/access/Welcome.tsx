/**
 * Pantalla de bienvenida (pública): solo la portada de IGRIS y el acceso al dashboard.
 * Las secciones informativas (qué hacemos, sensores, análisis, Mini IGRIS…) están en preparación:
 * "Conocer IGRIS" muestra "Próximamente". La versión completa anterior quedó en el historial.
 */
import { useEffect, useState } from 'react';
import { TIMING } from '../../config/experiment';

/** Íconos de línea simples (24×24), en el color del texto. */
function Icon({ d, className = 'h-6 w-6' }: { d: string; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
}
const ICONS = {
  drop: 'M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11z',
  thermo: 'M14 14.8V5a2 2 0 0 0-4 0v9.8a4 4 0 1 0 4 0zM12 9v7',
  cloud: 'M7 18h10a4 4 0 0 0 .5-8 6 6 0 0 0-11.4 1.6A3.3 3.3 0 0 0 7 18z',
  sun: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  co2: 'M4 15a3 3 0 0 1 0-6M10 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6zM16 12h2a1.5 1.5 0 0 1 0 3h-1l3 3',
  root: 'M12 3v8M12 11c-3 2-5 5-6 9M12 11c3 2 5 5 6 9M12 11v9M9 15l-2 1M15 15l2 1',
  leaf: 'M5 19C5 10 11 4 20 4c0 9-6 15-15 15zM5 19l8-8',
  chip: 'M8 8h8v8H8zM10 2v3M14 2v3M10 19v3M14 19v3M2 10h3M2 14h3M19 10h3M19 14h3',
  server: 'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
  chart: 'M3 21h18M3 21V3M7 15l4-5 3 3 5-7',
  alert: 'M12 3 2 20h20L12 3zM12 10v4M12 17h.01',
  chat: 'M4 5h16v11H9l-5 4V5z',
  field: 'M3 20h18M5 20V9l7-5 7 5v11M9 20v-6h6v6',
  wifi: 'M2 9a15 15 0 0 1 20 0M5 12.5a10 10 0 0 1 14 0M8.5 16a5 5 0 0 1 7 0M12 19.5h.01',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21a8 8 0 0 1 16 0',
};

/** Imagen de portada: se prueba cada formato en orden; si ninguno existe se usa la portada ilustrada. */
const BANNERS = ['/igris/portada-web.webp', '/igris/portada.png', '/igris/portada.webp', '/igris/portada.jpg'];

/** IGRISense: el equipo de campo, todavía en desarrollo. */
function IgriSenseSoon() {
  return (
    <div className="mt-10 flex flex-col items-center gap-6 rounded-3xl bg-white/[0.06] p-6 ring-1 ring-white/15 backdrop-blur-sm md:flex-row md:p-8">
      <div className="grid shrink-0 place-items-center rounded-2xl bg-white px-6 py-4 shadow-lg">
        <img src="/igris/igrisense-logo.png" alt="IGRISense" draggable={false} className="h-20 w-auto" />
      </div>
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="text-2xl font-semibold text-white">IGRISense</h2>
          <span className="rounded-full bg-[#a6e07a]/20 px-3 py-1 text-xs font-semibold text-[#c8f0a4] ring-1 ring-[#a6e07a]/40">Próximamente</span>
        </div>
        <p className="mt-2 max-w-3xl text-base leading-relaxed text-white/85">
          Un pequeño equipo con pantalla que se instala en tu campo, junto a tus plantas. Mide el agua del suelo, el clima y cómo está la planta, y envía los
          datos sin cables (por 4G o LoRa) al Cerebro de IGRIS. Allí, tus datos se analizan con inteligencia artificial mediante modelos
          entrenados para tu cultivo, lo que te entrega recomendaciones agronómicas y te permite anticipar su comportamiento en tiempo real.
        </p>
      </div>
    </div>
  );
}

export function Welcome({ onLogin, onGuest }: { onLogin: () => void; onGuest: () => void }) {
  const [bannerIdx, setBannerIdx] = useState(0);
  const banner = BANNERS[bannerIdx] ?? null;
  const nextBanner = () => setBannerIdx((i) => i + 1);
  // Aviso breve "Próximamente" al tocar una sección que aún no está publicada.
  const [soon, setSoon] = useState<string | null>(null);
  useEffect(() => {
    if (!soon) return;
    const t = setTimeout(() => setSoon(null), 2200);
    return () => clearTimeout(t);
  }, [soon]);
  return (
    <div className="h-full overflow-y-auto scroll-smooth text-white">
      {/* Barra superior fija */}
      <header className="sticky top-0 z-20 border-b border-white/10 bg-[#0c3a3f]/80 backdrop-blur-md">
        <div className="mx-auto flex h-20 max-w-6xl items-center gap-6 px-6">
          <img src="/igris/logo-recorte.png" alt="IGRIS" className="h-14 w-auto" draggable={false} />
          <button
            onClick={onLogin}
            className="ml-auto flex h-11 items-center gap-2 rounded-full bg-gradient-to-r from-[#74b43b] via-[#08a1ba] to-[#0085de] px-5 text-sm font-semibold shadow-lg hover:brightness-110"
          >
            <Icon d={ICONS.user} className="h-4 w-4" /> Ingresar
          </button>
        </div>
      </header>

      {/* Portada: imagen oficial (public/igris/portada.*) si existe; si no, la portada ilustrada. */}
      {banner ? (
        <section className="px-6 pt-8 pb-16">
          <div className="mx-auto max-w-7xl">
            <img
              src={banner}
              alt="IGRIS · Plataforma de Monitoreo y Análisis agrobiológico: planta, microbioma, suelo y ambiente"
              draggable={false}
              onError={nextBanner}
              className="w-full rounded-3xl shadow-2xl ring-1 ring-white/15"
            />
            <div className="mt-8 flex flex-col items-start justify-between gap-8 lg:flex-row lg:items-center">
              <p className="max-w-2xl text-lg leading-relaxed text-white/85">
                Sensores de suelo y ambiente, análisis biológico e inteligencia artificial en un solo lugar. Con IGRIS podrás comprender de manera integral cómo
                interactúan el clima, el suelo y la planta en sus dimensiones química, biológica y ambiental.
              </p>
              <div className="flex shrink-0 flex-wrap gap-3">
                <button onClick={onLogin} className="h-12 rounded-full bg-white px-6 text-sm font-semibold text-[#0f241a] shadow-lg hover:bg-[#f3faea]">
                  Ingresar a mi dashboard
                </button>
                <button onClick={onGuest} className="flex h-12 items-center gap-2 rounded-full bg-white/10 px-6 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/20">
                  <Icon d={ICONS.user} className="h-4 w-4" /> Entrar como invitado <span className="font-normal text-white/75">(Datos Simulados)</span>
                </button>
                <button onClick={() => setSoon('Conocer IGRIS')} className="flex h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10">
                  Conocer IGRIS <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-[#a6e07a]">Próximamente</span>
                </button>
              </div>
            </div>
            <IgriSenseSoon />
          </div>
        </section>
      ) : (
      <section className="relative overflow-hidden px-6 pt-16 pb-20">
        <div className="mx-auto grid max-w-6xl items-center gap-10 md:grid-cols-[1.2fr_1fr]">
          <div>
            <p className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs text-white/85 ring-1 ring-white/15">
              <span className="h-2 w-2 rounded-full bg-[#a6e07a]" /> Intelligent Growth Response &amp; Interaction System
            </p>
            <h1 className="mt-5 text-4xl leading-tight font-semibold md:text-6xl">
              Entendemos cómo{' '}
              <span className="bg-gradient-to-r from-[#a6e07a] via-[#5fd6e6] to-[#7cc3ff] bg-clip-text text-transparent">responden tus plantas</span>
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-white/80">
              IGRIS une sensores de suelo y ambiente, análisis biológico y estadística en un solo lugar. Muestra en vivo cómo cada planta vive el agua, la luz y
              el clima, y te explica qué está pasando.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <button onClick={onLogin} className="h-12 rounded-full bg-white px-6 text-sm font-semibold text-[#0f241a] shadow-lg hover:bg-[#f3faea]">
                Ingresar a mi dashboard
              </button>
              <button onClick={onGuest} className="flex h-12 items-center gap-2 rounded-full bg-white/10 px-6 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/20">
                  <Icon d={ICONS.user} className="h-4 w-4" /> Entrar como invitado <span className="font-normal text-white/75">(Datos Simulados)</span>
                </button>
                <button onClick={() => setSoon('Conocer IGRIS')} className="flex h-12 items-center gap-2 rounded-full px-6 text-sm font-semibold text-white ring-1 ring-white/30 hover:bg-white/10">
                Conocer IGRIS <span className="rounded-full bg-white/15 px-2 py-0.5 text-[11px] font-semibold text-[#a6e07a]">Próximamente</span>
              </button>
            </div>
            <dl className="mt-10 grid max-w-lg grid-cols-3 gap-4">
              {[
                ['24', 'plantas monitoreadas'],
                ['6', 'variables en vivo'],
                [`${TIMING.uiRefreshMs / 1000} s`, 'actualización'],
              ].map(([v, l]) => (
                <div key={l}>
                  <dt className="text-3xl font-semibold text-white">{v}</dt>
                  <dd className="text-xs text-white/70">{l}</dd>
                </div>
              ))}
            </dl>
          </div>
          <div className="relative grid place-items-center">
            <div className="absolute h-80 w-80 rounded-full bg-[radial-gradient(circle,rgba(166,224,122,0.35),transparent_70%)]" />
            <img src="/igris/igris.png" alt="Personaje IGRIS" draggable={false} className="anim-float relative max-h-[420px] w-auto drop-shadow-[0_20px_40px_rgba(0,0,0,0.4)]" />
          </div>
        </div>
      </section>
      )}

      {/* Aviso "Próximamente" */}
      {soon && (
        <div role="status" className="fixed top-24 left-1/2 z-30 -translate-x-1/2 rounded-full bg-white px-5 py-2.5 text-sm font-semibold text-[#0f241a] shadow-2xl">
          {soon} · Próximamente
        </div>
      )}
    </div>
  );
}
