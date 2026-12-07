import { useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { PageHeader } from '../../components/ui/PageHeader';
import { Tabs } from '../../components/ui/Tabs';
import { Select } from '../../components/ui/Input';
import { PageSkeleton, ErrorState } from '../../components/ui/Feedback';
import { MarketingOverview } from '../../components/marketing/MarketingOverview';
import { LeadsTab, type LeadFilter } from '../../components/marketing/LeadsTab';
import { CampaignsTab } from '../../components/marketing/CampaignsTab';
import { RenewalsTab } from '../../components/marketing/RenewalsTab';
import { campaignHooks, catalogHooks, companyHooks, customerHooks, employeeHooks, leadHooks, useActivity, userHooks } from '../../hooks/useApi';
import { useI18n } from '../../hooks/useI18n';
import { dateFromToday } from '../../utils/dates';
import { inRange, isOpen, needsFollowUp } from '../../utils/marketing';

type Tab = 'overview' | 'leads' | 'campaigns' | 'renewals';
const TABS: Tab[] = ['overview', 'leads', 'campaigns', 'renewals'];
/** Reporting window for the overview, in days (0 = all time). */
const WINDOWS = [30, 90, 180, 365, 0];

export function Marketing() {
  const { t, tr } = useI18n();
  const params = useParams();
  const navigate = useNavigate();
  const tab: Tab = TABS.includes(params.tab as Tab) ? params.tab as Tab : 'overview';
  const go = (next: Tab) => navigate(next === 'overview' ? '/marketing' : `/marketing/${next}`);

  const leads = leadHooks.useList();
  const campaigns = campaignHooks.useList();
  const users = userHooks.useList();
  const services = catalogHooks.useList();
  const activity = useActivity();
  // CRM records feed the renewal-targeting tab.
  const employees = employeeHooks.useList();
  const companies = companyHooks.useList();
  const customers = customerHooks.useList();

  const [windowDays, setWindowDays] = useState(90);
  const [filter, setFilter] = useState<LeadFilter>({});

  const from = windowDays ? dateFromToday(-windowDays) : undefined;
  const inWindow = useMemo(() => (leads.data ?? []).filter((l) => inRange(l.createdAt, from)), [leads.data, from]);
  // A campaign belongs to the window if it ran at any point inside it.
  const campaignsInWindow = useMemo(() => (campaigns.data ?? []).filter((c) => !from || c.endDate >= from), [campaigns.data, from]);
  const allLeads = leads.data ?? [];
  const followUp = useMemo(() => needsFollowUp(allLeads).length, [allLeads]);

  if (leads.isLoading || campaigns.isLoading) return <PageSkeleton />;
  if (leads.isError || campaigns.isError) return <ErrorState onRetry={() => {leads.refetch();campaigns.refetch();}} />;

  const showLeads = (f: LeadFilter = {}) => {
    setFilter(f);
    go('leads');
  };

  return (
    <div>
      <PageHeader
        title={t('nav.marketing')}
        description={tr('العملاء المحتملون، الحملات، فرص التجديد — وماذا نجح فعلاً وماذا لم ينجح.', 'Leads, campaigns and renewal opportunities — and what actually worked.')}
        crumbs={[{ label: t('nav.marketing') }]}
        actions={
        tab === 'overview' &&
        <Select value={windowDays} onChange={(e) => setWindowDays(Number(e.target.value))} className="w-44" aria-label={tr('الفترة', 'Period')}>
              {WINDOWS.map((d) => <option key={d} value={d}>{d ? tr(`آخر ${d} يوماً`, `Last ${d} days`) : tr('كل الوقت', 'All time')}</option>)}
            </Select>

        } />

      <Tabs
        className="mb-5"
        value={tab}
        onChange={(id) => go(id as Tab)}
        tabs={[
        { id: 'overview', label: tr('نظرة عامة والنتائج', 'Overview & results') },
        { id: 'leads', label: tr('العملاء المحتملون', 'Leads'), count: allLeads.filter(isOpen).length },
        { id: 'campaigns', label: tr('الحملات', 'Campaigns'), count: (campaigns.data ?? []).filter((c) => c.status === 'active').length },
        { id: 'renewals', label: tr('فرص التجديد', 'Renewal targeting') }]
        } />

      {tab === 'overview' &&
      <>
          {followUp > 0 &&
        <button type="button" onClick={() => showLeads({ stage: 'open' })} className="mb-4 w-full rounded-lg border border-warning/30 bg-warning-soft px-4 py-2.5 text-start text-sm text-warning hover:bg-warning-soft/70">
              {tr(`⚠ ${followUp} عميل محتمل لم يتواصل معهم أحد منذ أكثر من يومين — اضغط لعرضهم.`, `⚠ ${followUp} leads haven't been contacted for over 2 days — click to see them.`)}
            </button>
        }
          <MarketingOverview
          leads={inWindow}
          campaigns={campaignsInWindow}
          users={users.data ?? []}
          activity={activity.data ?? []}
          onOpenCampaigns={() => go('campaigns')}
          onOpenLeads={(f) => showLeads(f ?? {})} />
        </>
      }
      {tab === 'leads' &&
      <LeadsTab leads={allLeads} campaigns={campaigns.data ?? []} services={services.data ?? []} users={users.data ?? []} isLoading={leads.isLoading} filter={filter} onFilter={setFilter} />
      }
      {tab === 'campaigns' && <CampaignsTab campaigns={campaigns.data ?? []} leads={allLeads} users={users.data ?? []} onShowLeads={(id) => showLeads({ campaignId: id })} />}
      {tab === 'renewals' &&
      <RenewalsTab
        employees={employees.data ?? []}
        companies={companies.data ?? []}
        customers={customers.data ?? []}
        leads={allLeads}
        campaigns={campaigns.data ?? []}
        services={services.data ?? []}
        users={users.data ?? []}
        isLoading={employees.isLoading || companies.isLoading || customers.isLoading} />
      }
    </div>);
}
