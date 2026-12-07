import { CheckCircle2Icon, CircleDashedIcon, CircleSlashIcon, HourglassIcon, TrendingDownIcon } from 'lucide-react';
import { Badge, type Tone } from '../ui/Badge';
import { useI18n } from '../../hooks/useI18n';
import type { LeadStage } from '../../types/marketing';
import type { Verdict } from '../../utils/marketing';

const STAGE_TONE: Record<LeadStage, Tone> = {
  new: 'info',
  contacted: 'neutral',
  qualified: 'primary',
  proposal: 'warning',
  won: 'success',
  lost: 'danger'
};

export function StageBadge({ stage }: {stage: LeadStage;}) {
  const { t } = useI18n();
  return <Badge tone={STAGE_TONE[stage]} dot>{t(`mkt.stage.${stage}`)}</Badge>;
}

const VERDICT: Record<Verdict, {tone: Tone;icon: typeof CheckCircle2Icon;}> = {
  winning: { tone: 'success', icon: CheckCircle2Icon },
  ok: { tone: 'info', icon: CircleDashedIcon },
  losing: { tone: 'danger', icon: TrendingDownIcon },
  too_early: { tone: 'neutral', icon: HourglassIcon },
  not_started: { tone: 'neutral', icon: CircleSlashIcon }
};

/** Plain-language result of a campaign: did it make money? */
export function VerdictBadge({ verdict }: {verdict: Verdict;}) {
  const { t } = useI18n();
  const v = VERDICT[verdict];
  return (
    <Badge tone={v.tone}>
      <v.icon className="h-3 w-3" aria-hidden />
      {t(`mkt.verdict.${verdict}`)}
    </Badge>);
}

/** Percentage helper used across the marketing screens. */
export function Pct({ value, className }: {value: number | null;className?: string;}) {
  if (value === null || !Number.isFinite(value)) return <span className={className ?? 'text-muted'}>—</span>;
  return <span className={`num ${className ?? ''}`} dir="ltr">{Math.round(value * 100)}%</span>;
}
