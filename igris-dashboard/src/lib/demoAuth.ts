/**
 * Acceso de CONCEPTO: lista fija de cuentas verificada en el navegador.
 * La clave no se guarda en texto plano, solo su huella SHA-256. Aun así, una
 * verificación en el navegador se puede saltar: antes de usarlo con clientes reales,
 * el login debe verificarse en el servidor local (fase siguiente).
 */

/** Qué ve cada cuenta: admin = dashboard completo + consola de administración;
 *  farmer = solo su dispositivo de campo; viewer = el dashboard de la cámara (como el invitado). */
export type Role = 'admin' | 'farmer' | 'viewer' | 'guest';

export interface Session {
  name: string;
  role: Role;
  /** Agricultor: el único dispositivo IGRISense que puede ver. */
  deviceId?: string;
}

const ACCOUNTS: { user: string; passwordSha256: string; name: string; role: Role; deviceId?: string }[] = [
  { user: 'rodrigorodriguez', passwordSha256: '4bf0de9a8c0702a8a4a17558adc18280735e427f4d3e9e73548f0c25c19ba2ae', name: 'Rodrigo Rodríguez', role: 'viewer' },
  { user: 'adminrr', passwordSha256: '223e781527acd14b15c77fae54091c1c6cfd0e577dab0a8a9d88c551173373cf', name: 'AdminRR', role: 'admin' },
  {
    user: 'johnson y medina ltda',
    passwordSha256: '74017a01bd7fbad28091b805dcaf2b51e47577972e6d04e2e3bd64caf9c8f04a',
    name: 'Johnson y Medina Ltda',
    role: 'farmer',
    deviceId: 'IGS-FI01',
  },
];

export const GUEST_SESSION: Session = { name: 'Invitado', role: 'guest' };

/** Devuelve la sesión si usuario y clave coinciden; si no, null. El usuario no distingue mayúsculas ni espacios de más. */
export function checkLogin(user: string, password: string): Session | null {
  const u = user.trim().replace(/\s+/g, ' ').toLowerCase();
  const hash = sha256Hex(password);
  const acc = ACCOUNTS.find((a) => a.user === u && a.passwordSha256 === hash);
  return acc ? { name: acc.name, role: acc.role, deviceId: acc.deviceId } : null;
}

/**
 * SHA-256 en JavaScript puro: funciona también sin HTTPS (p. ej. el servidor local por IP),
 * donde crypto.subtle no está disponible.
 */
function sha256Hex(text: string): string {
  const bytes = new TextEncoder().encode(text);
  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3,
    0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13,
    0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208,
    0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);
  const H = new Uint32Array([0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19]);
  // Relleno: 0x80, ceros y la longitud en bits (64 bits, big-endian) hasta múltiplo de 64 bytes.
  const len = Math.ceil((bytes.length + 9) / 64) * 64;
  const msg = new Uint8Array(len);
  msg.set(bytes);
  msg[bytes.length] = 0x80;
  const view = new DataView(msg.buffer);
  const bits = bytes.length * 8;
  view.setUint32(len - 8, Math.floor(bits / 0x100000000));
  view.setUint32(len - 4, bits >>> 0);
  const W = new Uint32Array(64);
  const rotr = (x: number, n: number) => (x >>> n) | (x << (32 - n));
  for (let off = 0; off < len; off += 64) {
    for (let i = 0; i < 16; i++) W[i] = view.getUint32(off + i * 4);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
      const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
      W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
    }
    let [a, b, c, d, e, f, g, h] = H;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g;
      g = f;
      f = e;
      e = (d + t1) >>> 0;
      d = c;
      c = b;
      b = a;
      a = (t1 + t2) >>> 0;
    }
    H[0] += a;
    H[1] += b;
    H[2] += c;
    H[3] += d;
    H[4] += e;
    H[5] += f;
    H[6] += g;
    H[7] += h;
  }
  return Array.from(H, (x) => x.toString(16).padStart(8, '0')).join('');
}
