import type { Campaign, Lead, LeadSource, LeadStage, LostReason } from '../types/marketing';
import type { Company, Customer, Employee } from '../types/crm';
import { daysUntil } from './dates';
import { round2 } from './finance';

export const LEAD_SOURCES: LeadSource[] = ['whatsapp', 'website', 'instagram', 'facebook', 'tiktok', 'google', 'referral', 'walk_in', 'phone', 'renewal'];
export const LEAD_STAGES: LeadStage[] = ['new', 'contacted', 'qualified', 'proposal', 'won', 'lost'];
export const OPEN_STAGES: LeadStage[] = ['new', 'contacted', 'qualified', 'proposal'];
export const LOST_REASONS: LostReason[] = ['price', 'no_response', 'competitor', 'not_eligible', 'postponed', 'other'];

/** Minimum decided (won + lost) leads before a conversion rate is trusted. */
export const MIN_DECIDED = 3;

export const isOpen = (l: Lead) => OPEN_STAGES.includes(l.stage);
const day = (iso?: string) => iso ? iso.slice(0, 10) : '';
export const inRange = (iso: string | undefined, from?: string, to?: string) => {
  const d = day(iso);
  return Boolean(d) && (!from || d >= from) && (!to || d <= to);
};

export interface Outcome {
  leads: number;
  won: number;
  lost: number;
  open: number;
  revenue: number;
  /** won / (won + lost), or null while too few leads are decided. */
  conversion: number | null;
}

export function outcome(leads: Lead[]): Outcome {
  const won = leads.filter((l) => l.stage === 'won');
  const lost = leads.filter((l) => l.stage === 'lost').length;
  const decided = won.length + lost;
  return {
    leads: leads.length,
    won: won.length,
    lost,
    open: leads.filter(isOpen).length,
    revenue: round2(won.reduce((s, l) => s + (l.wonValue ?? l.estimatedValue), 0)),
    conversion: decided >= MIN_DECIDED ? won.length / decided : null
  };
}

/* ───────────── Campaigns ───────────── */

/** What a campaign achieved, judged on money: did it bring back more than it cost? */
export type Verdict = 'winning' | 'ok' | 'losing' | 'too_early' | 'not_started';

export interface CampaignResult extends Outcome {
  campaign: Campaign;
  /** Cost per lead. */
  cpl: number | null;
  /** Cost per won customer. */
  cac: number | null;
  /** (revenue − spent) / spent. */
  roi: number | null;
  /** Replies or clicks per person reached. */
  responseRate: number | null;
  verdict: Verdict;
}

export function campaignResult(campaign: Campaign, allLeads: Lead[]): CampaignResult {
  const o = outcome(allLeads.filter((l) => l.campaignId === campaign.id));
  const spent = campaign.spent;
  const roi = spent > 0 ? (o.revenue - spent) / spent : null;
  let verdict: Verdict;
  if (campaign.status === 'draft' || spent === 0 && o.leads === 0) verdict = 'not_started';else
  if (o.won + o.lost < MIN_DECIDED) verdict = 'too_early';else
  if (roi === null) verdict = o.revenue > 0 ? 'winning' : 'ok';else
  verdict = roi >= 1 ? 'winning' : roi >= 0 ? 'ok' : 'losing';
  return {
    ...o,
    campaign,
    cpl: o.leads && spent ? round2(spent / o.leads) : null,
    cac: o.won && spent ? round2(spent / o.won) : null,
    roi,
    responseRate: campaign.reach ? campaign.responses / campaign.reach : null,
    verdict
  };
}

/* ───────────── Breakdowns ───────────── */

export interface SourceRow extends Outcome {
  source: LeadSource;
  /** Marketing spend attributed to this source through its campaigns. */
  spent: number;
}

export function bySource(leads: Lead[], campaigns: Campaign[]): SourceRow[] {
  return LEAD_SOURCES.map((source) => {
    const rows = leads.filter((l) => l.source === source);
    const ids = new Set(rows.map((l) => l.campaignId).filter(Boolean));
    const spent = round2(campaigns.filter((c) => ids.has(c.id)).reduce((s, c) => s + c.spent, 0));
    return { source, spent, ...outcome(rows) };
  }).filter((r) => r.leads > 0).sort((a, b) => b.revenue - a.revenue || b.leads - a.leads);
}

/** How many leads reached each step of the funnel (a won lead passed through every step). */
export function funnel(leads: Lead[]) {
  const reached = (stages: LeadStage[]) => leads.filter((l) => stages.includes(l.stage)).length;
  return [
  { stage: 'new' as const, count: leads.length },
  { stage: 'contacted' as const, count: leads.filter((l) => l.stage !== 'new').length },
  { stage: 'qualified' as const, count: reached(['qualified', 'proposal', 'won']) },
  { stage: 'proposal' as const, count: reached(['proposal', 'won']) },
  { stage: 'won' as const, count: reached(['won']) }];

}

export function lostReasons(leads: Lead[]) {
  const lost = leads.filter((l) => l.stage === 'lost');
  return LOST_REASONS.map((reason) => ({ reason, count: lost.filter((l) => (l.lostReason ?? 'other') === reason).length })).
  filter((r) => r.count > 0).
  sort((a, b) => b.count - a.count);
}

export interface TeamRow extends Outcome {
  userId: string;
  /** Average days from enquiry to first contact. */
  avgResponseDays: number | null;
  /** Open leads nobody has contacted yet. */
  untouched: number;
}

export function byTeam(leads: Lead[]): TeamRow[] {
  const ids = [...new Set(leads.map((l) => l.assignedUserId))];
  return ids.map((userId) => {
    const mine = leads.filter((l) => l.assignedUserId === userId);
    const contacted = mine.filter((l) => l.lastContactAt);
    const avg = contacted.length ?
    contacted.reduce((s, l) => s + Math.max(0, (Date.parse(day(l.lastContactAt)) - Date.parse(day(l.createdAt))) / 86_400_000), 0) / contacted.length :
    null;
    return { userId, ...outcome(mine), avgResponseDays: avg === null ? null : Math.round(avg * 10) / 10, untouched: mine.filter((l) => l.stage === 'new').length };
  }).sort((a, b) => b.revenue - a.revenue);
}

/** Leads created per week, oldest first, for the trend chart. */
export function weeklyTrend(leads: Lead[], weeks = 12, today = new Date()) {
  const end = new Date(Date.UTC(today.getFullYear(), today.getMonth(), today.getDate()));
  return Array.from({ length: weeks }, (_, i) => {
    const to = new Date(end.getTime() - (weeks - 1 - i) * 7 * 86_400_000);
    const from = new Date(to.getTime() - 6 * 86_400_000);
    const f = from.toISOString().slice(0, 10);
    const t = to.toISOString().slice(0, 10);
    const rows = leads.filter((l) => inRange(l.createdAt, f, t));
    return { from: f, to: t, leads: rows.length, won: rows.filter((l) => l.stage === 'won').length };
  });
}

/** Open leads with no contact for more than `days` days — these are slipping away. */
export function needsFollowUp(leads: Lead[], days = 2, today = new Date()) {
  const now = today.getTime();
  return leads.
  filter(isOpen).
  filter((l) => (now - Date.parse(day(l.lastContactAt ?? l.createdAt))) / 86_400_000 > days).
  sort((a, b) => day(a.lastContactAt ?? a.createdAt).localeCompare(day(b.lastContactAt ?? b.createdAt)));
}

/* ───────────── Insights: what worked and what didn't ───────────── */

export type Insight =
{kind: 'best_source';source: LeadSource;conversion: number;revenue: number;} |
{kind: 'worst_source';source: LeadSource;conversion: number;leads: number;} |
{kind: 'best_campaign';result: CampaignResult;} |
{kind: 'losing_campaign';result: CampaignResult;} |
{kind: 'top_lost_reason';reason: LostReason;count: number;share: number;} |
{kind: 'follow_up';count: number;} |
{kind: 'cheapest_customers';result: CampaignResult;};

export function insights(leads: Lead[], campaigns: Campaign[]): Insight[] {
  const out: Insight[] = [];
  const sources = bySource(leads, campaigns).filter((s) => s.conversion !== null);
  if (sources.length >= 2) {
    const best = [...sources].sort((a, b) => b.conversion! - a.conversion!)[0];
    const worst = [...sources].sort((a, b) => a.conversion! - b.conversion!)[0];
    out.push({ kind: 'best_source', source: best.source, conversion: best.conversion!, revenue: best.revenue });
    if (worst.source !== best.source) out.push({ kind: 'worst_source', source: worst.source, conversion: worst.conversion!, leads: worst.leads });
  }
  const results = campaigns.map((c) => campaignResult(c, leads)).filter((r) => r.roi !== null && (r.verdict === 'winning' || r.verdict === 'ok' || r.verdict === 'losing'));
  if (results.length) {
    const best = [...results].sort((a, b) => b.roi! - a.roi!)[0];
    out.push({ kind: 'best_campaign', result: best });
    const losers = results.filter((r) => r.verdict === 'losing').sort((a, b) => a.roi! - b.roi!);
    if (losers.length) out.push({ kind: 'losing_campaign', result: losers[0] });
    const cheapest = results.filter((r) => r.cac !== null).sort((a, b) => a.cac! - b.cac!)[0];
    if (cheapest && cheapest.campaign.id !== best.campaign.id) out.push({ kind: 'cheapest_customers', result: cheapest });
  }
  const reasons = lostReasons(leads);
  const lostTotal = reasons.reduce((s, r) => s + r.count, 0);
  if (reasons.length) out.push({ kind: 'top_lost_reason', reason: reasons[0].reason, count: reasons[0].count, share: reasons[0].count / lostTotal });
  const follow = needsFollowUp(leads).length;
  if (follow) out.push({ kind: 'follow_up', count: follow });
  return out;
}

/* ───────────── Renewal targeting ───────────── */

export type RenewalKind = 'residence' | 'emirates_id' | 'license' | 'passport';

export interface RenewalTarget {
  key: string;
  kind: RenewalKind;
  /** Person or company whose document expires. */
  subjectAr: string;
  subjectEn: string;
  customerId: string;
  mobile: string;
  expiry: string;
  daysLeft: number;
  /** Catalog service that renews it. */
  serviceId: string;
}

export const RENEWAL_SERVICE: Record<RenewalKind, string> = {
  residence: 'svc-res-renew',
  emirates_id: 'svc-eid',
  license: 'svc-license-renew',
  passport: 'svc-attest'
};

/**
 * Customers to contact because something of theirs expires within `withinDays`
 * (already-expired documents within the last 30 days are included: they still need renewing).
 */
export function renewalTargets(employees: Employee[], companies: Company[], customers: Customer[], withinDays: number): RenewalTarget[] {
  const mobileOf = (customerId: string, fallback: string) => customers.find((c) => c.id === customerId)?.mobile || fallback;
  const out: RenewalTarget[] = [];
  const push = (kind: RenewalKind, id: string, expiry: string | undefined, subjectAr: string, subjectEn: string, customerId: string, mobile: string) => {
    const d = daysUntil(expiry);
    if (d === null || d > withinDays || d < -30) return;
    out.push({ key: `${kind}-${id}`, kind, subjectAr, subjectEn, customerId, mobile: mobileOf(customerId, mobile), expiry: expiry!, daysLeft: d, serviceId: RENEWAL_SERVICE[kind] });
  };
  employees.filter((e) => e.status !== 'cancelled').forEach((e) => {
    push('residence', e.id, e.residenceExpiry, e.nameAr, e.nameEn, e.customerId, e.mobile);
    push('emirates_id', e.id, e.emiratesIdExpiry, e.nameAr, e.nameEn, e.customerId, e.mobile);
    push('passport', e.id, e.passportExpiry, e.nameAr, e.nameEn, e.customerId, e.mobile);
  });
  companies.filter((c) => c.status !== 'archived').forEach((c) => push('license', c.id, c.licenseExpiry, c.nameAr, c.nameEn, c.customerId, c.mobile));
  return out.sort((a, b) => a.daysLeft - b.daysLeft);
}

/** wa.me link with a ready renewal message. */
export function whatsappLink(mobile: string, message: string) {
  const digits = mobile.replace(/\D/g, '').replace(/^00/, '');
  const intl = digits.startsWith('0') ? `971${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(message)}`;
}
