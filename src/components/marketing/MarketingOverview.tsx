import { useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import {
  AlertTriangleIcon,
  BadgePercentIcon,
  CoinsIcon,
  HandshakeIcon,
  LightbulbIcon,
  MegaphoneIcon,
  ThumbsDownIcon,
  ThumbsUpIcon,
  TrendingUpIcon,
  UsersRoundIcon,
  WalletIcon } from
'lucide-react';
import { Panel } from '../ui/Panel';
import { Avatar, Money } from '../ui/Display';
import { EmptyState } from '../ui/Feedback';
import { StatCard } from '../shared/StatCard';
import { Pct, VerdictBadge } from './MarketingBadges';
import { useI18n } from '../../hooks/useI18n';
import { chartColors } from '../../utils/chartColors';
import { cn } from '../../utils/cn';
import {
  bySource,
  byTeam,
  campaignResult,
  funnel,
  insights,
  lostReasons,
  outcome,
  weeklyTrend,
  type Insight } from
'../../utils/marketing';
import type { Campaign, Lead } from '../../types/marketing';
import type { User } from '../../types/system';
import type { ActivityEntry } from '../../types/system';

const tooltipStyle = { borderRadius: 8, borderColor: chartColors.grid, fontSize: 12 };

export function MarketingOverview({
  leads,
  campaigns,
  users,
  activity,
  onOpenCampaigns,
  onOpenLeads
}: {leads: Lead[];campaigns: Campaign[];users: User[];activity: ActivityEntry[];onOpenCampaigns: () => void;onOpenLeads: (filter?: {stage?: string;source?: string;}) => void;}) {
  const { t, tr, money, name, relative, date } = useI18n();

  const o = useMemo(() => outcome(leads), [leads]);
  // Spend counts campaigns that ran (at least partly) in the same window as the leads shown.
  const spent = useMemo(() => campaigns.reduce((s, c) => s + c.spent, 0), [campaigns]);
  const roi = spent > 0 ? (o.revenue - spent) / spent : null;
  const results = useMemo(() => campaigns.map((c) => campaignResult(c, leads)).sort((a, b) => (b.roi ?? -99) - (a.roi ?? -99)), [campaigns, leads]);
  const sources = useMemo(() => bySource(leads, campaigns), [leads, campaigns]);
  const steps = useMemo(() => funnel(leads), [leads]);
  const reasons = useMemo(() => lostReasons(leads), [leads]);
  const team = useMemo(() => byTeam(leads), [leads]);
  const trend = useMemo(() => weeklyTrend(leads).map((w) => ({ ...w, label: date(w.to, 'd MMM') })), [leads, date]);
  const tips = useMemo(() => insights(leads, campaigns), [leads, campaigns]);
  const userName = (id: string) => name(users.find((u) => u.id === id));
  const feed = activity.filter((a) => a.entityType === 'lead' || a.entityType === 'campaign').slice(0, 8);

  if (!leads.length && !campaigns.length) {
    return <EmptyState title={tr('لا توجد بيانات تسويق بعد', 'No marketing data yet')} description={tr('أضف حملة أو عميلاً محتملاً لتبدأ القياس.', 'Add a campaign or a lead to start measuring.')} />;
  }

  return (
    <div className="space-y-5">
      {/* Headline numbers */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard kind="count" icon={UsersRoundIcon} label={tr('عملاء محتملون', 'Leads')} value={o.leads} hint={tr(`${o.open} ما زالوا قيد المتابعة`, `${o.open} still in progress`)} onClick={() => onOpenLeads()} />
        <StatCard kind="count" icon={HandshakeIcon} tone="success" label={tr('أصبحوا عملاء', 'Became customers')} value={o.won} hint={<>{tr('نسبة التحويل', 'Conversion')} <Pct value={o.conversion} /></>} onClick={() => onOpenLeads({ stage: 'won' })} />
        <StatCard icon={CoinsIcon} tone="primary" label={tr('إيراد من التسويق', 'Revenue from marketing')} value={o.revenue} hint={tr('أتعاب الخدمات من العملاء الذين تم كسبهم', 'Office fees from won leads')} />
        <StatCard
          icon={WalletIcon}
          tone={roi === null ? 'default' : roi >= 0 ? 'success' : 'danger'}
          label={tr('المصروف على الحملات', 'Spent on campaigns')}
          value={spent}
          hint={<>{tr('العائد على الإنفاق', 'Return on spend')} <Pct value={roi} className={cn('font-semibold', roi !== null && roi < 0 ? 'text-danger' : 'text-success')} /></>}
          onClick={onOpenCampaigns} />
      </div>

      {/* What worked / what didn't */}
      {tips.length > 0 &&
      <Panel title={<span className="flex items-center gap-2"><LightbulbIcon className="h-4 w-4 text-gold-dark" />{tr('ماذا نجح وماذا لم ينجح', "What worked and what didn't")}</span>} description={tr('استنتاجات تلقائية من الأرقام الفعلية — تتحدث مع كل تحديث.', 'Automatic conclusions from the real numbers — updated live.')}>
          <ul className="grid gap-3 md:grid-cols-2">
            {tips.map((tip, i) => <InsightCard key={i} tip={tip} />)}
          </ul>
        </Panel>
      }

      {/* Campaign leaderboard */}
      <Panel title={<span className="flex items-center gap-2"><MegaphoneIcon className="h-4 w-4 text-muted" />{tr('ترتيب الحملات حسب العائد', 'Campaigns ranked by return')}</span>} description={tr('العائد = (الإيراد − المصروف) ÷ المصروف. "ناجحة" = ضاعفت ما صُرف عليها على الأقل.', 'Return = (revenue − spent) ÷ spent. "Winning" = at least doubled its cost.')} flush actions={<button type="button" onClick={onOpenCampaigns} className="text-xs font-medium text-primary hover:underline">{tr('كل الحملات', 'All campaigns')}</button>}>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead>
              <tr className="border-y border-line bg-subtle/60 text-xs text-muted">
                <th className="px-5 py-2 text-start font-medium">{tr('الحملة', 'Campaign')}</th>
                <th className="px-3 py-2 text-end font-medium">{tr('المصروف', 'Spent')}</th>
                <th className="px-3 py-2 text-end font-medium">{tr('عملاء محتملون', 'Leads')}</th>
                <th className="px-3 py-2 text-end font-medium">{tr('أصبحوا عملاء', 'Won')}</th>
                <th className="px-3 py-2 text-end font-medium">{tr('تكلفة العميل', 'Cost / customer')}</th>
                <th className="px-3 py-2 text-end font-medium">{tr('الإيراد', 'Revenue')}</th>
                <th className="px-3 py-2 text-end font-medium">{tr('العائد', 'Return')}</th>
                <th className="px-5 py-2 text-start font-medium">{tr('النتيجة', 'Result')}</th>
              </tr>
            </thead>
            <tbody>
              {results.map((r) =>
              <tr key={r.campaign.id} className="border-b border-line last:border-0">
                  <td className="px-5 py-2.5">
                    <span className="block font-medium text-ink">{name(r.campaign)}</span>
                    <span className="text-xs text-muted">{t(`mkt.ch.${r.campaign.channel}`)}</span>
                  </td>
                  <td className="px-3 py-2.5 text-end"><Money value={r.campaign.spent} /></td>
                  <td className="num px-3 py-2.5 text-end">{r.leads}</td>
                  <td className="num px-3 py-2.5 text-end">{r.won}</td>
                  <td className="px-3 py-2.5 text-end">{r.cac === null ? <span className="text-muted">—</span> : <Money value={r.cac} />}</td>
                  <td className="px-3 py-2.5 text-end"><Money value={r.revenue} /></td>
                  <td className="px-3 py-2.5 text-end"><Pct value={r.roi} className={cn('font-semibold', r.roi !== null && (r.roi < 0 ? 'text-danger' : 'text-success'))} /></td>
                  <td className="px-5 py-2.5"><VerdictBadge verdict={r.verdict} /></td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Panel>

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Sources */}
        <Panel title={tr('من أين يأتي العملاء؟', 'Where do customers come from?')} description={tr('عدد العملاء المحتملين ومن أصبح منهم عميلاً، حسب المصدر.', 'Leads and how many became customers, by source.')}>
          <div className="h-64" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={sources.map((s) => ({ ...s, label: t(`mkt.src.${s.source}`) }))} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={chartColors.grid} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: chartColors.muted }} axisLine={false} tickLine={false} interval={0} angle={-20} textAnchor="end" height={48} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: chartColors.muted }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(14,23,38,0.04)' }} />
                <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="leads" name={tr('عملاء محتملون', 'Leads')} fill={chartColors.primarySoft} radius={[3, 3, 0, 0]} maxBarSize={26} />
                <Bar dataKey="won" name={tr('أصبحوا عملاء', 'Won')} fill={chartColors.primary} radius={[3, 3, 0, 0]} maxBarSize={26} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <ul className="mt-3 divide-y divide-line text-sm">
            {sources.map((s) =>
            <li key={s.source}>
                <button type="button" onClick={() => onOpenLeads({ source: s.source })} className="flex w-full items-center justify-between gap-3 py-2 text-start hover:bg-subtle/50">
                  <span className="font-medium">{t(`mkt.src.${s.source}`)}</span>
                  <span className="flex items-center gap-4 text-xs text-muted">
                    <span>{tr('تحويل', 'Conv.')} <Pct value={s.conversion} className="font-semibold text-ink" /></span>
                    <Money value={s.revenue} className="w-24 text-end font-semibold text-ink" />
                  </span>
                </button>
              </li>
            )}
          </ul>
        </Panel>

        {/* Funnel + lost reasons */}
        <div className="space-y-5">
          <Panel title={tr('رحلة العميل المحتمل', 'Lead funnel')} description={tr('أين نخسر الناس في الطريق؟', 'Where do we lose people along the way?')}>
            <ol className="space-y-2">
              {steps.map((s, i) => {
                const pct = steps[0].count ? s.count / steps[0].count : 0;
                const drop = i > 0 && steps[i - 1].count ? 1 - s.count / steps[i - 1].count : null;
                return (
                  <li key={s.stage}>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="font-medium text-ink">{t(`mkt.stage.${s.stage}`)}</span>
                      <span className="flex items-center gap-2 text-muted">
                        {drop !== null && drop > 0 && <span className="text-danger">−<Pct value={drop} className="text-danger" /></span>}
                        <span className="num font-semibold text-ink">{s.count}</span>
                      </span>
                    </div>
                    <div className="h-2.5 overflow-hidden rounded-full bg-subtle">
                      <div className={cn('h-full rounded-full', s.stage === 'won' ? 'bg-success' : 'bg-primary')} style={{ width: `${Math.max(2, pct * 100)}%` }} />
                    </div>
                  </li>);
              })}
            </ol>
          </Panel>
          <Panel title={<span className="flex items-center gap-2"><ThumbsDownIcon className="h-4 w-4 text-danger" />{tr('لماذا نخسر العملاء؟', 'Why do we lose leads?')}</span>}>
            {reasons.length ?
            <ul className="space-y-2">
                {reasons.map((r) => {
                const total = reasons.reduce((s, x) => s + x.count, 0);
                return (
                  <li key={r.reason} className="flex items-center gap-3 text-sm">
                      <span className="w-36 shrink-0 truncate">{t(`mkt.lost.${r.reason}`)}</span>
                      <span className="h-2 flex-1 overflow-hidden rounded-full bg-subtle"><span className="block h-full rounded-full bg-danger/70" style={{ width: `${r.count / total * 100}%` }} /></span>
                      <span className="num w-8 text-end text-xs font-semibold">{r.count}</span>
                    </li>);
              })}
              </ul> :
            <p className="text-sm text-muted">{tr('لا توجد حالات خسارة في هذه الفترة.', 'No lost leads in this period.')}</p>
            }
          </Panel>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-5">
        {/* Weekly trend */}
        <Panel className="lg:col-span-3" title={<span className="flex items-center gap-2"><TrendingUpIcon className="h-4 w-4 text-muted" />{tr('العملاء المحتملون أسبوعياً', 'Leads per week')}</span>} description={tr('آخر 12 أسبوعاً — هل التسويق يتحسن؟', 'Last 12 weeks — is marketing improving?')}>
          <div className="h-56" dir="ltr">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trend} margin={{ top: 8, right: 8, left: 0, bottom: 0 }} barGap={2}>
                <CartesianGrid vertical={false} stroke={chartColors.grid} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: chartColors.muted }} axisLine={false} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: chartColors.muted }} axisLine={false} tickLine={false} width={28} />
                <Tooltip contentStyle={tooltipStyle} cursor={{ fill: 'rgba(14,23,38,0.04)' }} />
                <Legend iconType="square" iconSize={10} wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="leads" name={tr('عملاء محتملون', 'Leads')} fill={chartColors.primarySoft} radius={[3, 3, 0, 0]} maxBarSize={22} />
                <Bar dataKey="won" name={tr('أصبحوا عملاء', 'Won')} fill="#C9A24B" radius={[3, 3, 0, 0]} maxBarSize={22} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        {/* Team */}
        <Panel className="lg:col-span-2" title={tr('أداء الفريق في المتابعة', 'Team follow-up performance')} description={tr('من يحوّل العملاء المحتملين؟ ومن يرد بسرعة؟', 'Who converts leads, and who replies fast?')} flush>
          <ul className="divide-y divide-line">
            {team.map((m) =>
            <li key={m.userId} className="flex items-center gap-3 px-5 py-2.5">
                <Avatar name={userName(m.userId)} className="h-8 w-8 text-[11px]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{userName(m.userId)}</span>
                  <span className="block text-[11px] text-muted">
                    {tr(`${m.leads} محتمل · ${m.won} عميل`, `${m.leads} leads · ${m.won} won`)}
                    {m.avgResponseDays !== null && <> · {tr(`يرد خلال ${m.avgResponseDays} يوم`, `replies in ${m.avgResponseDays}d`)}</>}
                    {m.untouched > 0 && <span className="text-warning"> · {tr(`${m.untouched} بلا تواصل`, `${m.untouched} untouched`)}</span>}
                  </span>
                </span>
                <span className="text-end">
                  <Pct value={m.conversion} className="block text-sm font-semibold" />
                  <Money value={m.revenue} className="text-[11px] text-muted" />
                </span>
              </li>
            )}
          </ul>
        </Panel>
      </div>

      {/* What the marketing team did */}
      <Panel title={<span className="flex items-center gap-2"><BadgePercentIcon className="h-4 w-4 text-muted" />{tr('ماذا يفعل فريق التسويق؟', 'What is the marketing team doing?')}</span>} description={tr('آخر التحديثات على الحملات والعملاء المحتملين.', 'Latest updates to campaigns and leads.')}>
        {feed.length ?
        <ul className="space-y-2.5">
            {feed.map((a) =>
          <li key={a.id} className="flex items-start gap-3 text-sm">
                <span className={cn('mt-1.5 h-2 w-2 shrink-0 rounded-full', a.entityType === 'campaign' ? 'bg-gold' : 'bg-primary')} />
                <span className="min-w-0 flex-1">
                  <span className="text-ink">{tr(a.message.ar, a.message.en)}</span>
                  <span className="block text-[11px] text-muted">{userName(a.userId)} · {relative(a.at)}</span>
                </span>
              </li>
          )}
          </ul> :
        <p className="text-sm text-muted">{tr('لا توجد تحديثات بعد. كل إضافة أو تعديل لحملة أو عميل محتمل يظهر هنا.', 'No updates yet. Every campaign or lead you add or change shows up here.')}</p>
        }
      </Panel>
    </div>);

  function InsightCard({ tip }: {tip: Insight;}) {
    const good = tip.kind === 'best_source' || tip.kind === 'best_campaign' || tip.kind === 'cheapest_customers';
    const warn = tip.kind === 'follow_up';
    const Icon = good ? ThumbsUpIcon : warn ? AlertTriangleIcon : ThumbsDownIcon;
    let title = '';
    let body = '';
    switch (tip.kind) {
      case 'best_source':
        title = tr(`أفضل مصدر: ${t(`mkt.src.${tip.source}`)}`, `Best source: ${t(`mkt.src.${tip.source}`)}`);
        body = tr(`${Math.round(tip.conversion * 100)}% من عملائه المحتملين أصبحوا عملاء، وجلب ${money(tip.revenue)}. ركّز عليه أكثر.`, `${Math.round(tip.conversion * 100)}% of its leads became customers, bringing ${money(tip.revenue)}. Invest more here.`);
        break;
      case 'worst_source':
        title = tr(`أضعف مصدر: ${t(`mkt.src.${tip.source}`)}`, `Weakest source: ${t(`mkt.src.${tip.source}`)}`);
        body = tr(`${tip.leads} عميل محتمل لكن ${Math.round(tip.conversion * 100)}% فقط تحولوا. راجع الرسالة أو الجمهور.`, `${tip.leads} leads but only ${Math.round(tip.conversion * 100)}% converted. Review the message or the audience.`);
        break;
      case 'best_campaign':
        title = tr(`أنجح حملة: ${name(tip.result.campaign)}`, `Best campaign: ${name(tip.result.campaign)}`);
        body = tr(`صُرف ${money(tip.result.campaign.spent)} وجلبت ${money(tip.result.revenue)} — عائد ${Math.round((tip.result.roi ?? 0) * 100)}%. كرّرها.`, `Spent ${money(tip.result.campaign.spent)}, brought ${money(tip.result.revenue)} — ${Math.round((tip.result.roi ?? 0) * 100)}% return. Repeat it.`);
        break;
      case 'losing_campaign':
        title = tr(`حملة خاسرة: ${name(tip.result.campaign)}`, `Losing campaign: ${name(tip.result.campaign)}`);
        body = tr(`صُرف ${money(tip.result.campaign.spent)} ولم تجلب إلا ${money(tip.result.revenue)}. أوقفها أو غيّر القناة.`, `Spent ${money(tip.result.campaign.spent)} but brought only ${money(tip.result.revenue)}. Stop it or change the channel.`);
        break;
      case 'cheapest_customers':
        title = tr(`أرخص تكلفة للعميل: ${name(tip.result.campaign)}`, `Cheapest customers: ${name(tip.result.campaign)}`);
        body = tr(`كل عميل كلّف ${money(tip.result.cac ?? 0)} فقط.`, `Each customer cost only ${money(tip.result.cac ?? 0)}.`);
        break;
      case 'top_lost_reason':
        title = tr(`أكثر سبب للخسارة: ${t(`mkt.lost.${tip.reason}`)}`, `Top reason we lose: ${t(`mkt.lost.${tip.reason}`)}`);
        body = tr(`${tip.count} حالة (${Math.round(tip.share * 100)}% من الخسائر).`, `${tip.count} leads (${Math.round(tip.share * 100)}% of losses).`);
        break;
      case 'follow_up':
        title = tr(`${tip.count} عميل محتمل بانتظار المتابعة`, `${tip.count} leads waiting for follow-up`);
        body = tr('لم يتواصل معهم أحد منذ أكثر من يومين — قد نخسرهم.', 'Nobody contacted them for over 2 days — we may lose them.');
        break;
    }
    return (
      <li className={cn('flex gap-3 rounded-lg border p-3', good ? 'border-success/25 bg-success-soft/60' : warn ? 'border-warning/30 bg-warning-soft/60' : 'border-danger/20 bg-danger-soft/60')}>
        <Icon className={cn('mt-0.5 h-4 w-4 shrink-0', good ? 'text-success' : warn ? 'text-warning' : 'text-danger')} />
        <span className="min-w-0">
          <span className="block text-sm font-semibold text-ink">{title}</span>
          <span className="mt-0.5 block text-xs leading-relaxed text-ink-2">{body}</span>
          {tip.kind === 'follow_up' && <button type="button" onClick={() => onOpenLeads({ stage: 'open' })} className="mt-1 text-xs font-medium text-primary hover:underline">{tr('اعرضهم', 'Show them')}</button>}
        </span>
      </li>);
  }
}
