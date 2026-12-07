import { useMemo, useState } from 'react';
import { CheckIcon, MessageCircleIcon, UserPlusIcon } from 'lucide-react';
import { Button } from '../ui/Button';
import { Select } from '../ui/Input';
import { DaysLeft, Ltr, Money } from '../ui/Display';
import { StatCard } from '../shared/StatCard';
import { DataTable, type Column } from '../tables/DataTable';
import { LeadDialog } from './LeadsTab';
import { useI18n } from '../../hooks/useI18n';
import { usePermissions } from '../../hooks/usePermissions';
import { renewalTargets, whatsappLink, type RenewalKind, type RenewalTarget } from '../../utils/marketing';
import type { Campaign, Lead } from '../../types/marketing';
import type { Company, Customer, Employee } from '../../types/crm';
import type { ServiceCatalogItem } from '../../types/catalog';
import type { User } from '../../types/system';

const KINDS: RenewalKind[] = ['residence', 'emirates_id', 'license', 'passport'];

/** Ready-made audiences: customers to contact because a document of theirs is about to expire. */
export function RenewalsTab({
  employees,
  companies,
  customers,
  leads,
  campaigns,
  services,
  users,
  isLoading
}: {employees: Employee[];companies: Company[];customers: Customer[];leads: Lead[];campaigns: Campaign[];services: ServiceCatalogItem[];users: User[];isLoading: boolean;}) {
  const { t, tr, name, date } = useI18n();
  const { can } = usePermissions();
  const [days, setDays] = useState(60);
  const [kind, setKind] = useState<'' | RenewalKind>('');
  const [preset, setPreset] = useState<Partial<Lead> | undefined>();

  const all = useMemo(() => renewalTargets(employees, companies, customers, days), [employees, companies, customers, days]);
  const rows = useMemo(() => all.filter((r) => !kind || r.kind === kind), [all, kind]);
  const customer = (id: string) => customers.find((c) => c.id === id);
  const service = (id: string) => services.find((s) => s.id === id);
  const digits = (m: string) => m.replace(/\D/g, '').slice(-9);
  /** Already being followed up as a lead for the same service? */
  const tracked = (r: RenewalTarget) => leads.find((l) => l.serviceId === r.serviceId && digits(l.mobile) === digits(r.mobile) && l.stage !== 'lost');
  const potential = rows.reduce((s, r) => s + (service(r.serviceId)?.serviceFee ?? 0), 0);
  const renewalCampaign = (k: RenewalKind) =>
  campaigns.find((c) => c.status === 'active' && c.audience === (k === 'license' ? 'expiring_license' : k === 'emirates_id' ? 'expiring_emirates_id' : 'expiring_residence'));

  const message = (r: RenewalTarget) => {
    const c = customer(r.customerId);
    const who = c ? name(c) : '';
    const what = t(`mkt.renew.${r.kind}`);
    const subject = tr(r.subjectAr, r.subjectEn);
    return r.daysLeft < 0 ?
    tr(`مرحباً ${who}، ${what} الخاصة بـ ${subject} انتهت بتاريخ ${date(r.expiry)}. نستطيع تجديدها لكم فوراً لتجنب الغرامات — الإبداع المتميز.`, `Hello ${who}, the ${what} for ${subject} expired on ${date(r.expiry)}. We can renew it right away to avoid fines — Al Ebdaa Al Motamayez.`) :
    tr(`مرحباً ${who}، ${what} الخاصة بـ ${subject} تنتهي بتاريخ ${date(r.expiry)} (بعد ${r.daysLeft} يوم). هل نبدأ التجديد لكم؟ — الإبداع المتميز.`, `Hello ${who}, the ${what} for ${subject} expires on ${date(r.expiry)} (in ${r.daysLeft} days). Shall we start the renewal? — Al Ebdaa Al Motamayez.`);
  };

  const columns: Column<RenewalTarget>[] = [
  { key: 'kind', header: tr('المستند', 'Document'), cell: (r) => <span className="font-medium">{t(`mkt.renew.${r.kind}`)}</span>, sortValue: (r) => r.kind },
  { key: 'subject', header: tr('صاحب المستند', 'Holder'), cell: (r) => tr(r.subjectAr, r.subjectEn), sortValue: (r) => r.subjectEn },
  { key: 'customer', header: tr('العميل', 'Customer'), cell: (r) => <span><span className="block">{name(customer(r.customerId))}</span><Ltr className="text-xs text-muted">{r.mobile}</Ltr></span> },
  { key: 'expiry', header: tr('ينتهي في', 'Expires'), cell: (r) => <span className="flex flex-col"><span className="text-xs">{date(r.expiry)}</span><DaysLeft days={r.daysLeft} /></span>, sortValue: (r) => r.daysLeft },
  { key: 'value', header: tr('أتعاب التجديد', 'Renewal fee'), cell: (r) => <Money value={service(r.serviceId)?.serviceFee ?? 0} />, align: 'end' },
  {
    key: 'actions',
    header: '',
    alwaysVisible: true,
    cell: (r) => {
      const lead = tracked(r);
      return (
        <span className="flex items-center justify-end gap-1.5">
            <a href={whatsappLink(r.mobile, message(r))} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-md bg-success-soft px-2.5 text-xs font-medium text-success hover:bg-success/15">
              <MessageCircleIcon className="h-3.5 w-3.5" />
              {tr('واتساب', 'WhatsApp')}
            </a>
            {lead ?
          <span className="inline-flex h-8 items-center gap-1 px-2 text-xs text-muted"><CheckIcon className="h-3.5 w-3.5 text-success" />{t(`mkt.stage.${lead.stage}`)}</span> :
          can('marketing.edit') &&
          <Button
            size="sm"
            variant="outline"
            className="h-8"
            onClick={() => {
              const c = customer(r.customerId);
              const s = service(r.serviceId);
              setPreset({
                name: c ? c.nameEn : r.subjectEn,
                mobile: r.mobile,
                email: c?.email || undefined,
                source: 'renewal',
                campaignId: renewalCampaign(r.kind)?.id,
                serviceId: r.serviceId,
                estimatedValue: s?.serviceFee ?? 0,
                assignedUserId: c?.assignedUserId,
                branchId: c?.branchId
              });
            }}>
                  <UserPlusIcon />
                  {tr('تابِعه', 'Follow up')}
                </Button>

          }
          </span>);
    }
  }];

  const count = (k: RenewalKind) => all.filter((r) => r.kind === k).length;
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {KINDS.map((k) => <StatCard key={k} kind="count" label={t(`mkt.renew.${k}`)} value={count(k)} tone={count(k) ? 'warning' : 'default'} onClick={() => setKind(kind === k ? '' : k)} hint={kind === k ? tr('مُفعَّل كفلتر — اضغط للإلغاء', 'Filtered — click to clear') : tr('اضغط لعرضها فقط', 'Click to show only these')} />)}
      </div>
      <p className="rounded-lg border border-gold/30 bg-gold-soft px-4 py-3 text-sm text-ink-2">
        {tr(`فرصة جاهزة: ${rows.length} مستند ينتهي خلال ${days} يوماً — أتعاب تجديد محتملة `, `Ready opportunity: ${rows.length} documents expire within ${days} days — potential renewal fees `)}
        <Money value={potential} className="font-semibold text-navy" />.
        {' '}{tr('راسلهم على واتساب برسالة جاهزة، أو اضغط "تابِعه" لإضافتهم كعملاء محتملين وقياس النتيجة.', 'Message them on WhatsApp with a ready text, or press "Follow up" to add them as leads and measure the result.')}
      </p>
      <DataTable
        tableId="renewal-targets"
        rows={rows}
        columns={columns}
        getRowId={(r) => r.key}
        searchText={(r) => `${r.subjectAr} ${r.subjectEn} ${name(customer(r.customerId))} ${r.mobile}`}
        isLoading={isLoading}
        exportName="renewal-targets"
        initialSort={{ key: 'expiry', dir: 'asc' }}
        toolbar={
        <div className="flex flex-wrap items-center gap-2">
            <Select value={days} onChange={(e) => setDays(Number(e.target.value))} className="w-40" aria-label={tr('الفترة', 'Window')}>
              {[30, 60, 90].map((d) => <option key={d} value={d}>{tr(`خلال ${d} يوماً`, `Within ${d} days`)}</option>)}
            </Select>
            <Select value={kind} onChange={(e) => setKind(e.target.value as RenewalKind | '')} className="w-40" aria-label={tr('المستند', 'Document')}>
              <option value="">{tr('كل المستندات', 'All documents')}</option>
              {KINDS.map((k) => <option key={k} value={k}>{t(`mkt.renew.${k}`)}</option>)}
            </Select>
          </div>
        }
        empty={{ title: tr('لا توجد مستندات تنتهي في هذه الفترة', 'Nothing expires in this window') }} />
      <LeadDialog open={Boolean(preset)} onClose={() => setPreset(undefined)} preset={preset} campaigns={campaigns} services={services} users={users} />
    </div>);
}
