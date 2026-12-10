/**
 * Red IGRISense: botón con el logo y panel con los dispositivos de campo.
 * Muestra que los equipos se conectan desde el campo (4G o LoRa) y que sus datos se analizan
 * en el Cerebro de IGRIS junto con lo medido en la cámara del laboratorio. MODO DEMO.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TREATMENTS, TREATMENT_IDS } from '../../config/experiment';
import { useFieldLive, useFleet, type FieldDevice, type FieldLink, type FieldReading } from '../../data/fieldDevices';
import { treatmentSeries } from '../../lib/analytics';
import { useSnapshot } from '../../store/igrisStore';
import type { TreatmentId } from '../../types/domain';
import { Sparkline } from '../charts/Sparkline';
import { SimBadge } from '../common/primitives';
import { useUi } from '../../state/ui';

export function FieldDevicesButton({ compact = false }: { compact?: boolean }) {
  const [open, setOpen] = useState(false);
  const fleet = useFleet();
  const online = fleet.filter((d) => d.online).length;
  const ui = useUi();
  // Agricultor (una sola cuenta, un solo equipo): el botón abre su pestaña "Dispositivo".
  const own = fleet.length === 1 ? fleet[0] : null;
  if (own)
    return (
      <button
        type="button"
        onClick={() => {
          ui.setPanelOpen(true);
          ui.setExplorerOpen(false);
          ui.setTab('device');
        }}
        aria-label="Ver mi dispositivo IGRISense"
        className={`field-btn pointer-events-auto ${compact ? 'field-btn-compact' : ''}`}
      >
        <img src="/igris/igrisense-logo.png" alt="IGRISense" draggable={false} className="field-btn-logo" />
        <span className="flex flex-col items-start leading-tight">
          <span className="text-[11px] text-white/80">Mi dispositivo · {own.id}</span>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
            <span className={`h-2 w-2 rounded-full ${own.online ? 'bg-[#a6e07a] anim-blink' : 'bg-white/40'}`} />
            {own.online ? `En línea por ${own.link}` : own.status}
          </span>
        </span>
      </button>
    );
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ver dispositivos IGRISense en campo"
        className={`field-btn pointer-events-auto ${compact ? 'field-btn-compact' : ''}`}
      >
        <img src="/igris/igrisense-logo.png" alt="IGRISense" draggable={false} className="field-btn-logo" />
        <span className="flex flex-col items-start leading-tight">
          <span className="text-[11px] text-white/80">Dispositivos en campo</span>
          <span className="flex items-center gap-1.5 text-sm font-semibold text-white">
            <span className="h-2 w-2 rounded-full bg-[#a6e07a] anim-blink" />
            {online} de {fleet.length} en línea
          </span>
        </span>
      </button>
      {open && createPortal(<FieldPanel devices={fleet} onClose={() => setOpen(false)} />, document.body)}
    </>
  );
}

function FieldPanel({ devices, onClose }: { devices: FieldDevice[]; onClose: () => void }) {
  const online = devices.filter((d) => d.online).length;
  const [selected, setSelected] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const pick = (d: FieldDevice) => {
    if (d.online) {
      setSelected(d.id);
      setNotice(null);
    } else setNotice(`${d.id} no está en línea (${d.status.toLowerCase()}). Último dato: ${d.lastSeen}.`);
  };
  const device = devices.find((d) => d.id === selected) ?? null;

  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-[#06140f]/70 p-6 backdrop-blur-sm" onClick={onClose}>
      <section
        role="dialog"
        aria-label="Red de dispositivos IGRISense"
        onClick={(e) => e.stopPropagation()}
        className="field-sheet flex h-[min(820px,92vh)] w-[min(1240px,96vw)] flex-col overflow-hidden rounded-2xl bg-void shadow-2xl"
      >
        <header className="flex shrink-0 items-center gap-5 border-b border-line bg-white px-6 py-3">
          <img src="/igris/igrisense-logo.png" alt="IGRISense" className="h-12 w-auto" />
          <div className="min-w-0">
            <h2 className="text-lg font-semibold text-ink">Red de dispositivos en campo</h2>
            <p className="text-xs text-ink-3">
              {online} de {devices.length} en línea · los datos llegan por 4G o LoRa al Cerebro de IGRIS
            </p>
          </div>
          <div className="ml-auto flex items-center gap-4">
            <SimBadge />
            {device && (
              <button onClick={() => setSelected(null)} className="h-10 rounded-lg px-3 text-sm text-ink-2 hover:bg-panel-2">
                ‹ Todos
              </button>
            )}
            <button onClick={onClose} aria-label="Cerrar" className="grid h-10 w-10 place-items-center rounded-lg text-xl text-ink-2 hover:bg-panel-2">
              ×
            </button>
          </div>
        </header>
        <div className="h-[3px] shrink-0 bg-gradient-to-r from-lime via-turquoise to-blue" />

        {notice && (
          <div className="mx-6 mt-3 flex items-center justify-between rounded-lg border border-line-strong bg-white px-4 py-2 text-sm text-ink-2">
            {notice}
            <button onClick={() => setNotice(null)} className="text-ink-3 hover:text-ink">
              ×
            </button>
          </div>
        )}

        {device ? (
          <div className="grid min-h-0 flex-1 grid-cols-[300px_1fr] gap-4 p-4">
            <div className="scroll-y flex min-h-0 flex-col gap-2 pr-1">
              {devices.map((d) => (
                <DeviceCard key={d.id} d={d} active={d.id === selected} onClick={() => pick(d)} dense />
              ))}
            </div>
            <DeviceDetail d={device} />
          </div>
        ) : (
          <div className="scroll-y min-h-0 flex-1 p-6">
            <p className="mb-4 text-sm text-ink-2">Toca el dispositivo conectado para ver los datos que está enviando en este momento.</p>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
              {devices.map((d) => (
                <DeviceCard key={d.id} d={d} active={false} onClick={() => pick(d)} />
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}

export function LinkBadge({ link, on }: { link: FieldLink; on: boolean }) {
  return (
    <span
      className={`inline-flex h-6 items-center gap-1 rounded-md px-2 text-[11px] font-semibold ${
        on ? 'bg-[#0085de]/10 text-[#0067ad]' : 'bg-panel-2 text-ink-3'
      }`}
    >
      {link === '4G' ? (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="currentColor">
          <rect x="3" y="15" width="3" height="5" rx="1" />
          <rect x="8.5" y="11" width="3" height="9" rx="1" />
          <rect x="14" y="7" width="3" height="13" rx="1" />
          <rect x="19.5" y="3" width="3" height="17" rx="1" opacity={0.35} />
        </svg>
      ) : (
        <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round">
          <circle cx="12" cy="12" r="1.8" fill="currentColor" />
          <path d="M8 8a5.5 5.5 0 0 0 0 8M16 8a5.5 5.5 0 0 1 0 8M5 5a10 10 0 0 0 0 14M19 5a10 10 0 0 1 0 14" />
        </svg>
      )}
      {link}
    </span>
  );
}

function DeviceCard({ d, active, onClick, dense = false }: { d: FieldDevice; active: boolean; onClick: () => void; dense?: boolean }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`field-card text-left ${d.online ? 'field-card-on' : 'field-card-off'} ${active ? 'field-card-active' : ''} ${dense ? 'p-3' : 'p-4'}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${d.online ? 'bg-gradient-to-br from-[#74b43b] to-[#08a1ba] text-white' : 'bg-panel-2 text-ink-3'}`}>
            <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8}>
              <rect x="3" y="6" width="18" height="12" rx="2.5" />
              <path d="M7 10h6M7 14h3" strokeLinecap="round" />
              <circle cx="17" cy="12" r="1.5" fill="currentColor" />
            </svg>
          </span>
          <div>
            <p className="text-sm font-semibold text-ink">{d.id}</p>
            <p className="text-xs text-ink-3">
              {d.site} · {d.region}
            </p>
          </div>
        </div>
        <LinkBadge link={d.link} on={d.online} />
      </div>
      {!dense && <p className="mt-3 text-xs text-ink-2">{d.crop}</p>}
      <div className={`flex items-center justify-between ${dense ? 'mt-2' : 'mt-3'}`}>
        {d.online ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#2f7d1f]">
            <span className="relative flex h-2.5 w-2.5">
              <span className="absolute inset-0 animate-ping rounded-full bg-[#74b43b] opacity-60" />
              <span className="relative h-2.5 w-2.5 rounded-full bg-[#74b43b]" />
            </span>
            Conectado por {d.link}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs text-ink-3">
            <span className="h-2 w-2 rounded-full bg-[#b9c7bd]" />
            {d.status}
          </span>
        )}
        <span className="text-[11px] text-ink-3">{d.online ? 'en vivo' : `último dato ${d.lastSeen}`}</span>
      </div>
    </button>
  );
}

const METRICS: { key: keyof Omit<FieldReading, 't'>; label: string; unit: string; digits: number; color: string; warn?: (v: number) => boolean }[] = [
  { key: 'soil', label: 'Humedad de suelo', unit: '%', digits: 1, color: '#9a7b3f', warn: (v) => v < 18 },
  { key: 'trunk', label: 'Diámetro de tronco', unit: 'mm', digits: 3, color: '#38a66b' },
  { key: 'sap', label: 'Flujo de savia', unit: 'g/h', digits: 1, color: '#08a1ba' },
  { key: 'airT', label: 'T° aire', unit: '°C', digits: 1, color: '#d3a23e' },
  { key: 'rh', label: 'Humedad relativa', unit: '%', digits: 0, color: '#0085de' },
  { key: 'leafT', label: 'T° hoja', unit: '°C', digits: 1, color: '#74b43b' },
];

export function DeviceDetail({ d, showClient = false, readings = true }: { d: FieldDevice; showClient?: boolean; readings?: boolean }) {
  const live = useFieldLive(d.id, d.base);
  const health = d.health ?? { level: 'ok' as const, label: 'Normal' };
  const hc = health.level === 'crit' ? '#d03b3b' : health.level === 'warn' ? '#d3a23e' : '#38a66b';
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  const last = live.readings[live.readings.length - 1];
  const lastPkt = live.packets[live.packets.length - 1];
  const ago = Math.max(0, Math.round((now - lastPkt.t) / 1000));
  const bars = live.rssi > -70 ? 4 : live.rssi > -80 ? 3 : live.rssi > -90 ? 2 : 1;

  return (
    <div className="scroll-y flex min-h-0 flex-1 flex-col gap-3 pr-1">
      {/* Encabezado del dispositivo */}
      <div className="panel flex items-center gap-4 px-5 py-3">
        <div className="min-w-0">
          <p className="text-lg font-semibold text-ink">
            {d.id} · {d.site}
          </p>
          <p className="text-xs text-ink-3">
            {d.region} · {d.crop} · {d.stage}
            {showClient && ` · ${d.client}`}
            {d.project && ` · Proyecto ${d.project}`}
          </p>
        </div>
        <span className="ml-auto inline-flex h-8 shrink-0 items-center gap-2 rounded-full px-3 text-xs font-semibold" style={{ background: `${hc}1a`, color: hc }}>
          <span className={`h-2 w-2 rounded-full ${health.level === 'crit' ? 'anim-blink' : ''}`} style={{ background: hc }} />
          {health.label}
        </span>
      </div>

      {/* Camino de los datos: campo → red → Cerebro de IGRIS */}
      <div className="panel px-5 py-4">
        <div className="flex items-center gap-2">
          <FlowNode title={d.id} sub="En campo" icon={<img src="/igris/igrisense-logo.png" alt="" className="h-7 w-auto" />} />
          <FlowLine label={`${d.link} · ${live.rssi} dBm`} bars={bars} />
          <FlowNode title="Nube IGRIS" sub="Recepción segura" icon={<CloudIcon />} />
          <FlowLine label={`${lastPkt.latencyMs} ms`} />
          <FlowNode title="Cerebro de IGRIS" sub="Laboratorio" icon={<BrainIcon />} highlight />
        </div>
        <p className="mt-3 text-xs text-ink-3">
          Último paquete hace <span className="num font-semibold text-ink-2">{ago} s</span> · un paquete cada 3 s · {lastPkt.bytes} B · batería{' '}
          {d.battery}% (solar)
        </p>
      </div>

      {/* Lo que está recibiendo (en la pestaña del agricultor las lecturas van en Inicio) */}
      {readings && (
      <div className="grid grid-cols-3 gap-3">
        {METRICS.map((m) => {
          const v = last[m.key];
          const alert = m.warn?.(v);
          return (
            <div key={m.key} className="panel flex h-[128px] flex-col px-4 pt-3 pb-2">
              <p className="text-xs text-ink-3">{m.label}</p>
              <p className={`num text-2xl font-semibold ${alert ? 'text-[#b02e2e]' : 'text-ink'}`}>
                {v.toFixed(m.digits)} <span className="text-sm font-normal text-ink-3">{m.unit}</span>
              </p>
              <div className="min-h-0 flex-1">
                <Sparkline values={live.readings.map((r) => r[m.key])} color={alert ? '#d03b3b' : m.color} label="últimos 2 min" />
              </div>
            </div>
          );
        })}
      </div>
      )}

      <div className="grid grid-cols-[1fr_1.4fr] gap-3">
        <PacketLog packets={live.packets} link={d.link} />
        <BrainAnalysis soil={last.soil} deviceId={d.id} />
      </div>
    </div>
  );
}

/** Lecturas en vivo del equipo, compactas: van en Inicio para el agricultor. */
export function FieldReadingsStrip({ d, onOpen }: { d: FieldDevice; onOpen?: () => void }) {
  const live = useFieldLive(d.id, d.base);
  const last = live.readings[live.readings.length - 1];
  return (
    <section className="panel shrink-0 px-4 pt-3 pb-3">
      <header className="mb-2 flex items-center gap-3">
        <img src="/igris/igrisense-logo.png" alt="IGRISense" className="h-7 w-auto" />
        <h2 className="text-sm font-semibold text-ink">
          Mi parcela · {d.id}
        </h2>
        <span className="text-xs text-ink-3">
          {d.site} · {d.region} · {d.crop}
        </span>
        <span className="ml-auto flex items-center gap-1.5 text-xs font-semibold text-[#2f7d1f]">
          <span className="h-2 w-2 rounded-full bg-[#74b43b] anim-blink" />
          En vivo por {d.link}
        </span>
        {onOpen && (
          <button onClick={onOpen} className="h-8 rounded-lg px-2 text-xs font-semibold text-[#0067ad] hover:bg-panel-2">
            Ver dispositivo ›
          </button>
        )}
      </header>
      <div className="grid grid-cols-6 gap-2">
        {METRICS.map((m) => {
          const v = last[m.key];
          const alert = m.warn?.(v);
          return (
            <div key={m.key} className="flex flex-col rounded-lg bg-panel-2 px-3 pt-2 pb-1">
              <span className="truncate text-[11px] text-ink-3">{m.label}</span>
              <span className={`num text-lg leading-tight font-semibold ${alert ? 'text-[#b02e2e]' : 'text-ink'}`}>
                {v.toFixed(m.digits)} <span className="text-xs font-normal text-ink-3">{m.unit}</span>
              </span>
              <div className="h-7">
                <Sparkline values={live.readings.map((r) => r[m.key])} color={alert ? '#d03b3b' : m.color} />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function FlowNode({ title, sub, icon, highlight = false }: { title: string; sub: string; icon: ReactNode; highlight?: boolean }) {
  return (
    <div className={`flex shrink-0 items-center gap-2 rounded-xl px-2.5 py-2 ${highlight ? 'bg-gradient-to-br from-[#08a1ba] to-[#0085de] text-white' : 'bg-panel-2 text-ink'}`}>
      <span className={`grid h-9 min-w-9 place-items-center rounded-full px-1 ${highlight ? 'bg-white/20' : 'bg-white'}`}>{icon}</span>
      <span className="leading-tight">
        <span className="block text-[13px] font-semibold whitespace-nowrap">{title}</span>
        <span className={`block text-[11px] whitespace-nowrap ${highlight ? 'text-white/85' : 'text-ink-3'}`}>{sub}</span>
      </span>
    </div>
  );
}

function FlowLine({ label, bars }: { label: string; bars?: number }) {
  return (
    <div className="relative flex min-w-[36px] flex-1 flex-col items-center gap-1">
      <span className="flex items-center gap-1 text-[11px] font-semibold whitespace-nowrap text-ink-2">
        {bars !== undefined && (
          <span className="flex items-end gap-[2px]">
            {[0, 1, 2, 3].map((i) => (
              <span key={i} className="w-[3px] rounded-sm" style={{ height: 4 + i * 3, background: i < bars ? '#38a66b' : '#c3dcae' }} />
            ))}
          </span>
        )}
        {label}
      </span>
      <span className="field-flow relative h-[3px] w-full rounded-full bg-line-strong">
        <span className="field-flow-dot" />
        <span className="field-flow-dot" style={{ animationDelay: '0.6s' }} />
        <span className="field-flow-dot" style={{ animationDelay: '1.2s' }} />
      </span>
    </div>
  );
}

function PacketLog({ packets, link }: { packets: { t: number; bytes: number; rssi: number; latencyMs: number }[]; link: FieldLink }) {
  return (
    <div className="panel px-4 py-3">
      <p className="panel-title mb-2">Paquetes recibidos</p>
      <ul className="flex flex-col gap-1">
        {[...packets].reverse().map((p, i) => (
          <li key={p.t} className={`num flex items-center justify-between rounded-md px-2 py-1 text-xs ${i === 0 ? 'field-pkt-new bg-[#74b43b]/12 text-ink' : 'text-ink-3'}`}>
            <span>{new Date(p.t).toLocaleTimeString('es-CL', { hour12: false })}</span>
            <span>{link}</span>
            <span>{p.bytes} B</span>
            <span>6 lecturas</span>
            <span className="font-semibold text-[#2f7d1f]">OK</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Lo que el Cerebro de IGRIS concluye al cruzar el campo con la cámara del laboratorio. */
function BrainAnalysis({ soil, deviceId }: { soil: number; deviceId: string }) {
  const s = useSnapshot();
  const chamber = useMemo(() => {
    const rows = treatmentSeries(s, 'upper', '24h');
    const out = {} as Record<TreatmentId, number | null>;
    for (const t of TREATMENT_IDS) {
      let v: number | null = null;
      for (let i = rows.length - 1; i >= 0 && v === null; i--) {
        const x = rows[i][t];
        if (typeof x === 'number') v = x;
      }
      out[t] = v;
    }
    return out;
  }, [s.version]); // eslint-disable-line react-hooks/exhaustive-deps

  const known = TREATMENT_IDS.filter((t) => chamber[t] !== null);
  const closest = known.length ? known.reduce((a, b) => (Math.abs(chamber[a]! - soil) <= Math.abs(chamber[b]! - soil) ? a : b)) : null;
  const max = Math.max(soil, ...known.map((t) => chamber[t]!)) * 1.1 || 1;
  const rows: { id: string; label: string; v: number | null; color: string }[] = [
    { id: 'campo', label: `Campo · ${deviceId}`, v: soil, color: soil < 18 ? '#d03b3b' : '#38a66b' },
    ...TREATMENT_IDS.map((t) => ({ id: t, label: `${t} · ${TREATMENTS[t].waterRegime === 'normal' ? 'Riego normal' : 'Déficit'}${TREATMENTS[t].inoculated ? ' + inóculo' : ''}`, v: chamber[t], color: TREATMENTS[t].color })),
  ];

  return (
    <div className="panel px-4 py-3">
      <div className="mb-2 flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[#08a1ba] to-[#0085de] text-white">
          <BrainIcon small />
        </span>
        <p className="text-sm font-semibold text-ink">Análisis del Cerebro de IGRIS</p>
      </div>
      <p className="mb-2 text-[11px] text-ink-3">Humedad de suelo del campo frente a la cámara de crecimiento (3 cm, ahora)</p>
      <div className="flex flex-col gap-1.5">
        {rows.map((r) => (
          <div key={r.id} className="grid grid-cols-[170px_1fr_52px] items-center gap-2 text-xs">
            <span className={`truncate ${r.id === closest ? 'font-semibold text-ink' : 'text-ink-2'}`}>{r.label}</span>
            <span className="h-2.5 rounded-full bg-panel-2">
              <span className="block h-full rounded-full" style={{ width: `${r.v === null ? 0 : (r.v / max) * 100}%`, background: r.color }} />
            </span>
            <span className="num text-right text-ink-2">{r.v === null ? '—' : `${r.v.toFixed(1)} %`}</span>
          </div>
        ))}
      </div>
      {closest && (
        <p className="mt-3 rounded-lg bg-[#08a1ba]/8 px-3 py-2 text-xs leading-relaxed text-ink-2">
          El suelo y el tronco en campo siguen el patrón de <b className="text-ink">{closest}</b> en la cámara (
          {TREATMENTS[closest].label.toLowerCase()}).{' '}
          {TREATMENTS[closest].waterRegime === 'normal' ? (
            <>
              El estado hídrico es adecuado: el Cerebro recomienda <b className="text-ink">mantener el riego programado</b> y volver a revisar en 2 días.
            </>
          ) : (
            <>
              Con lo aprendido en el laboratorio, el Cerebro recomienda <b className="text-ink">regar hoy</b> y seguir el diámetro del tronco durante la noche.
            </>
          )}
        </p>
      )}
    </div>
  );
}

export function CloudIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 text-[#08a1ba]" fill="none" stroke="currentColor" strokeWidth={2} strokeLinejoin="round">
      <path d="M7 18h10a4 4 0 0 0 .5-7.97A6 6 0 0 0 6 11a3.5 3.5 0 0 0 1 7z" />
    </svg>
  );
}

export function BrainIcon({ small = false }: { small?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" className={small ? 'h-4 w-4' : 'h-5 w-5'} fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round">
      <path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z" />
      <path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z" />
      <path d="M12 5v13M9 9.5a2.5 2.5 0 0 1-2-1M15 9.5a2.5 2.5 0 0 0 2-1M8 14h1.5M16 14h-1.5" />
    </svg>
  );
}
