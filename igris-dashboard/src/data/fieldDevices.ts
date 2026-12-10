/**
 * Red IGRISense (MODO DEMO): dispositivos de campo que envían datos al Cerebro de IGRIS.
 * - Invitados ven la flota de demostración (12 equipos, 1 en línea), como siempre.
 * - Administradores ven además el equipo del proyecto FONDEF IDEA (Johnson y Medina Ltda).
 * - El agricultor solo ve su equipo.
 * La telemetría se simula aquí con los mismos valores que muestra el firmware de la pantalla.
 */
import { createContext, useContext, useEffect, useState } from 'react';

export type FieldLink = '4G' | 'LoRa';

export interface FieldReading {
  t: number;
  soil: number; // humedad de suelo %
  airT: number; // °C
  rh: number; // %
  leafT: number; // °C
  trunk: number; // diámetro de tronco, mm
  sap: number; // flujo de savia, g/h
}

export interface FieldDevice {
  id: string;
  site: string;
  region: string;
  crop: string;
  /** Etapa fenológica actual. */
  stage: string;
  client: string;
  project?: string;
  link: FieldLink;
  online: boolean;
  /** Estado cuando no está en línea. */
  status: string;
  lastSeen: string;
  /** Horas desde el último dato (null: nunca se conectó). 0 si está en línea. */
  lastSeenH: number | null;
  battery: number | null;
  firmware: string;
  installed: string;
  /** Estado agronómico (solo equipos en línea). */
  health?: { level: 'ok' | 'warn' | 'crit'; label: string };
  /** Valores de partida de la simulación. */
  base?: Omit<FieldReading, 't'>;
}

const VINE_DEFICIT = { soil: 15.4, airT: 24.2, rh: 56, leafT: 23.4, trunk: 47.9, sap: 6 };
const VINE_OK = { soil: 27.8, airT: 22.6, rh: 61, leafT: 21.9, trunk: 52.3, sap: 9 };

/** Equipo del proyecto FONDEF IDEA: el que se está construyendo (pantalla Waveshare ESP32-S3). */
export const FONDEF_DEVICE: FieldDevice = {
  id: 'IGS-FI01',
  site: 'Parcela de vid',
  region: 'Santiago (RM)',
  crop: 'Vid · Cabernet Sauvignon',
  stage: 'Envero',
  client: 'Johnson y Medina Ltda',
  project: 'FONDEF IDEA',
  link: '4G',
  online: true,
  status: 'Conectado',
  lastSeen: 'ahora',
  lastSeenH: 0,
  battery: 91,
  firmware: 'v0.1.0',
  installed: '2026-11-18',
  health: { level: 'ok', label: 'Normal · sin estrés hídrico' },
  base: VINE_OK,
};

const C = 'Cliente demo';
export const FIELD_DEVICES: FieldDevice[] = [
  {
    id: 'IGS-04',
    site: 'Cuartel Norte',
    region: 'Casablanca',
    crop: 'Vid · Sauvignon Blanc',
    stage: 'Envero',
    client: 'Viñedos del Valle (demo)',
    link: '4G',
    online: true,
    status: 'Conectado',
    lastSeen: 'ahora',
    lastSeenH: 0,
    battery: 84,
    firmware: 'v0.1.0',
    installed: '2026-10-02',
    health: { level: 'crit', label: 'Crítico · déficit hídrico progresivo' },
    base: VINE_DEFICIT,
  },
  { id: 'IGS-01', site: 'Cuartel 3', region: 'Colchagua', crop: 'Vid · Carménère', stage: 'Envero', client: C, link: 'LoRa', online: false, status: 'Sin señal', lastSeen: 'hace 2 d', lastSeenH: 48, battery: 61, firmware: 'v0.0.9', installed: '2026-08-21' },
  { id: 'IGS-02', site: 'Parcela Alta', region: 'Maipo', crop: 'Vid · Cabernet Sauvignon', stage: 'Envero', client: C, link: '4G', online: false, status: 'Apagado', lastSeen: 'hace 5 d', lastSeenH: 120, battery: null, firmware: 'v0.0.9', installed: '2026-08-30' },
  { id: 'IGS-03', site: 'Huerto Sur', region: 'Talca', crop: 'Cerezo · Lapins', stage: 'Poscosecha', client: C, link: 'LoRa', online: false, status: 'Batería agotada', lastSeen: 'hace 9 h', lastSeenH: 9, battery: 2, firmware: 'v0.1.0', installed: '2026-09-12' },
  { id: 'IGS-05', site: 'Bloque B', region: 'Curicó', crop: 'Manzano · Gala', stage: 'Crecimiento de fruto', client: C, link: 'LoRa', online: false, status: 'Gateway sin respuesta', lastSeen: 'hace 1 d', lastSeenH: 26, battery: 77, firmware: 'v0.1.0', installed: '2026-09-19' },
  { id: 'IGS-06', site: 'Ladera Poniente', region: 'Colchagua', crop: 'Vid · Syrah', stage: 'Envero', client: C, link: '4G', online: false, status: 'Sin cobertura', lastSeen: 'hace 14 h', lastSeenH: 14, battery: 69, firmware: 'v0.1.0', installed: '2026-09-25' },
  { id: 'IGS-07', site: 'Huerto Antiguo', region: 'Pirque', crop: 'Nogal · Chandler', stage: 'Llenado', client: C, link: 'LoRa', online: false, status: 'En mantención', lastSeen: 'hace 3 d', lastSeenH: 72, battery: 90, firmware: 'v0.0.9', installed: '2026-07-14' },
  { id: 'IGS-08', site: 'Campo experimental', region: 'Talca', crop: 'Vid · Cabernet Sauvignon', stage: '—', client: C, link: '4G', online: false, status: 'Por instalar', lastSeen: 'nunca', lastSeenH: null, battery: null, firmware: '—', installed: '—' },
  { id: 'IGS-09', site: 'Sector 2', region: 'Rancagua', crop: 'Arándano · Duke', stage: 'Poscosecha', client: C, link: 'LoRa', online: false, status: 'Sin señal', lastSeen: 'hace 6 h', lastSeenH: 6, battery: 54, firmware: 'v0.1.0', installed: '2026-10-08' },
  { id: 'IGS-10', site: 'Terraza 1', region: 'Limarí', crop: 'Vid · Chardonnay', stage: 'Envero', client: C, link: '4G', online: false, status: 'Apagado', lastSeen: 'hace 12 d', lastSeenH: 288, battery: null, firmware: 'v0.0.8', installed: '2026-06-03' },
  { id: 'IGS-11', site: 'Potrero Bajo', region: 'Maule', crop: 'Kiwi · Hayward', stage: 'Crecimiento de fruto', client: C, link: 'LoRa', online: false, status: 'Sin señal', lastSeen: 'hace 20 h', lastSeenH: 20, battery: 38, firmware: 'v0.1.0', installed: '2026-10-15' },
  { id: 'IGS-12', site: 'Cuartel Sur', region: 'Casablanca', crop: 'Vid · Pinot Noir', stage: '—', client: C, link: '4G', online: false, status: 'Por instalar', lastSeen: 'nunca', lastSeenH: null, battery: null, firmware: '—', installed: '—' },
];

/** Flota completa (vista de administradores). */
export const ADMIN_FLEET: FieldDevice[] = [FONDEF_DEVICE, ...FIELD_DEVICES];
export const ALL_DEVICES = ADMIN_FLEET;

/** Qué flota muestra el botón "Dispositivos en campo" según quién entró. */
export const FleetContext = createContext<FieldDevice[]>(FIELD_DEVICES);
export const useFleet = () => useContext(FleetContext);

export interface FieldPacket {
  t: number;
  bytes: number;
  rssi: number;
  latencyMs: number;
}

export interface FieldLive {
  readings: FieldReading[];
  packets: FieldPacket[];
  rssi: number;
}

const PERIOD_MS = 3000;
const KEEP = 40;

function next(prev: FieldReading, t: number, base: Omit<FieldReading, 't'>): FieldReading {
  const n = (a: number) => (Math.random() - 0.5) * a;
  const day = Math.sin((t / 60000) * Math.PI); // ciclo corto para que se note en la demo
  const drying = base.soil < 20 ? 0.02 : 0.004;
  return {
    t,
    soil: Math.max(9, Math.min(base.soil + 1, prev.soil - drying + n(0.08))),
    airT: base.airT + 0.8 * day + n(0.2),
    rh: Math.min(90, Math.max(30, base.rh - 3 * day + n(0.8))),
    leafT: base.leafT + 1.1 * day + n(0.2),
    trunk: base.trunk - (base.soil < 20 ? 0.06 : 0.02) * day + n(0.004),
    sap: Math.max(0, base.sap + 5 * day + n(1)),
  };
}

function seed(now: number, base: Omit<FieldReading, 't'>): FieldReading[] {
  const out: FieldReading[] = [];
  let r: FieldReading = { t: now - KEEP * PERIOD_MS, ...base };
  for (let i = KEEP - 1; i >= 0; i--) {
    r = next(r, now - i * PERIOD_MS, base);
    out.push(r);
  }
  return out;
}

/** Telemetría en vivo, compartida por dispositivo: Inicio y la pestaña Dispositivo ven los mismos valores.
 *  Llega un paquete nuevo cada 3 s mientras alguna vista lo esté mostrando. */
const liveStores = new Map<string, { state: FieldLive; listeners: Set<() => void>; timer: ReturnType<typeof setInterval> | null }>();

function liveStore(id: string, base: Omit<FieldReading, 't'>) {
  let st = liveStores.get(id);
  if (!st) {
    const now = Date.now();
    st = {
      state: {
        readings: seed(now, base),
        packets: [5, 4, 3, 2, 1, 0].map((i) => ({ t: now - i * PERIOD_MS, bytes: 212, rssi: -78, latencyMs: 180 + Math.round(Math.random() * 60) })),
        rssi: -78,
      },
      listeners: new Set(),
      timer: null,
    };
    liveStores.set(id, st);
  }
  return st;
}

function tickLive(id: string, base: Omit<FieldReading, 't'>) {
  const st = liveStore(id, base);
  const now = Date.now();
  const prev = st.state;
  const rssi = Math.round(Math.max(-95, Math.min(-65, prev.rssi + (Math.random() - 0.5) * 4)));
  const pkt: FieldPacket = { t: now, bytes: 204 + Math.round(Math.random() * 16), rssi, latencyMs: 150 + Math.round(Math.random() * 120) };
  st.state = {
    readings: [...prev.readings.slice(-(KEEP - 1)), next(prev.readings[prev.readings.length - 1], now, base)],
    packets: [...prev.packets.slice(-5), pkt],
    rssi,
  };
  st.listeners.forEach((l) => l());
}

export function useFieldLive(deviceId: string, base: Omit<FieldReading, 't'> = VINE_DEFICIT): FieldLive {
  const st = liveStore(deviceId, base);
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    st.listeners.add(l);
    if (!st.timer) st.timer = setInterval(() => tickLive(deviceId, base), PERIOD_MS);
    return () => {
      st.listeners.delete(l);
      if (!st.listeners.size && st.timer) {
        clearInterval(st.timer);
        st.timer = null;
      }
    };
  }, [st, deviceId, base]);
  return st.state;
}

// ───────────── Historial de conexión (para administradores) ─────────────

export interface ConnSession {
  from: number;
  to: number | null; // null: sigue conectado
}
export type ConnEventKind = 'connect' | 'disconnect' | 'reconnect' | 'battery' | 'firmware';
export interface ConnEvent {
  t: number;
  deviceId: string;
  kind: ConnEventKind;
  text: string;
}

/** Números pseudoaleatorios repetibles por dispositivo (el historial no cambia al recargar). */
function rng(seedText: string) {
  let h = 2166136261;
  for (const ch of seedText) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

const H = 3600_000;
export const HISTORY_DAYS = 7;

/** Sesiones de conexión de los últimos 7 días. */
export function connectionSessions(d: FieldDevice, now: number): ConnSession[] {
  if (d.lastSeenH === null) return [];
  const r = rng(d.id);
  const start = now - HISTORY_DAYS * 24 * H;
  const end = d.online ? now : now - d.lastSeenH * H;
  if (end <= start) return [];
  const out: ConnSession[] = [];
  // Hacia atrás desde el final: sesiones largas con cortes breves (más cortes en LoRa).
  let t = end;
  let first = true;
  while (t > start) {
    const len = (d.link === 'LoRa' ? 6 : 14) * H * (0.4 + r() * 1.6);
    const from = Math.max(start, t - len);
    out.unshift({ from, to: first && d.online ? null : t });
    first = false;
    t = from - (0.2 + r() * (d.link === 'LoRa' ? 3 : 1.2)) * H;
  }
  return out;
}

export function connectionEvents(devices: FieldDevice[], now: number): ConnEvent[] {
  const ev: ConnEvent[] = [];
  for (const d of devices) {
    const ss = connectionSessions(d, now);
    ss.forEach((s, i) => {
      ev.push({ t: s.from, deviceId: d.id, kind: i === 0 ? 'connect' : 'reconnect', text: i === 0 ? `Conectado por ${d.link}` : `Reconectado por ${d.link}` });
      if (s.to !== null) {
        const last = i === ss.length - 1;
        ev.push({ t: s.to, deviceId: d.id, kind: 'disconnect', text: last ? `Desconectado · ${d.status.toLowerCase()}` : 'Conexión perdida (sin señal)' });
      }
    });
    if (d.battery !== null && d.battery < 20 && d.lastSeenH !== null) ev.push({ t: now - (d.lastSeenH + 2) * H, deviceId: d.id, kind: 'battery', text: `Batería baja (${Math.max(d.battery, 9)} %)` });
  }
  ev.push({ t: now - 21 * H, deviceId: 'IGS-FI01', kind: 'firmware', text: 'Firmware actualizado a v0.1.0 (pantalla horizontal)' });
  return ev.filter((e) => e.t > now - HISTORY_DAYS * 24 * H).sort((a, b) => b.t - a.t);
}

/** Disponibilidad (% del tiempo conectado) en los últimos 7 días. */
export function availability(d: FieldDevice, now: number): number | null {
  if (d.lastSeenH === null) return null;
  const span = HISTORY_DAYS * 24 * H;
  const on = connectionSessions(d, now).reduce((a, s) => a + ((s.to ?? now) - s.from), 0);
  return (on / span) * 100;
}

// ───────────── Cerebro de IGRIS (servidor del laboratorio) ─────────────

export interface BrainSample {
  t: number;
  cpu: number; // %
  ram: number; // GB usados
  gpu: number; // %
  vram: number; // GB usados
  gpuTemp: number; // °C
  cpuTemp: number; // °C
  latency: number; // ms, inferencia p95
  queue: number; // trabajos en cola
  packetsMin: number; // paquetes procesados por minuto
}

export const BRAIN_SPEC = {
  host: 'cerebro-igris-lab',
  cpu: 'CPU 16 núcleos · 32 hilos',
  ramGB: 64,
  gpu: 'GPU 24 GB (CUDA)',
  vramGB: 24,
  diskTB: 4,
  diskUsedTB: 1.37,
  os: 'Ubuntu 24.04 LTS',
};

export const BRAIN_MODELS = [
  { name: 'BotanIA · asistente', version: 'v2.3', task: 'Preguntas y explicaciones', quality: 94.1, latency: 820, unit: 'ms' },
  { name: 'Estrés hídrico (MDS + suelo)', version: 'v1.6', task: 'Clasifica estrés por planta/equipo', quality: 91.7, latency: 38, unit: 'ms' },
  { name: 'Fenología por grados-día', version: 'v1.2', task: 'Estima cosecha y etapas', quality: 96.3, latency: 4, unit: 'ms' },
  { name: 'Detección de anomalías', version: 'v1.4', task: 'Sensores fuera de rango o dañados', quality: 89.5, latency: 12, unit: 'ms' },
  { name: 'Respuesta al inóculo (cámara)', version: 'v0.9', task: 'Compara T1–T4 y transfiere al campo', quality: 86.2, latency: 61, unit: 'ms' },
];

function nextBrain(p: BrainSample, t: number): BrainSample {
  const n = (a: number) => (Math.random() - 0.5) * a;
  const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));
  const burst = Math.random() < 0.12 ? 25 : 0; // de vez en cuando entra un lote (p. ej. BotanIA respondiendo)
  const gpu = clamp(p.gpu * 0.7 + (28 + burst * 1.6) * 0.3 + n(8), 6, 97);
  return {
    t,
    cpu: clamp(p.cpu * 0.7 + (22 + burst) * 0.3 + n(6), 4, 95),
    ram: clamp(p.ram + n(0.6), 21, 44),
    gpu,
    vram: clamp(9.8 + gpu * 0.05 + n(0.3), 6, 23),
    gpuTemp: clamp(p.gpuTemp * 0.85 + (48 + gpu * 0.28) * 0.15, 38, 84),
    cpuTemp: clamp(p.cpuTemp * 0.85 + (44 + p.cpu * 0.3) * 0.15, 35, 90),
    latency: clamp(p.latency * 0.6 + (42 + burst * 2) * 0.4 + n(10), 18, 240),
    queue: Math.max(0, Math.round(burst ? 3 + Math.random() * 6 : Math.random() * 2)),
    packetsMin: Math.round(clamp(p.packetsMin + n(12), 380, 520)),
  };
}

/** Métricas del Cerebro de IGRIS en vivo (cada 2 s). */
export function useBrainLive(): BrainSample[] {
  const [hist, setHist] = useState<BrainSample[]>(() => {
    const now = Date.now();
    let s: BrainSample = { t: now - 60 * 2000, cpu: 24, ram: 29.5, gpu: 31, vram: 11.2, gpuTemp: 57, cpuTemp: 51, latency: 45, queue: 0, packetsMin: 452 };
    const out: BrainSample[] = [];
    for (let i = 59; i >= 0; i--) out.push((s = nextBrain(s, now - i * 2000)));
    return out;
  });
  useEffect(() => {
    const id = setInterval(() => setHist((h) => [...h.slice(-59), nextBrain(h[h.length - 1], Date.now())]), 2000);
    return () => clearInterval(id);
  }, []);
  return hist;
}
