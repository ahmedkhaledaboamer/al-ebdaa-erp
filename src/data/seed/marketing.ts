import type { Campaign, Lead, LeadSource, LeadStage, LostReason } from '../../types/marketing';
import type { ActivityEntry } from '../../types/system';
import type { BranchId } from '../../types/common';
import { addDaysIso, dateFromToday } from '../../utils/dates';
import { createRng } from '../../utils/random';
import { format } from 'date-fns';

/**
 * Demo marketing data. Campaigns are deliberately mixed — clear winners, break-even and
 * money-losing ones, plus a fresh campaign and a draft — so the reports have something to say.
 */

interface CampaignSeed extends Omit<Campaign, 'id' | 'code' | 'createdAt'> {
  /** Generation hints (not stored). */
  leads: number;
  winRate: number;
  serviceId: string;
  value: [number, number];
  source: LeadSource;
}

const C: CampaignSeed[] = [
{
  nameAr: 'تذكير تجديد الإقامات عبر واتساب', nameEn: 'Residence renewal reminders (WhatsApp)', channel: 'whatsapp', audience: 'expiring_residence',
  offer: 'Renew before expiry and skip the fines — free document check', offerAr: 'جدّد قبل الانتهاء وتجنّب الغرامات — فحص مجاني للمستندات', startDate: dateFromToday(-110), endDate: dateFromToday(-20),
  budget: 400, spent: 320, reach: 186, responses: 81, status: 'completed', ownerId: 'u-pro2',
  leads: 16, winRate: 0.68, serviceId: 'svc-res-renew', value: [350, 650], source: 'renewal'
},
{
  nameAr: 'عرض الإقامة العائلية على إنستغرام', nameEn: 'Family residence offer (Instagram)', channel: 'instagram', audience: 'new_prospects',
  offer: 'Bring your family — residence package with medical & Emirates ID', offerAr: 'استقدم عائلتك — باقة إقامة شاملة الفحص الطبي والهوية', startDate: dateFromToday(-100), endDate: dateFromToday(-45),
  budget: 3500, spent: 3400, reach: 42000, responses: 590, status: 'completed', ownerId: 'u-mgr',
  leads: 14, winRate: 0.43, serviceId: 'svc-fam-residence', value: [900, 1600], source: 'instagram'
},
{
  nameAr: 'إعلانات جوجل لتأسيس الشركات', nameEn: 'Company formation (Google Ads)', channel: 'google_ads', audience: 'new_prospects',
  offer: 'Mainland or free zone company in 7 days', offerAr: 'شركتك في البر الرئيسي أو المنطقة الحرة خلال 7 أيام', startDate: dateFromToday(-95), endDate: dateFromToday(-30),
  budget: 6000, spent: 6000, reach: 55000, responses: 410, status: 'completed', ownerId: 'u-mgr',
  leads: 12, winRate: 0.25, serviceId: 'svc-formation', value: [2500, 4500], source: 'google'
},
{
  nameAr: 'حملة توعية على تيك توك', nameEn: 'Brand awareness (TikTok)', channel: 'tiktok', audience: 'new_prospects',
  offer: 'Short videos: “What documents do I need?”', offerAr: 'فيديوهات قصيرة: «ما المستندات المطلوبة؟»', startDate: dateFromToday(-80), endDate: dateFromToday(-35),
  budget: 2500, spent: 2500, reach: 91000, responses: 300, status: 'completed', ownerId: 'u-pro1',
  leads: 9, winRate: 0.12, serviceId: 'svc-visit', value: [250, 450], source: 'tiktok'
},
{
  nameAr: 'تأشيرات الزيارة على فيسبوك', nameEn: 'Visit visas (Facebook)', channel: 'facebook', audience: 'new_prospects',
  offer: 'Family visit visa in 48 hours', offerAr: 'تأشيرة زيارة عائلية خلال 48 ساعة', startDate: dateFromToday(-70), endDate: dateFromToday(-25),
  budget: 1800, spent: 1750, reach: 23000, responses: 160, status: 'completed', ownerId: 'u-pro1',
  leads: 8, winRate: 0.38, serviceId: 'svc-visit', value: [300, 500], source: 'facebook'
},
{
  nameAr: 'رسائل تجديد الهوية الإماراتية', nameEn: 'Emirates ID renewal (SMS)', channel: 'sms', audience: 'expiring_emirates_id',
  offer: 'Your Emirates ID expires soon — we handle the renewal', offerAr: 'هويتك الإماراتية تنتهي قريباً — نتولى التجديد عنك', startDate: dateFromToday(-60), endDate: dateFromToday(-15),
  budget: 500, spent: 450, reach: 240, responses: 52, status: 'completed', ownerId: 'u-pro2',
  leads: 9, winRate: 0.56, serviceId: 'svc-eid', value: [200, 350], source: 'renewal'
},
{
  nameAr: 'تجديد الرخص التجارية بالبريد', nameEn: 'Trade license renewal (email)', channel: 'email', audience: 'expiring_license',
  offer: 'License renewal with a free activity review', offerAr: 'تجديد الرخصة مع مراجعة مجانية للأنشطة', startDate: dateFromToday(-50), endDate: dateFromToday(-10),
  budget: 200, spent: 150, reach: 64, responses: 19, status: 'completed', ownerId: 'u-mgr',
  leads: 7, winRate: 0.57, serviceId: 'svc-license-renew', value: [900, 1800], source: 'renewal'
},
{
  nameAr: 'عرض نهاية العام على إنستغرام', nameEn: 'Year-end offer (Instagram)', channel: 'instagram', audience: 'all_customers',
  offer: '10% off office fees on any second service', offerAr: 'خصم 10% على أتعاب المكتب لأي خدمة ثانية', startDate: dateFromToday(-9), endDate: dateFromToday(21),
  budget: 1500, spent: 600, reach: 8800, responses: 95, status: 'active', ownerId: 'u-pro1',
  leads: 5, winRate: 0, serviceId: 'svc-res-renew', value: [350, 700], source: 'instagram'
},
{
  nameAr: 'منشورات ورقية في المنطقة', nameEn: 'Local flyers', channel: 'offline', audience: 'companies',
  offer: 'PRO services for small companies — monthly package', offerAr: 'خدمات المندوب للشركات الصغيرة — باقة شهرية', startDate: dateFromToday(10), endDate: dateFromToday(40),
  budget: 800, spent: 0, reach: 0, responses: 0, status: 'draft', ownerId: 'u-mgr',
  leads: 0, winRate: 0, serviceId: 'svc-pro', value: [0, 0], source: 'walk_in'
}];


/** Organic enquiries that did not come from a campaign. */
const ORGANIC: {source: LeadSource;count: number;winRate: number;value: [number, number];services: string[];}[] = [
{ source: 'referral', count: 10, winRate: 0.7, value: [600, 2500], services: ['svc-formation', 'svc-res-renew', 'svc-fam-residence'] },
{ source: 'walk_in', count: 7, winRate: 0.57, value: [300, 900], services: ['svc-eid', 'svc-attest', 'svc-visit'] },
{ source: 'website', count: 9, winRate: 0.33, value: [400, 1500], services: ['svc-formation', 'svc-license-renew', 'svc-res-renew'] },
{ source: 'whatsapp', count: 11, winRate: 0.45, value: [250, 900], services: ['svc-visit', 'svc-res-renew', 'svc-eid'] },
{ source: 'phone', count: 6, winRate: 0.5, value: [300, 1200], services: ['svc-license-renew', 'svc-fam-residence'] }];


const FIRST = ['Omar', 'Layla', 'Yousef', 'Mariam', 'Hassan', 'Noura', 'Karim', 'Aisha', 'Tariq', 'Huda', 'Sami', 'Rania', 'Faisal', 'Dina', 'Rashid', 'Salma', 'Imran', 'Priya', 'Arjun', 'Grace', 'Bilal', 'Zainab', 'Majid', 'Lina'];
const LAST = ['Haddad', 'Saleh', 'Nasser', 'Kareem', 'Farouk', 'Mansour', 'Aziz', 'Rahman', 'Qureshi', 'Menon', 'Santos', 'Darwish', 'Khoury', 'Hamdan'];
const OWNERS = ['u-pro1', 'u-pro2', 'u-pro1', 'u-pro2', 'u-mgr'];
const LOST: LostReason[] = ['price', 'no_response', 'no_response', 'competitor', 'not_eligible', 'postponed', 'price', 'other'];
const OPEN: LeadStage[] = ['new', 'contacted', 'qualified', 'proposal'];

const rng = createRng(20261207);
const round10 = (n: number) => Math.round(n / 10) * 10;

export const seedCampaigns: Campaign[] = C.map((c, i) => {
  const { leads: _l, winRate: _w, serviceId: _s, value: _v, source: _src, ...rest } = c;
  return { ...rest, id: `mkt-${i + 1}`, code: `MKT-${101 + i}`, createdAt: addDaysIso(c.startDate, -5) };
});

let n = 0;
function makeLead(p: {source: LeadSource;campaignId?: string;serviceId: string;value: [number, number];winRate: number;from: string;to: string;}): Lead {
  n += 1;
  const span = Math.max(1, Math.round((Date.parse(p.to) - Date.parse(p.from)) / 86_400_000));
  const createdAt = addDaysIso(p.from, rng.int(0, span));
  const age = Math.round((Date.now() - Date.parse(createdAt)) / 86_400_000);
  const estimatedValue = round10(rng.int(p.value[0], p.value[1]));
  // Recent leads may still be open; older ones have been decided.
  let stage: LeadStage;
  if (age < 21 && rng.chance(0.65)) stage = rng.pick(OPEN);else
  stage = rng.chance(p.winRate) ? 'won' : 'lost';
  const closedAt = stage === 'won' || stage === 'lost' ? addDaysIso(createdAt, rng.int(0, Math.max(0, Math.min(14, age)))) : undefined;
  const name = `${rng.pick(FIRST)} ${rng.pick(LAST)}`;
  const branchId: BranchId = n % 3 === 0 ? 'business-bay' : 'deira';
  return {
    id: `lead-${n}`,
    code: `LEAD-${1000 + n}`,
    name,
    mobile: `+971 5${n % 2 ? '0' : '6'} ${String(300 + n * 7).padStart(3, '0')} ${String(1000 + n * 53).slice(-4)}`,
    email: rng.chance(0.5) ? `${name.split(' ')[0].toLowerCase()}${n}@example.com` : undefined,
    source: p.source,
    campaignId: p.campaignId,
    serviceId: p.serviceId,
    estimatedValue,
    stage,
    wonValue: stage === 'won' ? round10(estimatedValue * (0.85 + rng.next() * 0.3)) : undefined,
    lostReason: stage === 'lost' ? rng.pick(LOST) : undefined,
    assignedUserId: rng.pick(OWNERS),
    branchId,
    createdAt,
    lastContactAt: stage === 'new' ? undefined : addDaysIso(createdAt, rng.int(0, Math.max(0, Math.min(3, age)))),
    closedAt,
    notes: []
  };
}

const campaignLeads = C.flatMap((c, i) =>
Array.from({ length: c.leads }, () =>
makeLead({ source: c.source, campaignId: `mkt-${i + 1}`, serviceId: c.serviceId, value: c.value, winRate: c.winRate, from: c.startDate, to: c.endDate < dateFromToday(0) ? c.endDate : dateFromToday(0) })
)
);

const organicLeads = ORGANIC.flatMap((o) =>
Array.from({ length: o.count }, () =>
makeLead({ source: o.source, serviceId: rng.pick(o.services), value: o.value, winRate: o.winRate, from: dateFromToday(-120), to: dateFromToday(0) })
)
);

export const seedLeads: Lead[] = [...campaignLeads, ...organicLeads].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

const LOST_AR: Record<LostReason, string> = { price: 'السعر', competitor: 'اختار منافساً', no_response: 'لم يرد', postponed: 'أجّل القرار', not_eligible: 'غير مؤهل للخدمة', other: 'سبب آخر' };
const LOST_EN: Record<LostReason, string> = { price: 'price', competitor: 'chose a competitor', no_response: 'no response', postponed: 'postponed', not_eligible: 'not eligible', other: 'other' };

/** Local timestamp for a seeded event; events of today never land later than now. */
function stamp(day: string, time: string): string {
  const at = new Date(day + 'T' + time + ':00');
  const latest = new Date(Date.now() - 20 * 60_000);
  return format(at > latest ? latest : at, "yyyy-MM-dd'T'HH:mm:ss");
}

/** Recent marketing events so the "what is the team doing" feed has history. */
export const seedMarketingActivity: ActivityEntry[] = [
...seedCampaigns.filter((c) => c.status !== 'draft').map<ActivityEntry>((c) => ({
  id: `act-${c.id}`, entityType: 'campaign', entityId: c.id, action: 'created',
  message: { ar: `إطلاق حملة ${c.code}: ${c.nameAr}`, en: `Launched campaign ${c.code}: ${c.nameEn}` },
  userId: c.ownerId, at: stamp(c.startDate, '10:00')
})),
...seedLeads.slice(0, 30).flatMap((l) => {
  const out: ActivityEntry[] = [{
    id: `act-${l.id}-a`, entityType: 'lead', entityId: l.id, action: 'created',
    message: { ar: `عميل محتمل جديد ${l.code}: ${l.name}`, en: `New lead ${l.code}: ${l.name}` },
    userId: l.assignedUserId, at: stamp(l.createdAt, '11:30')
  }];
  if (l.closedAt && l.stage === 'won') out.push({
    id: `act-${l.id}-w`, entityType: 'lead', entityId: l.id, action: 'won',
    message: { ar: `${l.name} أصبح عميلاً (${l.code})`, en: `${l.name} became a customer (${l.code})` },
    userId: l.assignedUserId, at: stamp(l.closedAt, '15:00')
  });
  if (l.closedAt && l.stage === 'lost') out.push({
    id: `act-${l.id}-l`, entityType: 'lead', entityId: l.id, action: 'lost',
    message: { ar: `خسارة ${l.name} — ${LOST_AR[l.lostReason ?? 'other']}`, en: `Lost ${l.name} — ${LOST_EN[l.lostReason ?? 'other']}` },
    userId: l.assignedUserId, at: stamp(l.closedAt, '15:00')
  });
  return out;
})];
