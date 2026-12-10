/**
 * Consola de administración de IGRIS (solo cuentas con rol "admin").
 * Seguimiento y control de: dispositivos IGRISense en campo, historial de conexión,
 * la cámara de crecimiento del laboratorio y el Cerebro de IGRIS (servidor). MODO DEMO.
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { TREATMENTS, TREATMENT_IDS } from '../../config/experiment';
import {
  ADMIN_FLEET,
  BRAIN_MODELS,
  BRAIN_SPEC,
  HISTORY_DAYS,
  availability,
  connectionEvents,
  connectionSessions,
  useBrainLive,
  type BrainSample,
  type ConnEvent,
  type FieldDevice,
} from '../../data/fieldDevices';
import { activePlants, plantsOf } from '../../lib/analytics';
import { useSnapshot } from '../../store/igrisStore';
import { Sparkline } from '../charts/Sparkline';
import { relTime, SimBadge } from '../common/primitives';
import { BrainIcon, DeviceDetail, LinkBadge } from '../field/FieldDevices';

type Tab = 'summary' | 'devices' | 'history' | 'chamber' | 'brain';
const TABS: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Resumen' },
  { id: 'devices', label: 'Dispositivos' },
  { id: 'history', label: 'Historial de conexión' },
  { id: 'chamber', label: 'Cámara IGRIS (lab)' },
  { id: 'brain', label: 'Cerebro de IGRIS' },
];

const fmtClock = (t: number) => new Date(t).toLocaleString('es-CL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit', hour12: false });

export function AdminConsole({ user, onClose, onLogout }: { user: string; onClose: () => void; onLogout: () => void }) {
  const [tab, setTab] = useState<Tab>('summary');
  const [deviceId, setDeviceId] = useState<string | null>(null);
  const brain = useBrainLive();
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 30_000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  const events = useMemo(() => connectionEvents(ADMIN_FLEET, now), [now]);
  const openDevice = (id: string) => {
    setDeviceId(id);
    setTab('devices');
  };

  return createPortal(
    <div className="admin-root fixed inset-0 z-50 flex flex-col bg-void">
      <header className="flex h-16 shrink-0 items-center gap-5 border-b border-line bg-white px-6">
        <img src="/igris/logo-recorte.png" alt="IGRIS" className="h-10 w-auto" />
        <div>
          <h1 className="text-lg font-semibold text-ink">Consola de administración</h1>
          <p className="text-xs text-ink-3">Seguimiento y control · dispositivos, cámara del laboratorio y Cerebro de IGRIS</p>
        </div>
        <div className="ml-auto flex items-center gap-3">
          <SimBadge />
          <span className="flex h-10 items-center gap-2 rounded-xl bg-panel-2 px-3 text-sm text-ink-2">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[#74b43b] to-[#0085de] text-xs font-semibold text-white">A</span>
            {user} · Administrador
          </span>
          <button onClick={onClose} className="h-10 rounded-xl border border-line-strong px-4 text-sm text-ink-2 hover:bg-panel-2 hover:text-ink">
            ‹ Volver al dashboard
          </button>
          <button onClick={onLogout} className="h-10 rounded-xl px-3 text-sm text-ink-3 hover:bg-panel-2 hover:text-ink">
            Salir
          </button>
        </div>
      </header>
      <div className="h-[3px] shrink-0 bg-gradient-to-r from-lime via-turquoise to-blue" />

      <nav className="flex shrink-0 gap-1 border-b border-line bg-white px-6">
        {TABS.map((t) => (
          <button
            key={t.id}
            onClick={() => {
              setTab(t.id);
              if (t.id !== 'devices') setDeviceId(null);
            }}
            className={`admin-tab ${tab === t.id ? 'admin-tab-on' : ''}`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      <main className="scroll-y min-h-0 flex-1 p-6">
        {tab === 'summary' && <Summary brain={brain} events={events} now={now} onDevice={openDevice} onTab={setTab} />}
        {tab === 'devices' &&
          (deviceId ? (
            <DeviceView d={ADMIN_FLEET.find((d) => d.id === deviceId)!} events={events} now={now} onBack={() => setDeviceId(null)} />
          ) : (
            <DevicesTable now={now} onDevice={setDeviceId} />
          ))}
        {tab === 'history' && <History events={events} now={now} onDevice={openDevice} />}
        {tab === 'chamber' && <Chamber />}
        {tab === 'brain' && <Brain brain={brain} />}
      </main>
    </div>,
    document.body,
  );
}

// ───────────── Piezas comunes ─────────────

function Card({ title, right, children, className = '' }: { title?: ReactNode; right?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`panel px-5 py-4 ${className}`}>
      {(title || right) && (
        <header className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-sm font-semibold text-ink">{title}</h2>
          {right}
        </header>
      )}
      {children}
    </section>
  );
}

function Kpi({ label, value, sub, color = '#0f241a', onClick }: { label: string; value: ReactNode; sub?: ReactNode; color?: string; onClick?: () => void }) {
  return (
    <button type="button" onClick={onClick} disabled={!onClick} className="panel flex flex-col items-start px-5 py-4 text-left enabled:hover:border-line-strong">
      <span className="text-xs text-ink-3">{label}</span>
      <span className="num mt-1 text-3xl font-semibold" style={{ color }}>
        {value}
      </span>
      {sub && <span className="mt-1 text-xs text-ink-3">{sub}</span>}
    </button>
  );
}

function StatusDot({ on, level }: { on: boolean; level?: 'ok' | 'warn' | 'crit' }) {
  const c = !on ? '#b9c7bd' : level === 'crit' ? '#d03b3b' : level === 'warn' ? '#d3a23e' : '#74b43b';
  return (
    <span className="relative inline-flex h-2.5 w-2.5">
      {on && <span className="absolute inset-0 animate-ping rounded-full opacity-50" style={{ background: c }} />}
      <span className="relative h-2.5 w-2.5 rounded-full" style={{ background: c }} />
    </span>
  );
}

function Meter({ label, value, max, unit, color, spark, digits = 0 }: { label: string; value: number; max: number; unit: string; color: string; spark?: number[]; digits?: number }) {
  const pct = Math.min(100, (value / max) * 100);
  return (
    <div className="panel flex flex-col px-4 pt-3 pb-2">
      <div className="flex items-baseline justify-between">
        <span className="text-xs text-ink-3">{label}</span>
        <span className="num text-xs text-ink-3">{pct.toFixed(0)} %</span>
      </div>
      <span className="num text-2xl font-semibold text-ink">
        {value.toFixed(digits)} <span className="text-sm font-normal text-ink-3">{unit}</span>
      </span>
      <span className="mt-1 h-1.5 rounded-full bg-panel-2">
        <span className="block h-full rounded-full transition-[width] duration-700" style={{ width: `${pct}%`, background: pct > 85 ? '#d03b3b' : color }} />
      </span>
      {spark && (
        <div className="mt-2 h-12">
          <Sparkline values={spark} color={color} label="últimos 2 min" />
        </div>
      )}
    </div>
  );
}

const EV_COLOR: Record<ConnEvent['kind'], string> = { connect: '#74b43b', reconnect: '#38a66b', disconnect: '#d03b3b', battery: '#d3a23e', firmware: '#0085de' };

export function EventList({ events, now, onDevice, limit }: { events: ConnEvent[]; now: number; onDevice?: (id: string) => void; limit?: number }) {
  const list = limit ? events.slice(0, limit) : events;
  return (
    <ul className="flex flex-col">
      {list.map((e, i) => (
        <li key={`${e.deviceId}-${e.t}-${i}`} className="grid grid-cols-[110px_90px_1fr_auto] items-center gap-3 border-b border-line py-2 text-sm last:border-0">
          <span className="num text-xs text-ink-3">{fmtClock(e.t)}</span>
          <button onClick={() => onDevice?.(e.deviceId)} className="text-left font-semibold text-ink hover:underline">
            {e.deviceId}
          </button>
          <span className="flex items-center gap-2 text-ink-2">
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: EV_COLOR[e.kind] }} />
            {e.text}
          </span>
          <span className="text-xs text-ink-3">{relTime(e.t, now)}</span>
        </li>
      ))}
    </ul>
  );
}

// ───────────── Resumen ─────────────

function Summary({ brain, events, now, onDevice, onTab }: { brain: BrainSample[]; events: ConnEvent[]; now: number; onDevice: (id: string) => void; onTab: (t: Tab) => void }) {
  const s = useSnapshot();
  const online = ADMIN_FLEET.filter((d) => d.online);
  const installed = ADMIN_FLEET.filter((d) => d.lastSeenH !== null);
  const avail = installed.map((d) => availability(d, now) ?? 0);
  const availMean = avail.reduce((a, b) => a + b, 0) / (avail.length || 1);
  const sensorsOn = s.sensors.filter((x) => x.status === 'online').length;
  const sensorsAll = s.sensors.filter((x) => x.status !== 'disabled').length;
  const alerts = s.alerts.filter((a) => a.state === 'active').length;
  const b = brain[brain.length - 1];
  const clients = useMemo(() => {
    const m = new Map<string, { n: number; on: number }>();
    for (const d of ADMIN_FLEET) {
      const c = m.get(d.client) ?? { n: 0, on: 0 };
      c.n++;
      if (d.online) c.on++;
      m.set(d.client, c);
    }
    return [...m.entries()];
  }, []);

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-5 gap-4">
        <Kpi label="Dispositivos en línea" value={`${online.length} / ${ADMIN_FLEET.length}`} sub={`${installed.length} instalados · ${ADMIN_FLEET.length - installed.length} por instalar`} color="#2f7d1f" onClick={() => onTab('devices')} />
        <Kpi label={`Disponibilidad media · ${HISTORY_DAYS} días`} value={`${availMean.toFixed(0)} %`} sub="equipos instalados" onClick={() => onTab('history')} />
        <Kpi label="Cámara IGRIS · sensores" value={`${sensorsOn} / ${sensorsAll}`} sub={`${s.readingsReceived.toLocaleString('es-CL')} lecturas recibidas`} color="#0085de" onClick={() => onTab('chamber')} />
        <Kpi label="Cerebro de IGRIS" value={`${b.cpu.toFixed(0)} % CPU`} sub={`GPU ${b.gpu.toFixed(0)} % · inferencia ${b.latency.toFixed(0)} ms`} color="#08a1ba" onClick={() => onTab('brain')} />
        <Kpi label="Alertas activas" value={alerts + online.filter((d) => d.health?.level === 'crit').length} sub={`${alerts} cámara · ${online.filter((d) => d.health?.level === 'crit').length} campo`} color="#d03b3b" />
      </div>

      <div className="grid grid-cols-[1.25fr_1fr] gap-4">
        <Card title="Dispositivos conectados ahora">
          <div className="flex flex-col gap-2">
            {online.map((d) => (
              <button key={d.id} onClick={() => onDevice(d.id)} className="flex items-center gap-4 rounded-xl border border-line px-4 py-3 text-left hover:border-[#74b43b] hover:bg-panel-2">
                <StatusDot on level={d.health?.level} />
                <span className="w-24 font-semibold text-ink">{d.id}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-ink">
                    {d.client}
                    {d.project && <span className="ml-2 rounded bg-[#0085de]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#0067ad]">{d.project}</span>}
                  </span>
                  <span className="block text-xs text-ink-3">
                    {d.site} · {d.region} · {d.crop}
                  </span>
                </span>
                <LinkBadge link={d.link} on />
                <span className="text-xs" style={{ color: d.health?.level === 'crit' ? '#b02e2e' : '#2f7d1f' }}>
                  {d.health?.label}
                </span>
              </button>
            ))}
          </div>
          <p className="mt-3 text-xs text-ink-3">Los demás equipos están desconectados o por instalar: revisa la pestaña Dispositivos.</p>
        </Card>
        <Card title="Actividad reciente" right={<button onClick={() => onTab('history')} className="text-xs text-[#0067ad] hover:underline">Ver historial ›</button>}>
          <EventList events={events} now={now} onDevice={onDevice} limit={7} />
        </Card>
      </div>

      <div className="grid grid-cols-[1fr_1.25fr] gap-4">
        <Card title="Clientes">
          <ul className="flex flex-col">
            {clients.map(([name, c]) => (
              <li key={name} className="flex items-center justify-between border-b border-line py-2 text-sm last:border-0">
                <span className="text-ink">{name}</span>
                <span className="text-xs text-ink-3">
                  {c.n} {c.n === 1 ? 'equipo' : 'equipos'} · <span className={c.on ? 'font-semibold text-[#2f7d1f]' : ''}>{c.on} en línea</span>
                </span>
              </li>
            ))}
          </ul>
        </Card>
        <Card title="Cerebro de IGRIS · carga en vivo" right={<button onClick={() => onTab('brain')} className="text-xs text-[#0067ad] hover:underline">Detalle ›</button>}>
          <div className="grid grid-cols-3 gap-3">
            {(
              [
                ['CPU', brain.map((x) => x.cpu), '#38a66b'],
                ['GPU', brain.map((x) => x.gpu), '#08a1ba'],
                ['Inferencia (ms)', brain.map((x) => x.latency), '#0085de'],
              ] as const
            ).map(([l, v, c]) => (
              <div key={l} className="h-24 rounded-lg bg-panel-2 px-3 pt-2">
                <p className="text-xs text-ink-3">
                  {l} · <span className="num font-semibold text-ink">{v[v.length - 1].toFixed(0)}</span>
                </p>
                <div className="h-16">
                  <Sparkline values={[...v]} color={c} />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

// ───────────── Dispositivos ─────────────

function DevicesTable({ now, onDevice }: { now: number; onDevice: (id: string) => void }) {
  const [filter, setFilter] = useState<'all' | 'online' | 'offline'>('all');
  const rows = ADMIN_FLEET.filter((d) => (filter === 'all' ? true : filter === 'online' ? d.online : !d.online));
  return (
    <Card
      title={`Dispositivos IGRISense (${ADMIN_FLEET.length})`}
      right={
        <div className="flex gap-1 rounded-lg bg-panel-2 p-1 text-xs">
          {(
            [
              ['all', 'Todos'],
              ['online', 'En línea'],
              ['offline', 'Desconectados'],
            ] as const
          ).map(([k, l]) => (
            <button key={k} onClick={() => setFilter(k)} className={`h-8 rounded-md px-3 ${filter === k ? 'bg-white font-semibold text-ink shadow-sm' : 'text-ink-3'}`}>
              {l}
            </button>
          ))}
        </div>
      }
    >
      <table className="admin-table w-full text-sm">
        <thead>
          <tr>
            <th>Estado</th>
            <th>Equipo</th>
            <th>Cliente / proyecto</th>
            <th>Ubicación</th>
            <th>Cultivo</th>
            <th>Enlace</th>
            <th>Batería</th>
            <th>Firmware</th>
            <th>Último dato</th>
            <th>Disponib. 7 d</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((d) => {
            const av = availability(d, now);
            return (
              <tr key={d.id} onClick={() => onDevice(d.id)}>
                <td>
                  <span className="flex items-center gap-2">
                    <StatusDot on={d.online} level={d.health?.level} />
                    <span className={d.online ? 'font-semibold text-[#2f7d1f]' : 'text-ink-3'}>{d.online ? 'En línea' : d.status}</span>
                  </span>
                </td>
                <td className="font-semibold text-ink">{d.id}</td>
                <td>
                  {d.client}
                  {d.project && <span className="ml-2 rounded bg-[#0085de]/10 px-1.5 py-0.5 text-[11px] font-semibold text-[#0067ad]">{d.project}</span>}
                </td>
                <td>
                  {d.site} · {d.region}
                </td>
                <td>{d.crop}</td>
                <td>
                  <LinkBadge link={d.link} on={d.online} />
                </td>
                <td className="num">{d.battery === null ? '—' : `${d.battery} %`}</td>
                <td className="num">{d.firmware}</td>
                <td>{d.lastSeen}</td>
                <td>
                  {av === null ? (
                    <span className="text-ink-3">—</span>
                  ) : (
                    <span className="flex items-center gap-2">
                      <span className="h-1.5 w-16 rounded-full bg-panel-2">
                        <span className="block h-full rounded-full" style={{ width: `${av}%`, background: av > 80 ? '#74b43b' : av > 40 ? '#d3a23e' : '#d03b3b' }} />
                      </span>
                      <span className="num text-xs">{av.toFixed(0)} %</span>
                    </span>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </Card>
  );
}

function DeviceView({ d, events, now, onBack }: { d: FieldDevice; events: ConnEvent[]; now: number; onBack: () => void }) {
  const mine = events.filter((e) => e.deviceId === d.id);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <button onClick={onBack} className="h-10 rounded-xl border border-line-strong bg-white px-4 text-sm text-ink-2 hover:text-ink">
          ‹ Todos los dispositivos
        </button>
        <span className="text-sm text-ink-3">
          {d.id} · {d.client} · instalado {d.installed} · firmware {d.firmware}
        </span>
      </div>
      {d.online ? (
        <div className="flex h-[680px] flex-col">
          <DeviceDetail d={d} showClient />
        </div>
      ) : (
        <Card title={`${d.id} · ${d.site}, ${d.region}`}>
          <p className="text-sm text-ink-2">
            Sin conexión: <b>{d.status.toLowerCase()}</b>. Último dato {d.lastSeen}. Enlace {d.link}, batería {d.battery === null ? 'sin dato' : `${d.battery} %`}.
          </p>
          <p className="mt-1 text-xs text-ink-3">
            {d.lastSeenH === null ? 'El equipo aún no se ha conectado nunca.' : 'Cuando vuelva a conectarse, el Cerebro de IGRIS recibirá los datos guardados en su memoria.'}
          </p>
        </Card>
      )}
      <div className="grid grid-cols-[1.4fr_1fr] gap-4">
        <Card title={`Conexión · últimos ${HISTORY_DAYS} días`}>
          <Timeline devices={[d]} now={now} />
        </Card>
        <Card title="Eventos del equipo">{mine.length ? <EventList events={mine} now={now} limit={10} /> : <p className="text-sm text-ink-3">Sin eventos en el periodo.</p>}</Card>
      </div>
    </div>
  );
}

// ───────────── Historial de conexión ─────────────

export function Timeline({ devices, now, onDevice }: { devices: FieldDevice[]; now: number; onDevice?: (id: string) => void }) {
  const span = HISTORY_DAYS * 24 * 3600_000;
  const start = now - span;
  const days = Array.from({ length: HISTORY_DAYS + 1 }, (_, i) => start + i * 24 * 3600_000);
  return (
    <div>
      <div className="grid grid-cols-[110px_1fr_56px] gap-3 pb-1 text-[11px] text-ink-3">
        <span />
        <span className="relative h-4">
          {days.map((t, i) => (
            <span key={t} className="absolute -translate-x-1/2" style={{ left: `${(i / HISTORY_DAYS) * 100}%` }}>
              {i === HISTORY_DAYS ? 'hoy' : new Date(t).toLocaleDateString('es-CL', { day: '2-digit', month: '2-digit' })}
            </span>
          ))}
        </span>
        <span className="text-right">7 d</span>
      </div>
      {devices.map((d) => {
        const ss = connectionSessions(d, now);
        const av = availability(d, now);
        return (
          <div key={d.id} className="grid grid-cols-[110px_1fr_56px] items-center gap-3 py-1">
            <button onClick={() => onDevice?.(d.id)} className="flex items-center gap-2 text-left text-sm font-semibold text-ink hover:underline">
              <StatusDot on={d.online} level={d.health?.level} />
              {d.id}
            </button>
            <span className="relative h-5 overflow-hidden rounded bg-[#d03b3b]/10">
              {d.lastSeenH === null && <span className="absolute inset-0 grid place-items-center bg-panel-2 text-[10px] text-ink-3">por instalar</span>}
              {ss.map((x) => (
                <span
                  key={x.from}
                  title={`${fmtClock(x.from)} → ${x.to ? fmtClock(x.to) : 'ahora'}`}
                  className="absolute top-0 bottom-0 rounded-sm"
                  style={{ left: `${((x.from - start) / span) * 100}%`, width: `${(((x.to ?? now) - x.from) / span) * 100}%`, background: d.link === '4G' ? '#74b43b' : '#08a1ba' }}
                />
              ))}
            </span>
            <span className="num text-right text-xs text-ink-2">{av === null ? '—' : `${av.toFixed(0)} %`}</span>
          </div>
        );
      })}
      <p className="mt-2 flex items-center gap-4 text-[11px] text-ink-3">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-[#74b43b]" /> conectado (4G)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-[#08a1ba]" /> conectado (LoRa)
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-4 rounded-sm bg-[#d03b3b]/15" /> sin conexión
        </span>
      </p>
    </div>
  );
}

function History({ events, now, onDevice }: { events: ConnEvent[]; now: number; onDevice: (id: string) => void }) {
  const [only, setOnly] = useState<string>('all');
  const list = only === 'all' ? events : events.filter((e) => e.deviceId === only);
  return (
    <div className="flex flex-col gap-4">
      <Card title={`Conexión de cada equipo · últimos ${HISTORY_DAYS} días`}>
        <Timeline devices={ADMIN_FLEET} now={now} onDevice={onDevice} />
      </Card>
      <Card
        title={`Registro de eventos (${list.length})`}
        right={
          <select value={only} onChange={(e) => setOnly(e.target.value)} className="h-9 rounded-lg border border-line-strong bg-white px-2 text-sm text-ink-2">
            <option value="all">Todos los equipos</option>
            {ADMIN_FLEET.map((d) => (
              <option key={d.id} value={d.id}>
                {d.id} · {d.client}
              </option>
            ))}
          </select>
        }
      >
        <EventList events={list} now={now} onDevice={onDevice} />
      </Card>
    </div>
  );
}

// ───────────── Cámara IGRIS (laboratorio) ─────────────

const SENSOR_STATUS: Record<string, [string, string]> = {
  online: ['En línea', '#74b43b'],
  stale: ['Sin datos recientes', '#d3a23e'],
  offline: ['Desconectado', '#d03b3b'],
  disabled: ['Deshabilitado', '#b9c7bd'],
};
const LINK_STATUS: Record<string, [string, string]> = {
  connected: ['Conectado', '#74b43b'],
  degraded: ['Inestable', '#d3a23e'],
  disconnected: ['Desconectado', '#d03b3b'],
};

function Chamber() {
  const s = useSnapshot();
  const byStatus = (['online', 'stale', 'offline', 'disabled'] as const).map((k) => [k, s.sensors.filter((x) => x.status === k).length] as const);
  const alerts = s.alerts.filter((a) => a.state === 'active');
  const plants = activePlants(s);
  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-4 gap-4">
        <Kpi label="Conexión de la cámara" value={s.connection === 'open' ? 'En vivo' : 'Sin conexión'} color={s.connection === 'open' ? '#2f7d1f' : '#d03b3b'} sub={s.lastReadingAt ? `última lectura ${relTime(s.lastReadingAt, s.now)}` : 'sin lecturas'} />
        <Kpi label="Lecturas recibidas" value={s.readingsReceived.toLocaleString('es-CL')} sub="desde que se abrió el dashboard" />
        <Kpi label="Plantas con sensores" value={`${plants.length} / 24`} sub="rizotrones P01–P24" />
        <Kpi label="Alertas activas" value={alerts.length} color="#d03b3b" sub={(() => { const n = alerts.filter((a) => a.severity === 'critical').length; return `${n} ${n === 1 ? 'crítica' : 'críticas'}`; })()} />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <Card title="Sensores por estado">
          <ul className="flex flex-col gap-2">
            {byStatus.map(([k, n]) => (
              <li key={k} className="flex items-center gap-3 text-sm">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: SENSOR_STATUS[k][1] }} />
                <span className="flex-1 text-ink-2">{SENSOR_STATUS[k][0]}</span>
                <span className="num font-semibold text-ink">{n}</span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-ink-3">{s.sensors.length} sensores en total: ambiente de la cámara y humedad de suelo a 3 y 15 cm por rizotrón.</p>
        </Card>
        <Card title="Equipos de la cámara">
          {s.devices.length ? (
            <ul className="flex flex-col">
              {s.devices.map((d) => (
                <li key={d.id} className="flex items-center gap-3 border-b border-line py-2 text-sm last:border-0">
                  <span className="h-2.5 w-2.5 rounded-full" style={{ background: LINK_STATUS[d.status]?.[1] ?? '#b9c7bd' }} />
                  <span className="flex-1 text-ink">{d.label}</span>
                  <span className="text-xs text-ink-3">
                    {LINK_STATUS[d.status]?.[0] ?? d.status} · {relTime(d.lastSeen, s.now)}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-sm text-ink-3">Sin equipos registrados.</p>
          )}
        </Card>
        <Card title="Tratamientos">
          <ul className="flex flex-col">
            {TREATMENT_IDS.map((t) => (
              <li key={t} className="flex items-center gap-3 border-b border-line py-2 text-sm last:border-0">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: TREATMENTS[t].color }} />
                <span className="w-8 font-semibold text-ink">{t}</span>
                <span className="flex-1 text-ink-2">{TREATMENTS[t].label}</span>
                <span className="text-xs text-ink-3">{plantsOf(s, t).length} plantas</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
      <Card title="Alertas activas de la cámara">
        {alerts.length ? (
          <ul className="flex flex-col">
            {alerts.map((a) => (
              <li key={a.id} className="flex items-center gap-3 border-b border-line py-2 text-sm last:border-0">
                <span className="h-2.5 w-2.5 rounded-full" style={{ background: a.severity === 'critical' ? '#d03b3b' : '#d3a23e' }} />
                <span className="font-semibold text-ink">{a.title}</span>
                <span className="flex-1 truncate text-ink-3">{a.detail}</span>
                <span className="text-xs text-ink-3">{relTime(a.t, s.now)}</span>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-ink-3">Sin alertas activas.</p>
        )}
      </Card>
    </div>
  );
}

// ───────────── Cerebro de IGRIS ─────────────

function Brain({ brain }: { brain: BrainSample[] }) {
  const s = useSnapshot();
  const b = brain[brain.length - 1];
  const series = (k: keyof BrainSample) => brain.map((x) => x[k] as number);
  // Calidad de procesamiento: lecturas válidas de la cámara (datos reales del dashboard) + paquetes de campo.
  const quality = useMemo(() => {
    const all = [...s.latest.values()];
    const valid = all.filter((r) => r.quality === 'valid').length;
    return all.length ? (valid / all.length) * 100 : null;
  }, [s.version]); // eslint-disable-line react-hooks/exhaustive-deps
  const p95 = [...brain.map((x) => x.latency)].sort((a, c) => a - c)[Math.floor(brain.length * 0.95) - 1] ?? b.latency;

  return (
    <div className="flex flex-col gap-4">
      <Card
        title={
          <span className="flex items-center gap-2">
            <span className="grid h-7 w-7 place-items-center rounded-full bg-gradient-to-br from-[#08a1ba] to-[#0085de] text-white">
              <BrainIcon small />
            </span>
            Cerebro de IGRIS · servidor del laboratorio
          </span>
        }
        right={
          <span className="flex items-center gap-2 text-xs font-semibold text-[#2f7d1f]">
            <StatusDot on /> Operativo · en línea 12 d 4 h
          </span>
        }
      >
        <p className="text-xs text-ink-3">
          {BRAIN_SPEC.host} · {BRAIN_SPEC.cpu} · {BRAIN_SPEC.ramGB} GB RAM · {BRAIN_SPEC.gpu} · {BRAIN_SPEC.os}
        </p>
      </Card>

      <div className="grid grid-cols-4 gap-4">
        <Meter label="CPU" value={b.cpu} max={100} unit="%" color="#38a66b" spark={series('cpu')} />
        <Meter label="Memoria RAM" value={b.ram} max={BRAIN_SPEC.ramGB} unit={`de ${BRAIN_SPEC.ramGB} GB`} color="#74b43b" spark={series('ram')} digits={1} />
        <Meter label="GPU" value={b.gpu} max={100} unit="%" color="#08a1ba" spark={series('gpu')} />
        <Meter label="Memoria GPU" value={b.vram} max={BRAIN_SPEC.vramGB} unit={`de ${BRAIN_SPEC.vramGB} GB`} color="#0085de" spark={series('vram')} digits={1} />
      </div>

      <div className="grid grid-cols-6 gap-4">
        <Kpi label="Calidad de datos" value={quality === null ? '—' : `${quality.toFixed(1)} %`} sub="lecturas válidas (cámara)" color="#2f7d1f" />
        <Kpi label="Paquetes procesados" value={`${b.packetsMin}/min`} sub="campo + cámara · 0 perdidos" />
        <Kpi label="Inferencia p95" value={`${p95.toFixed(0)} ms`} sub={`ahora ${b.latency.toFixed(0)} ms`} color="#0085de" />
        <Kpi label="Cola de trabajos" value={b.queue} sub={b.queue > 4 ? 'procesando lote' : 'al día'} color={b.queue > 4 ? '#b86e00' : '#0f241a'} />
        <Kpi label="Temperatura CPU / GPU" value={`${b.cpuTemp.toFixed(0)} / ${b.gpuTemp.toFixed(0)} °C`} sub="refrigeración normal" />
        <Kpi label="Disco" value={`${BRAIN_SPEC.diskUsedTB} TB`} sub={`de ${BRAIN_SPEC.diskTB} TB · ${((BRAIN_SPEC.diskUsedTB / BRAIN_SPEC.diskTB) * 100).toFixed(0)} %`} />
      </div>

      <Card title="Modelos cargados">
        <table className="admin-table w-full text-sm">
          <thead>
            <tr>
              <th>Modelo</th>
              <th>Versión</th>
              <th>Tarea</th>
              <th>Calidad (validación)</th>
              <th>Latencia</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {BRAIN_MODELS.map((m) => (
              <tr key={m.name} className="cursor-default">
                <td className="font-semibold text-ink">{m.name}</td>
                <td className="num">{m.version}</td>
                <td>{m.task}</td>
                <td>
                  <span className="flex items-center gap-2">
                    <span className="h-1.5 w-24 rounded-full bg-panel-2">
                      <span className="block h-full rounded-full" style={{ width: `${m.quality}%`, background: m.quality > 90 ? '#74b43b' : '#d3a23e' }} />
                    </span>
                    <span className="num text-xs">{m.quality.toFixed(1)} %</span>
                  </span>
                </td>
                <td className="num">
                  {m.latency} {m.unit}
                </td>
                <td>
                  <span className="flex items-center gap-2 text-xs font-semibold text-[#2f7d1f]">
                    <StatusDot on /> Activo
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="mt-3 text-xs text-ink-3">
          La calidad es la precisión de cada modelo en datos de validación. Los modelos de campo se ajustan con lo medido en la cámara (T1–T4).
        </p>
      </Card>
    </div>
  );
}
