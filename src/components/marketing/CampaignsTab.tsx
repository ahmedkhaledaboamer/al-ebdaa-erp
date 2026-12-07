import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { CalendarRangeIcon, PencilIcon, PlusIcon, UsersRoundIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field } from '../ui/Field';
import { Input, Select, Textarea } from '../ui/Input';
import { Badge } from '../ui/Badge';
import { Money, ProgressBar } from '../ui/Display';
import { EmptyState } from '../ui/Feedback';
import { Pct, VerdictBadge } from './MarketingBadges';
import { campaignHooks } from '../../hooks/useApi';
import { useI18n } from '../../hooks/useI18n';
import { usePermissions } from '../../hooks/usePermissions';
import { errorMessage } from '../../utils/errors';
import { dateFromToday, todayIso } from '../../utils/dates';
import { campaignResult, type CampaignResult } from '../../utils/marketing';
import { cn } from '../../utils/cn';
import type { Campaign, CampaignAudience, CampaignChannel, CampaignStatus, Lead } from '../../types/marketing';
import type { User } from '../../types/system';

const CHANNELS: CampaignChannel[] = ['whatsapp', 'sms', 'email', 'instagram', 'facebook', 'tiktok', 'google_ads', 'offline'];
const AUDIENCES: CampaignAudience[] = ['expiring_residence', 'expiring_emirates_id', 'expiring_license', 'all_customers', 'companies', 'new_prospects'];
const STATUSES: CampaignStatus[] = ['draft', 'active', 'paused', 'completed'];
const STATUS_TONE = { draft: 'neutral', active: 'success', paused: 'warning', completed: 'navy' } as const;

export function CampaignsTab({ campaigns, leads, users, onShowLeads }: {campaigns: Campaign[];leads: Lead[];users: User[];onShowLeads: (campaignId: string) => void;}) {
  const { tr } = useI18n();
  const { can } = usePermissions();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Campaign | undefined>();
  const [status, setStatus] = useState<'' | CampaignStatus>('');
  const results = useMemo(
    () => campaigns.filter((c) => !status || c.status === status).map((c) => campaignResult(c, leads)).sort((a, b) => b.campaign.startDate.localeCompare(a.campaign.startDate)),
    [campaigns, leads, status]
  );
  const { t } = useI18n();

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Select value={status} onChange={(e) => setStatus(e.target.value as CampaignStatus | '')} className="w-44" aria-label={t('common.status')}>
          <option value="">{tr('كل الحملات', 'All campaigns')}</option>
          {STATUSES.map((s) => <option key={s} value={s}>{t(`mkt.status.${s}`)}</option>)}
        </Select>
        {can('marketing.edit') &&
        <Button onClick={() => {setEditing(undefined);setOpen(true);}}>
            <PlusIcon />
            {tr('حملة جديدة', 'New campaign')}
          </Button>
        }
      </div>
      {results.length ?
      <div className="grid gap-4 lg:grid-cols-2">
          {results.map((r) => <CampaignCard key={r.campaign.id} r={r} users={users} onEdit={() => {setEditing(r.campaign);setOpen(true);}} onShowLeads={() => onShowLeads(r.campaign.id)} />)}
        </div> :
      <EmptyState title={tr('لا توجد حملات', 'No campaigns')} />
      }
      <CampaignDialog open={open} onClose={() => setOpen(false)} campaign={editing} users={users} />
    </div>);
}

function CampaignCard({ r, users, onEdit, onShowLeads }: {r: CampaignResult;users: User[];onEdit: () => void;onShowLeads: () => void;}) {
  const { t, tr, name, date } = useI18n();
  const { can } = usePermissions();
  const c = r.campaign;
  const used = c.budget ? Math.min(1, c.spent / c.budget) : 0;
  const metric = (label: string, value: ReactNode, tone?: string) =>
  <div className="min-w-0">
      <dt className="text-[11px] text-muted">{label}</dt>
      <dd className={cn('mt-0.5 text-sm font-semibold', tone)}>{value}</dd>
    </div>;

  return (
    <article className={cn('rounded-xl border bg-surface p-4 shadow-card', r.verdict === 'winning' ? 'border-success/35' : r.verdict === 'losing' ? 'border-danger/30' : 'border-line')}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge tone={STATUS_TONE[c.status]}>{t(`mkt.status.${c.status}`)}</Badge>
            <Badge>{t(`mkt.ch.${c.channel}`)}</Badge>
          </div>
          <h3 className="mt-2 truncate text-base font-semibold text-ink">{name(c)}</h3>
          <p className="mt-0.5 line-clamp-2 text-xs text-muted">{tr(c.offerAr || c.offer, c.offer)}</p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-2">
          <VerdictBadge verdict={r.verdict} />
          {can('marketing.edit') && <Button variant="ghost" size="icon-sm" onClick={onEdit} aria-label={t('common.edit')}><PencilIcon /></Button>}
        </div>
      </header>

      <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
        <span className="inline-flex items-center gap-1"><CalendarRangeIcon className="h-3.5 w-3.5" />{date(c.startDate)} → {date(c.endDate)}</span>
        <span className="inline-flex items-center gap-1"><UsersRoundIcon className="h-3.5 w-3.5" />{t(`mkt.aud.${c.audience}`)}</span>
        <span>{tr('المسؤول:', 'Owner:')} {name(users.find((u) => u.id === c.ownerId))}</span>
      </p>

      <div className="mt-3">
        <div className="mb-1 flex justify-between text-[11px] text-muted">
          <span>{tr('المصروف من الميزانية', 'Budget used')}</span>
          <span><Money value={c.spent} /> / <Money value={c.budget} /></span>
        </div>
        <ProgressBar value={used * 100} tone={used > 0.9 ? 'warning' : 'primary'} />
      </div>

      <dl className="mt-4 grid grid-cols-3 gap-3 border-t border-line pt-3 sm:grid-cols-6">
        {metric(tr('الوصول', 'Reach'), <span className="num">{c.reach.toLocaleString('en')}</span>)}
        {metric(tr('التفاعل', 'Responses'), <><span className="num">{c.responses}</span> <Pct value={r.responseRate} className="text-[11px] font-normal text-muted" /></>)}
        {metric(tr('محتملون', 'Leads'), <button type="button" onClick={onShowLeads} className="num text-primary hover:underline">{r.leads}</button>)}
        {metric(tr('عملاء', 'Won'), <span className="num">{r.won}</span>, 'text-success')}
        {metric(tr('الإيراد', 'Revenue'), <Money value={r.revenue} />)}
        {metric(tr('العائد', 'Return'), <Pct value={r.roi} />, r.roi === null ? undefined : r.roi < 0 ? 'text-danger' : 'text-success')}
      </dl>
      {(r.cpl !== null || r.cac !== null) &&
      <p className="mt-3 text-[11px] text-muted">
          {r.cpl !== null && <>{tr('تكلفة كل عميل محتمل', 'Cost per lead')} <Money value={r.cpl} className="font-semibold text-ink" /></>}
          {r.cac !== null && <> · {tr('تكلفة كل عميل فعلي', 'Cost per customer')} <Money value={r.cac} className="font-semibold text-ink" /></>}
        </p>
      }
    </article>);
}

const blank = (ownerId: string): Omit<Campaign, 'id'> => ({
  code: '',
  nameAr: '',
  nameEn: '',
  channel: 'whatsapp',
  audience: 'expiring_residence',
  offer: '',
  startDate: todayIso(),
  endDate: dateFromToday(30),
  budget: 0,
  spent: 0,
  reach: 0,
  responses: 0,
  status: 'draft',
  ownerId,
  createdAt: todayIso()
});

function CampaignDialog({ open, onClose, campaign, users }: {open: boolean;onClose: () => void;campaign?: Campaign;users: User[];}) {
  const { t, tr, lang, name } = useI18n();
  const { user } = usePermissions();
  const create = campaignHooks.useCreate();
  const update = campaignHooks.useUpdate();
  const [f, setF] = useState(() => blank(user?.id ?? ''));
  useEffect(() => {
    if (open) setF(campaign ? { ...campaign, offer: lang === 'ar' ? campaign.offerAr || campaign.offer : campaign.offer } : blank(user?.id ?? ''));
  }, [open, campaign, user, lang]);
  const set = <K extends keyof Omit<Campaign, 'id'>,>(k: K, v: Omit<Campaign, 'id'>[K]) => setF((p) => ({ ...p, [k]: v }));
  const num = (k: 'budget' | 'spent' | 'reach' | 'responses') =>
  <Input type="number" min={0} dir="ltr" value={f[k]} onChange={(e) => set(k, Math.max(0, Number(e.target.value) || 0))} />;

  const save = () => {
    const nameAr = f.nameAr.trim() || f.nameEn.trim();
    const nameEn = f.nameEn.trim() || f.nameAr.trim();
    if (!nameAr) return toast.error(tr('اسم الحملة مطلوب', 'Campaign name is required'));
    if (f.endDate < f.startDate) return toast.error(tr('تاريخ الانتهاء قبل تاريخ البدء', 'End date is before the start date'));
    const opts = { onSuccess: () => {toast.success(t('common.saved'));onClose();}, onError: (e: unknown) => toast.error(errorMessage(e, lang)) };
    // The offer box edits the text of the current interface language.
    const text = f.offer.trim();
    const payload = lang === 'ar' ? { ...f, nameAr, nameEn, offerAr: text, offer: campaign?.offer || text } : { ...f, nameAr, nameEn, offer: text };
    if (campaign) update.mutate({ id: campaign.id, patch: payload }, opts);else create.mutate(payload, opts);
  };

  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={campaign ? `${campaign.code} — ${name(campaign)}` : tr('حملة جديدة', 'New campaign')}
      footer={<><Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button><Button onClick={save} loading={create.isPending || update.isPending}>{t('common.save')}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={tr('اسم الحملة (عربي)', 'Name (Arabic)')}><Input dir="rtl" value={f.nameAr} onChange={(e) => set('nameAr', e.target.value)} /></Field>
        <Field label={tr('اسم الحملة (إنجليزي)', 'Name (English)')}><Input dir="ltr" value={f.nameEn} onChange={(e) => set('nameEn', e.target.value)} /></Field>
        <Field label={tr('القناة', 'Channel')}><Select value={f.channel} onChange={(e) => set('channel', e.target.value as CampaignChannel)}>{CHANNELS.map((c) => <option key={c} value={c}>{t(`mkt.ch.${c}`)}</option>)}</Select></Field>
        <Field label={tr('الجمهور المستهدف', 'Audience')}><Select value={f.audience} onChange={(e) => set('audience', e.target.value as CampaignAudience)}>{AUDIENCES.map((a) => <option key={a} value={a}>{t(`mkt.aud.${a}`)}</option>)}</Select></Field>
        <Field label={tr('العرض / الرسالة', 'Offer / message')} className="sm:col-span-2"><Textarea rows={2} value={f.offer} onChange={(e) => set('offer', e.target.value)} /></Field>
        <Field label={tr('تاريخ البدء', 'Start date')}><Input type="date" dir="ltr" value={f.startDate} onChange={(e) => set('startDate', e.target.value)} /></Field>
        <Field label={tr('تاريخ الانتهاء', 'End date')}><Input type="date" dir="ltr" value={f.endDate} onChange={(e) => set('endDate', e.target.value)} /></Field>
        <Field label={tr('الميزانية (د.إ)', 'Budget (AED)')}>{num('budget')}</Field>
        <Field label={tr('المصروف فعلياً (د.إ)', 'Actually spent (AED)')}>{num('spent')}</Field>
        <Field label={tr('عدد من وصلت إليهم', 'People reached')} hint={tr('رسائل مُرسلة أو مشاهدات الإعلان', 'Messages delivered or ad impressions')}>{num('reach')}</Field>
        <Field label={tr('الردود / النقرات', 'Replies / clicks')}>{num('responses')}</Field>
        <Field label={t('common.status')}><Select value={f.status} onChange={(e) => set('status', e.target.value as CampaignStatus)}>{STATUSES.map((s) => <option key={s} value={s}>{t(`mkt.status.${s}`)}</option>)}</Select></Field>
        <Field label={tr('المسؤول', 'Owner')}><Select value={f.ownerId} onChange={(e) => set('ownerId', e.target.value)}>{users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{name(u)}</option>)}</Select></Field>
      </div>
    </Dialog>);
}
