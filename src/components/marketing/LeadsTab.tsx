import { useEffect, useMemo, useState } from 'react';
import { MessageCircleIcon, PlusIcon, UserCheckIcon } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '../ui/Button';
import { Dialog } from '../ui/Dialog';
import { Field } from '../ui/Field';
import { Input, Select, Textarea } from '../ui/Input';
import { Ltr, Money } from '../ui/Display';
import { DataTable, type Column } from '../tables/DataTable';
import { StageBadge } from './MarketingBadges';
import { customerHooks, leadHooks } from '../../hooks/useApi';
import { useI18n } from '../../hooks/useI18n';
import { usePermissions } from '../../hooks/usePermissions';
import { errorMessage } from '../../utils/errors';
import { nowIso, todayIso } from '../../utils/dates';
import { uid } from '../../utils/random';
import { LEAD_SOURCES, LEAD_STAGES, LOST_REASONS, OPEN_STAGES, isOpen, whatsappLink } from '../../utils/marketing';
import type { Campaign, Lead, LeadSource, LeadStage, LostReason } from '../../types/marketing';
import type { ServiceCatalogItem } from '../../types/catalog';
import type { User } from '../../types/system';
import type { BranchId } from '../../types/common';

export interface LeadFilter {
  stage?: string;
  source?: string;
  campaignId?: string;
}

export function LeadsTab({
  leads,
  campaigns,
  services,
  users,
  isLoading,
  filter,
  onFilter
}: {leads: Lead[];campaigns: Campaign[];services: ServiceCatalogItem[];users: User[];isLoading: boolean;filter: LeadFilter;onFilter: (f: LeadFilter) => void;}) {
  const { t, tr, name, date } = useI18n();
  const { can } = usePermissions();
  const [editing, setEditing] = useState<Lead | undefined>();
  const [open, setOpen] = useState(false);

  const rows = useMemo(
    () =>
    leads.filter(
      (l) =>
      (!filter.stage || (filter.stage === 'open' ? isOpen(l) : l.stage === filter.stage)) && (
      !filter.source || l.source === filter.source) && (
      !filter.campaignId || l.campaignId === filter.campaignId)
    ),
    [leads, filter]
  );
  const service = (id?: string) => services.find((s) => s.id === id);
  const campaign = (id?: string) => campaigns.find((c) => c.id === id);
  const user = (id: string) => users.find((u) => u.id === id);

  const columns: Column<Lead>[] = [
  { key: 'code', header: tr('الرقم', 'No.'), cell: (l) => <Ltr className="text-xs text-muted">{l.code}</Ltr>, sortValue: (l) => l.code, defaultHidden: true },
  {
    key: 'name',
    header: t('common.name'),
    cell: (l) =>
    <span>
          <span className="block font-medium">{l.name}</span>
          <Ltr className="text-xs text-muted">{l.mobile}</Ltr>
        </span>,
    sortValue: (l) => l.name,
    exportValue: (l) => l.name
  },
  { key: 'source', header: tr('المصدر', 'Source'), cell: (l) => t(`mkt.src.${l.source}`), sortValue: (l) => l.source, exportValue: (l) => l.source },
  { key: 'campaign', header: tr('الحملة', 'Campaign'), cell: (l) => campaign(l.campaignId) ? <span className="text-xs">{name(campaign(l.campaignId))}</span> : <span className="text-xs text-muted">{tr('بدون حملة', 'Organic')}</span>, exportValue: (l) => campaign(l.campaignId)?.nameEn ?? '' },
  { key: 'service', header: tr('الخدمة المطلوبة', 'Interested in'), cell: (l) => <span className="text-xs">{service(l.serviceId) ? name(service(l.serviceId)) : '—'}</span> },
  { key: 'value', header: tr('القيمة', 'Value'), cell: (l) => <Money value={l.stage === 'won' ? l.wonValue ?? l.estimatedValue : l.estimatedValue} className={l.stage === 'won' ? 'font-semibold text-success' : ''} />, sortValue: (l) => l.wonValue ?? l.estimatedValue, align: 'end' },
  { key: 'stage', header: t('common.status'), cell: (l) => <span className="flex flex-col items-start gap-0.5"><StageBadge stage={l.stage} />{l.stage === 'lost' && l.lostReason && <span className="text-[11px] text-muted">{t(`mkt.lost.${l.lostReason}`)}</span>}</span>, sortValue: (l) => LEAD_STAGES.indexOf(l.stage), exportValue: (l) => l.stage },
  { key: 'owner', header: tr('المسؤول', 'Owner'), cell: (l) => <span className="text-xs">{name(user(l.assignedUserId))}</span> },
  { key: 'created', header: tr('التاريخ', 'Date'), cell: (l) => <span className="text-xs">{date(l.createdAt)}</span>, sortValue: (l) => l.createdAt },
  {
    key: 'wa',
    header: '',
    alwaysVisible: true,
    cell: (l) =>
    <a
      href={whatsappLink(l.mobile, tr(`مرحباً ${l.name}، معك الإبداع المتميز لخدمات متابعة المعاملات.`, `Hello ${l.name}, this is Al Ebdaa Al Motamayez Documents Clearing.`))}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => e.stopPropagation()}
      className="inline-flex h-7 w-7 items-center justify-center rounded-md text-success hover:bg-success-soft"
      aria-label={tr('مراسلة على واتساب', 'Message on WhatsApp')}>
          <MessageCircleIcon className="h-4 w-4" />
        </a>
  }];


  const stageOptions = [{ v: '', l: tr('كل الحالات', 'All stages') }, { v: 'open', l: tr('قيد المتابعة', 'In progress') }, ...LEAD_STAGES.map((s) => ({ v: s, l: t(`mkt.stage.${s}`) }))];

  return (
    <>
      <DataTable
        tableId="leads"
        rows={rows}
        columns={columns}
        getRowId={(l) => l.id}
        searchText={(l) => `${l.name} ${l.mobile} ${l.code} ${l.email ?? ''}`}
        isLoading={isLoading}
        onRowClick={(l) => {
          setEditing(l);
          setOpen(true);
        }}
        exportName="leads"
        initialSort={{ key: 'created', dir: 'desc' }}
        toolbar={
        <div className="flex flex-wrap items-center gap-2">
            <Select value={filter.stage ?? ''} onChange={(e) => onFilter({ ...filter, stage: e.target.value || undefined })} className="w-40" aria-label={t('common.status')}>
              {stageOptions.map((o) => <option key={o.v} value={o.v}>{o.l}</option>)}
            </Select>
            <Select value={filter.source ?? ''} onChange={(e) => onFilter({ ...filter, source: e.target.value || undefined })} className="w-40" aria-label={tr('المصدر', 'Source')}>
              <option value="">{tr('كل المصادر', 'All sources')}</option>
              {LEAD_SOURCES.map((s) => <option key={s} value={s}>{t(`mkt.src.${s}`)}</option>)}
            </Select>
            <Select value={filter.campaignId ?? ''} onChange={(e) => onFilter({ ...filter, campaignId: e.target.value || undefined })} className="w-48" aria-label={tr('الحملة', 'Campaign')}>
              <option value="">{tr('كل الحملات', 'All campaigns')}</option>
              {campaigns.map((c) => <option key={c.id} value={c.id}>{name(c)}</option>)}
            </Select>
          </div>
        }
        toolbarEnd={
        can('marketing.edit') &&
        <Button
          onClick={() => {
            setEditing(undefined);
            setOpen(true);
          }}>
              <PlusIcon />
              {tr('عميل محتمل جديد', 'New lead')}
            </Button>

        }
        empty={{ title: tr('لا يوجد عملاء محتملون', 'No leads'), description: tr('غيّر الفلاتر أو أضف عميلاً محتملاً جديداً.', 'Change the filters or add a new lead.') }} />
      <LeadDialog open={open} onClose={() => setOpen(false)} lead={editing} campaigns={campaigns} services={services} users={users} />
    </>);
}

const blank = (userId: string, branchId: BranchId): Omit<Lead, 'id'> => ({
  code: '',
  name: '',
  mobile: '',
  source: 'whatsapp',
  estimatedValue: 0,
  stage: 'new',
  assignedUserId: userId,
  branchId,
  createdAt: todayIso(),
  notes: []
});

export function LeadDialog({
  open,
  onClose,
  lead,
  campaigns,
  services,
  users,
  preset
}: {open: boolean;onClose: () => void;lead?: Lead;campaigns: Campaign[];services: ServiceCatalogItem[];users: User[];preset?: Partial<Lead>;}) {
  const { t, tr, lang, name } = useI18n();
  const { user, can } = usePermissions();
  const create = leadHooks.useCreate();
  const update = leadHooks.useUpdate();
  const createCustomer = customerHooks.useCreate();
  const [f, setF] = useState(() => blank(user?.id ?? '', user?.branchId ?? 'deira'));
  const [note, setNote] = useState('');
  const editable = can('marketing.edit');

  useEffect(() => {
    if (!open) return;
    // Ignore preset keys left undefined so they don't wipe the defaults.
    const given = Object.fromEntries(Object.entries(preset ?? {}).filter(([, v]) => v !== undefined)) as Partial<Lead>;
    setF(lead ? { ...lead } : { ...blank(user?.id ?? '', user?.branchId ?? 'deira'), ...given });
    setNote('');
  }, [open, lead, preset, user]);

  const set = <K extends keyof Omit<Lead, 'id'>,>(k: K, v: Omit<Lead, 'id'>[K]) => setF((p) => ({ ...p, [k]: v }));
  const setStage = (stage: LeadStage) =>
  setF((p) => ({
    ...p,
    stage,
    lastContactAt: stage !== 'new' && !p.lastContactAt ? todayIso() : p.lastContactAt,
    closedAt: stage === 'won' || stage === 'lost' ? p.closedAt ?? todayIso() : undefined,
    wonValue: stage === 'won' ? p.wonValue ?? p.estimatedValue : undefined,
    lostReason: stage === 'lost' ? p.lostReason ?? 'no_response' : undefined
  }));

  const payload = () => {
    const notes = note.trim() ? [{ id: uid('note'), body: note.trim(), authorId: user?.id ?? '', createdAt: nowIso(), channel: 'note' as const }, ...f.notes] : f.notes;
    return { ...f, name: f.name.trim(), mobile: f.mobile.trim(), notes, lastContactAt: note.trim() ? todayIso() : f.lastContactAt };
  };

  const save = () => {
    if (!f.name.trim()) return toast.error(tr('الاسم مطلوب', 'Name is required'));
    if (!f.mobile.trim()) return toast.error(tr('رقم الجوال مطلوب', 'Mobile is required'));
    const opts = {
      onSuccess: () => {
        toast.success(t('common.saved'));
        onClose();
      },
      onError: (e: unknown) => toast.error(errorMessage(e, lang))
    };
    if (lead) update.mutate({ id: lead.id, patch: payload() }, opts);else create.mutate(payload(), opts);
  };

  /** Creates the customer record and links it to the lead. */
  const convert = () => {
    if (!lead) return;
    createCustomer.mutate(
      {
        code: '',
        type: 'individual',
        nameAr: f.name.trim(),
        nameEn: f.name.trim(),
        mobile: f.mobile.trim(),
        email: f.email ?? '',
        nationality: '',
        address: '',
        status: 'active',
        assignedUserId: f.assignedUserId,
        branchId: f.branchId,
        createdAt: todayIso(),
        notes: []
      },
      {
        onSuccess: (c) =>
        update.mutate(
          { id: lead.id, patch: { ...payload(), stage: 'won', closedAt: f.closedAt ?? todayIso(), wonValue: f.wonValue ?? f.estimatedValue, convertedCustomerId: c.id } },
          {
            onSuccess: () => {
              toast.success(tr(`تمت إضافة ${c.nameEn} إلى العملاء`, `${c.nameEn} added to customers`));
              onClose();
            }
          }
        ),
        onError: (e: unknown) => toast.error(errorMessage(e, lang))
      }
    );
  };

  const busy = create.isPending || update.isPending || createCustomer.isPending;
  return (
    <Dialog
      open={open}
      onClose={onClose}
      size="lg"
      title={lead ? `${lead.code} — ${lead.name}` : tr('عميل محتمل جديد', 'New lead')}
      footer={
      <>
          {lead && editable && f.stage === 'won' && !lead.convertedCustomerId &&
        <Button variant="outline" onClick={convert} loading={createCustomer.isPending} className="me-auto">
              <UserCheckIcon />
              {tr('أضفه إلى العملاء', 'Add to customers')}
            </Button>
        }
          <Button variant="outline" onClick={onClose}>{t('common.cancel')}</Button>
          {editable && <Button onClick={save} loading={busy}>{t('common.save')}</Button>}
        </>
      }>
      <fieldset disabled={!editable} className="grid gap-4 sm:grid-cols-2">
        <Field label={t('common.name')} required><Input value={f.name} onChange={(e) => set('name', e.target.value)} /></Field>
        <Field label={t('common.mobile')} required><Input dir="ltr" value={f.mobile} onChange={(e) => set('mobile', e.target.value)} placeholder="+971 5X XXX XXXX" /></Field>
        <Field label={t('common.email')}><Input dir="ltr" value={f.email ?? ''} onChange={(e) => set('email', e.target.value || undefined)} /></Field>
        <Field label={tr('المصدر', 'Source')}>
          <Select value={f.source} onChange={(e) => set('source', e.target.value as LeadSource)}>
            {LEAD_SOURCES.map((s) => <option key={s} value={s}>{t(`mkt.src.${s}`)}</option>)}
          </Select>
        </Field>
        <Field label={tr('الحملة', 'Campaign')}>
          <Select value={f.campaignId ?? ''} onChange={(e) => set('campaignId', e.target.value || undefined)}>
            <option value="">{tr('بدون حملة', 'Organic (no campaign)')}</option>
            {campaigns.map((c) => <option key={c.id} value={c.id}>{name(c)}</option>)}
          </Select>
        </Field>
        <Field label={tr('الخدمة المطلوبة', 'Interested in')}>
          <Select value={f.serviceId ?? ''} onChange={(e) => {
            const s = services.find((x) => x.id === e.target.value);
            setF((p) => ({ ...p, serviceId: e.target.value || undefined, estimatedValue: p.estimatedValue || s?.serviceFee || 0 }));
          }}>
            <option value="">—</option>
            {services.map((s) => <option key={s.id} value={s.id}>{name(s)}</option>)}
          </Select>
        </Field>
        <Field label={tr('القيمة المتوقعة (أتعاب المكتب)', 'Expected value (office fees)')}><Input type="number" min={0} dir="ltr" value={f.estimatedValue} onChange={(e) => set('estimatedValue', Number(e.target.value) || 0)} /></Field>
        <Field label={tr('المسؤول عن المتابعة', 'Owner')}>
          <Select value={f.assignedUserId} onChange={(e) => set('assignedUserId', e.target.value)}>
            {users.filter((u) => u.active).map((u) => <option key={u.id} value={u.id}>{name(u)}</option>)}
          </Select>
        </Field>
        <Field label={t('common.status')}>
          <Select value={f.stage} onChange={(e) => setStage(e.target.value as LeadStage)}>
            {LEAD_STAGES.map((s) => <option key={s} value={s}>{t(`mkt.stage.${s}`)}</option>)}
          </Select>
        </Field>
        {f.stage === 'won' &&
        <Field label={tr('الإيراد الفعلي', 'Actual revenue')}><Input type="number" min={0} dir="ltr" value={f.wonValue ?? 0} onChange={(e) => set('wonValue', Number(e.target.value) || 0)} /></Field>
        }
        {f.stage === 'lost' &&
        <Field label={tr('سبب الخسارة', 'Why was it lost?')}>
            <Select value={f.lostReason ?? 'other'} onChange={(e) => set('lostReason', e.target.value as LostReason)}>
              {LOST_REASONS.map((r) => <option key={r} value={r}>{t(`mkt.lost.${r}`)}</option>)}
            </Select>
          </Field>
        }
        {OPEN_STAGES.includes(f.stage) && <div className="hidden sm:block" />}
        <Field label={tr('ملاحظة متابعة (تُسجَّل كتواصل اليوم)', "Follow-up note (logged as today's contact)")} className="sm:col-span-2">
          <Textarea rows={2} value={note} onChange={(e) => setNote(e.target.value)} placeholder={tr('مثال: اتصلت به وطلب عرض سعر', 'e.g. Called — asked for a quote')} />
        </Field>
      </fieldset>
      {lead && lead.notes.length > 0 &&
      <ul className="mt-4 space-y-2 border-t border-line pt-3">
          {lead.notes.map((n) =>
        <li key={n.id} className="text-xs">
              <span className="text-ink">{n.body}</span>
              <span className="ms-2 text-muted">{name(users.find((u) => u.id === n.authorId))} · {n.createdAt.slice(0, 10)}</span>
            </li>
        )}
        </ul>
      }
      {lead?.convertedCustomerId && <p className="mt-3 text-xs text-success">{tr('✓ تمت إضافته إلى العملاء', '✓ Added to customers')}</p>}
    </Dialog>);
}
