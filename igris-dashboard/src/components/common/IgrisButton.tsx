/**
 * Botón principal de IGRIS (Análisis IGRIS, Ver datos, Habla con BotanIA).
 * Reemplaza a los botones en imagen: misma identidad (degradado lima → esmeralda → turquesa,
 * hoja de la marca, ícono en círculo), pero dibujado en código, más sobrio y nítido a cualquier tamaño.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react';

type Props = ButtonHTMLAttributes<HTMLButtonElement> & {
  icon: ReactNode;
  title: string;
  /** Texto pequeño sobre el título (p. ej. "Habla con"). */
  kicker?: string;
  active?: boolean;
  size?: 'md' | 'lg';
};

export function IgrisButton({ icon, title, kicker, active = false, size = 'md', className = '', ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      className={`igris-btn ${size === 'lg' ? 'igris-btn-lg' : ''} ${active ? 'igris-btn-active' : ''} ${className}`}
    >
      <span className="igris-btn-icon" aria-hidden>
        {icon}
      </span>
      <span className="igris-btn-text">
        {kicker && <span className="igris-btn-kicker">{kicker}</span>}
        <span className="igris-btn-title">{title}</span>
      </span>
      <svg className="igris-btn-leaf" viewBox="0 0 24 24" aria-hidden>
        <path d="M20 4C11 4 5 8.5 5 15c0 1.6.4 3 1 4 1.5-4.5 5-8 10-10-4 2.6-6.8 6.2-8 10.5 1 .3 2 .5 3 .5 6 0 9-6 9-16z" />
      </svg>
    </button>
  );
}

const stroke = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round', strokeLinejoin: 'round' } as const;

export const IconAnalysis = () => (
  <svg viewBox="0 0 24 24" {...stroke}>
    <path d="M4 20h16" />
    <path d="M7 16v-4M12 16V8M17 16v-6" />
    <path d="M6 9l5-4 4 3 4-4" />
  </svg>
);

export const IconData = () => (
  <svg viewBox="0 0 24 24" {...stroke}>
    <path d="M12 3l9 5-9 5-9-5 9-5z" />
    <path d="M3 13l9 5 9-5" />
  </svg>
);

/** Cara de BotanIA (personaje de IGRIS). */
export const IconBotania = () => <img src="/igris/botania-cara.png" alt="" draggable={false} />;
