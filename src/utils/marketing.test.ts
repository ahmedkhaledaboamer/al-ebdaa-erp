import { describe, expect, it } from 'vitest';
import type { Campaign, Lead } from '../types/marketing';
import type { Company, Customer, Employee } from '../types/crm';
import { bySource, campaignResult, funnel, insights, lostReasons, needsFollowUp, outcome, renewalTargets, whatsappLink } from './marketing';
import { dateFromToday } from './dates';
import { seedCampaigns, seedLeads } from '../data/seed/marketing';

let n = 0;
const lead = (p: Partial<Lead>): Lead => ({
  id: `l${++n}`,
  code: `L${n}`,
  name: 'Test',
  mobile: '+971 50 000 0000',
  source: 'whatsapp',
  estimatedValue: 100,
  stage: 'new',
  assignedUserId: 'u1',
  branchId: 'deira',
  createdAt: dateFromToday(-1),
  notes: [],
  ...p
});

const campaign = (p: Partial<Campaign>): Campaign => ({
  id: 'c1',
  code: 'MKT-1',
  nameAr: 'حملة',
  nameEn: 'Campaign',
  channel: 'whatsapp',
  audience: 'all_customers',
  offer: '',
  startDate: dateFromToday(-30),
  endDate: dateFromToday(-1),
  budget: 1000,
  spent: 1000,
  reach: 500,
  responses: 50,
  status: 'completed',
  ownerId: 'u1',
  createdAt: dateFromToday(-31),
  ...p
});

describe('outcome', () => {
  it('counts revenue from won leads only (actual value first)', () => {
    const o = outcome([lead({ stage: 'won', wonValue: 500 }), lead({ stage: 'won', estimatedValue: 300 }), lead({ stage: 'lost' }), lead({ stage: 'qualified' })]);
    expect(o).toMatchObject({ leads: 4, won: 2, lost: 1, open: 1, revenue: 800 });
    expect(o.conversion).toBeCloseTo(2 / 3);
  });

  it('withholds the conversion rate until enough leads are decided', () => {
    expect(outcome([lead({ stage: 'won' }), lead({ stage: 'lost' })]).conversion).toBeNull();
  });
});

describe('campaignResult', () => {
  it('marks a campaign that more than doubled its cost as winning', () => {
    const leads = [1, 2, 3].map(() => lead({ campaignId: 'c1', stage: 'won', wonValue: 1000 }));
    const r = campaignResult(campaign({ spent: 1000 }), leads);
    expect(r.revenue).toBe(3000);
    expect(r.roi).toBeCloseTo(2);
    expect(r.cac).toBeCloseTo(333.33);
    expect(r.cpl).toBeCloseTo(333.33);
    expect(r.verdict).toBe('winning');
  });

  it('flags a campaign that earned less than it cost as losing', () => {
    const leads = [lead({ campaignId: 'c1', stage: 'won', wonValue: 200 }), lead({ campaignId: 'c1', stage: 'lost' }), lead({ campaignId: 'c1', stage: 'lost' })];
    expect(campaignResult(campaign({ spent: 1000 }), leads).verdict).toBe('losing');
  });

  it('does not judge a campaign with too few decided leads', () => {
    expect(campaignResult(campaign({}), [lead({ campaignId: 'c1', stage: 'won' })]).verdict).toBe('too_early');
    expect(campaignResult(campaign({ status: 'draft', spent: 0 }), []).verdict).toBe('not_started');
  });

  it('ignores leads of other campaigns', () => {
    expect(campaignResult(campaign({}), [lead({ campaignId: 'other', stage: 'won' })]).leads).toBe(0);
  });
});

describe('breakdowns', () => {
  it('builds a funnel where every won lead counts at every step', () => {
    const f = funnel([lead({ stage: 'new' }), lead({ stage: 'contacted' }), lead({ stage: 'proposal' }), lead({ stage: 'won' }), lead({ stage: 'lost' })]);
    expect(f.map((s) => s.count)).toEqual([5, 4, 2, 2, 1]);
  });

  it('groups by source and attributes campaign spend', () => {
    const rows = bySource([lead({ source: 'instagram', campaignId: 'c1', stage: 'won', wonValue: 900 }), lead({ source: 'referral' })], [campaign({ spent: 400 })]);
    const ig = rows.find((r) => r.source === 'instagram')!;
    expect(ig.spent).toBe(400);
    expect(ig.revenue).toBe(900);
    expect(rows.find((r) => r.source === 'referral')!.spent).toBe(0);
  });

  it('ranks lost reasons by frequency', () => {
    const r = lostReasons([lead({ stage: 'lost', lostReason: 'price' }), lead({ stage: 'lost', lostReason: 'price' }), lead({ stage: 'lost', lostReason: 'competitor' })]);
    expect(r[0]).toEqual({ reason: 'price', count: 2 });
  });

  it('lists open leads nobody contacted for more than two days', () => {
    const stale = lead({ stage: 'new', createdAt: dateFromToday(-5) });
    const fresh = lead({ stage: 'contacted', createdAt: dateFromToday(-5), lastContactAt: dateFromToday(0) });
    const closed = lead({ stage: 'won', createdAt: dateFromToday(-9) });
    expect(needsFollowUp([stale, fresh, closed]).map((l) => l.id)).toEqual([stale.id]);
  });
});

describe('renewal targeting', () => {
  const customers = [{ id: 'cus-1', mobile: '+971 50 111 2222' } as Customer];
  it('includes documents expiring within the window and recently expired ones', () => {
    const employees = [
    { id: 'e1', nameAr: 'أ', nameEn: 'A', customerId: 'cus-1', mobile: 'x', status: 'active', residenceExpiry: dateFromToday(20), passportExpiry: dateFromToday(400) },
    { id: 'e2', nameAr: 'ب', nameEn: 'B', customerId: 'cus-1', mobile: 'x', status: 'active', emiratesIdExpiry: dateFromToday(-10) },
    { id: 'e3', nameAr: 'ج', nameEn: 'C', customerId: 'cus-1', mobile: 'x', status: 'cancelled', residenceExpiry: dateFromToday(5) }] as
    Employee[];
    const companies = [{ id: 'c1', nameAr: 'ش', nameEn: 'Co', customerId: 'cus-1', mobile: 'y', status: 'active', licenseExpiry: dateFromToday(45) }] as Company[];
    const r = renewalTargets(employees, companies, customers, 30);
    expect(r.map((x) => x.key)).toEqual(['emirates_id-e2', 'residence-e1']);
    expect(r[0].mobile).toBe('+971 50 111 2222');
    expect(renewalTargets(employees, companies, customers, 60).some((x) => x.kind === 'license')).toBe(true);
  });

  it('builds an international WhatsApp link', () => {
    expect(whatsappLink('050 123 4567', 'hi')).toBe('https://wa.me/971501234567?text=hi');
    expect(whatsappLink('+971 56 363 8203', 'a b')).toBe('https://wa.me/971563638203?text=a%20b');
  });
});

describe('demo data', () => {
  it('tells a clear story: at least one winning and one losing campaign, plus insights', () => {
    const verdicts = seedCampaigns.map((c) => campaignResult(c, seedLeads).verdict);
    expect(verdicts).toContain('winning');
    expect(verdicts).toContain('losing');
    expect(verdicts).toContain('not_started');
    const kinds = insights(seedLeads, seedCampaigns).map((i) => i.kind);
    expect(kinds).toEqual(expect.arrayContaining(['best_source', 'best_campaign', 'losing_campaign', 'top_lost_reason']));
  });

  it('never dates a lead or its outcome in the future', () => {
    const today = dateFromToday(0);
    seedLeads.forEach((l) => {
      expect(l.createdAt <= today).toBe(true);
      if (l.closedAt) expect(l.closedAt <= today).toBe(true);
      if (l.lastContactAt) expect(l.lastContactAt <= today).toBe(true);
    });
  });
});
