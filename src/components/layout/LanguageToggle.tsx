import { LanguagesIcon } from 'lucide-react';
import { useI18n } from '../../hooks/useI18n';
import { useAppDispatch } from '../../store/hooks';
import { languageSet } from '../../store/slices/uiSlice';
import { cn } from '../../utils/cn';

/** Switches between Arabic and English; the label names the language you switch to. */
export function LanguageToggle({ className }: {className?: string;}) {
  const { lang, t } = useI18n();
  const dispatch = useAppDispatch();
  const next = lang === 'ar' ? 'en' : 'ar';
  return (
    <button
      type="button"
      onClick={() => dispatch(languageSet(next))}
      lang={next}
      aria-label={next === 'ar' ? 'التبديل إلى العربية' : 'Switch to English'}
      className={cn(
        'inline-flex h-9 items-center gap-1.5 rounded-md border border-line bg-surface px-2.5 text-sm font-semibold text-ink-2 transition-colors hover:border-gold hover:text-navy',
        className
      )}>
      <LanguagesIcon className="h-4 w-4 text-gold-dark" />
      {t('common.language')}
    </button>);
}
