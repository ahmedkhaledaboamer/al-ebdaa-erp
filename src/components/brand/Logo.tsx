import { cn } from '../../utils/cn';
import { useI18n } from '../../hooks/useI18n';

/** Official UAE flag colours. */
export const UAE = { red: '#EF3340', green: '#00843D', white: '#FFFFFF', black: '#000000' };

/** Al Ebdaa Al Motamayez identity: deep navy with a warm gold accent (matches the public website). */
export const BRAND = { navy: '#0B1F3A', navy2: '#173459', gold: '#C9A24B', goldLight: '#F3D58A', goldDark: '#8A6A24' };

/** Logo artwork aspect ratio (width / height). */
const RATIO = 1.52;

/**
 * Al Ebdaa mark, set in a white rounded tile so its navy lettering and flag stay legible
 * on the dark sidebar. `size` is the tile height; the tile is wider to fit the artwork.
 */
export function LogoMark({ size = 40, className }: {size?: number;className?: string;}) {
  const { t } = useI18n();
  return (
    <span
      className={cn('inline-flex shrink-0 items-center justify-center rounded-[26%] bg-white shadow-sm ring-1 ring-[#E7E3DA]', className)}
      style={{ width: Math.round(size * 1.3), height: size, padding: size * 0.08 }}>
      <img src="/ebdaa-logo.png" alt={t('app.name')} className="h-full w-full object-contain" draggable={false} />
    </span>);

}

/** The logo artwork on its own (no tile). For light backgrounds. */
export function LogoFull({ height = 48, className }: {height?: number;className?: string;}) {
  const { t } = useI18n();
  return (
    <img
      src="/ebdaa-logo.png"
      alt={t('app.name')}
      style={{ height, width: Math.round(height * RATIO) }}
      className={cn('shrink-0 object-contain', className)}
      draggable={false} />);

}

/** Thin gold ribbon used as a brand accent. */
export function BrandStripe({ className }: {className?: string;}) {
  return (
    <div
      className={cn('h-1 w-full', className)}
      style={{ background: `linear-gradient(90deg, ${BRAND.goldDark}, ${BRAND.gold} 35%, ${BRAND.goldLight} 50%, ${BRAND.gold} 65%, ${BRAND.goldDark})` }}
      dir="ltr"
      aria-hidden />);

}

/** Full logo: mark + bilingual wordmark. `tone="light"` for dark backgrounds. */
export function Logo({ size = 40, tone = 'dark', compact, className }: {size?: number;tone?: 'dark' | 'light';compact?: boolean;className?: string;}) {
  const { t } = useI18n();
  return (
    <span className={cn('inline-flex items-center gap-3', className)}>
      <LogoMark size={size} />
      {!compact &&
      <span className="min-w-0 leading-tight">
          <span className={cn('block truncate font-extrabold tracking-tight', tone === 'light' ? 'text-white' : 'text-navy')} style={{ fontSize: size * 0.46 }}>
            {t('app.name')}
          </span>
          <span className={cn('block truncate font-medium', tone === 'light' ? 'text-gold' : 'text-gold-dark')} style={{ fontSize: Math.max(10, size * 0.27) }}>
            {t('app.tagline')}
          </span>
        </span>
      }
    </span>);

}
