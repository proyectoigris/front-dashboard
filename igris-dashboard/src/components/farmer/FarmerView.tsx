/**
 * Pestaña "Dispositivo" del agricultor: su equipo IGRISense con lo que no aparece en la
 * pantalla principal (conexión, batería, firmware, sensores, historial y la recomendación
 * del Cerebro de IGRIS). El resto del dashboard es el mismo de siempre. MODO DEMO.
 */
import { useMemo } from 'react';
import { ALL_DEVICES, HISTORY_DAYS, availability, connectionEvents, type FieldDevice } from '../../data/fieldDevices';
import { EventList, Timeline } from '../admin/AdminConsole';
import { DeviceDetail, LinkBadge } from '../field/FieldDevices';

/** Sensores que lleva el equipo (ficha técnica). */
function deviceSensors(d: FieldDevice) {
  const cal = d.installed === '—' ? 'pendiente' : d.installed;
  return [
    { name: 'Dendrómetro', what: 'Diámetro del tronco', spec: 'resolución 1 µm', cal },
    { name: 'Flujo de savia', what: 'Transpiración de la planta', spec: 'balance de calor', cal },
    { name: 'Humedad de suelo', what: 'Agua en la zona de raíces', spec: 'capacitivo · 30 cm', cal },
    { name: 'Temperatura de hoja', what: 'Estrés por calor', spec: 'infrarrojo', cal },
    { name: 'Aire', what: 'Temperatura y humedad relativa', spec: 'con protector solar', cal },
    { name: 'Movimiento (IMU)', what: 'Golpes o equipo movido', spec: 'acelerómetro + giroscopio', cal: 'de fábrica' },
  ];
}

export function DeviceTab({ deviceId }: { deviceId?: string }) {
  const d = ALL_DEVICES.find((x) => x.id === deviceId);
  const now = useMemo(() => Date.now(), []);
  const events = useMemo(() => (d ? connectionEvents([d], now) : []), [d, now]);
  if (!d) return <div className="grid h-full place-items-center text-white/85">Esta cuenta aún no tiene un dispositivo asignado.</div>;
  const av = availability(d, now);

  return (
    <div className="scroll-y h-full pr-1">
      <div className="grid grid-cols-[1fr_290px] gap-3">
        <DeviceDetail d={d} readings={false} />
        <aside className="flex flex-col gap-3">
          <section className="panel px-5 py-4">
            <p className="panel-title mb-2">Mi parcela</p>
            <dl className="farmer-dl">
              <dt>Ubicación</dt>
              <dd>
                {d.site} · {d.region}
              </dd>
              <dt>Cultivo</dt>
              <dd>{d.crop}</dd>
              <dt>Etapa</dt>
              <dd>{d.stage}</dd>
              {d.project && (
                <>
                  <dt>Proyecto</dt>
                  <dd>
                    <span className="rounded bg-[#0085de]/10 px-1.5 py-0.5 text-xs font-semibold text-[#0067ad]">{d.project}</span>
                  </dd>
                </>
              )}
            </dl>
          </section>
          <section className="panel px-5 py-4">
            <p className="panel-title mb-2">Mi equipo IGRISense</p>
            <dl className="farmer-dl">
              <dt>Equipo</dt>
              <dd className="font-semibold">{d.id}</dd>
              <dt>Conexión</dt>
              <dd className="flex items-center gap-2">
                <span className={d.online ? 'text-[#2f7d1f]' : 'text-ink-3'}>{d.online ? 'En línea' : d.status}</span>
                <LinkBadge link={d.link} on={d.online} />
              </dd>
              <dt>Batería</dt>
              <dd>{d.battery === null ? '—' : `${d.battery} % (solar)`}</dd>
              <dt>Conectado</dt>
              <dd>{av === null ? '—' : `${av.toFixed(0)} % del tiempo (7 días)`}</dd>
              <dt>Instalado</dt>
              <dd>{d.installed}</dd>
              <dt>Firmware</dt>
              <dd>{d.firmware}</dd>
            </dl>
          </section>
          <section className="panel px-5 py-4 text-sm leading-relaxed text-ink-2">
            <p className="panel-title mb-2">¿Cómo funciona?</p>
            Tu equipo mide la planta, el suelo y el ambiente en la parcela y envía los datos por {d.link} al Cerebro de IGRIS. Allí se comparan con lo
            aprendido en la cámara de crecimiento del laboratorio para darte una recomendación.
          </section>
        </aside>
      </div>

      <section className="panel mt-3 px-5 py-4">
        <p className="panel-title mb-3">Conexión · últimos {HISTORY_DAYS} días</p>
        <Timeline devices={[d]} now={now} />
        <p className="panel-title mt-5 mb-1">Eventos del equipo</p>
        {events.length ? <EventList events={events} now={now} limit={6} /> : <p className="text-sm text-ink-3">Sin eventos en el periodo.</p>}
      </section>

      <section className="panel mt-3 px-5 py-4">
        <p className="panel-title mb-2">Sensores del equipo</p>
        <table className="admin-table w-full text-sm">
          <thead>
            <tr>
              <th>Sensor</th>
              <th>Qué mide</th>
              <th>Tipo</th>
              <th>Calibración</th>
              <th>Estado</th>
            </tr>
          </thead>
          <tbody>
            {deviceSensors(d).map((x) => (
              <tr key={x.name} className="cursor-default">
                <td className="font-semibold text-ink">{x.name}</td>
                <td>{x.what}</td>
                <td>{x.spec}</td>
                <td className="num">{x.cal}</td>
                <td>
                  <span className={`text-xs font-semibold ${d.online ? 'text-[#2f7d1f]' : 'text-ink-3'}`}>{d.online ? '● Midiendo' : '○ Sin datos'}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
