import type { BranchId, Note } from './common';

/** Where an enquiry came from. */
export type LeadSource =
'whatsapp' |
'website' |
'instagram' |
'facebook' |
'tiktok' |
'google' |
'referral' |
'walk_in' |
'phone' |
'renewal';

/** Sales funnel stage of a lead. `won` = became a paying customer. */
export type LeadStage = 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';

export type LostReason = 'price' | 'no_response' | 'competitor' | 'not_eligible' | 'postponed' | 'other';

export interface Lead {
  id: string;
  code: string;
  name: string;
  mobile: string;
  email?: string;
  source: LeadSource;
  /** Campaign that produced the lead, when known. */
  campaignId?: string;
  /** Catalog service the person asked about. */
  serviceId?: string;
  /** Expected office revenue if won (AED). */
  estimatedValue: number;
  stage: LeadStage;
  /** Actual revenue once won (AED). */
  wonValue?: number;
  lostReason?: LostReason;
  assignedUserId: string;
  branchId: BranchId;
  createdAt: string;
  /** Last time someone from the office reached the lead. */
  lastContactAt?: string;
  /** Date the lead was won or lost. */
  closedAt?: string;
  convertedCustomerId?: string;
  notes: Note[];
}

export type CampaignChannel = 'whatsapp' | 'sms' | 'email' | 'instagram' | 'facebook' | 'tiktok' | 'google_ads' | 'offline';
export type CampaignStatus = 'draft' | 'active' | 'paused' | 'completed';

/** Who a campaign targets. The expiry audiences are built from real customer records. */
export type CampaignAudience =
'expiring_residence' |
'expiring_emirates_id' |
'expiring_license' |
'all_customers' |
'companies' |
'new_prospects';

export interface Campaign {
  id: string;
  code: string;
  nameAr: string;
  nameEn: string;
  channel: CampaignChannel;
  audience: CampaignAudience;
  /** The offer / message, e.g. "10% off Golden Visa until month end". */
  offer: string;
  /** Arabic version of the offer (falls back to `offer`). */
  offerAr?: string;
  startDate: string;
  endDate: string;
  /** Planned budget (AED). */
  budget: number;
  /** Actually spent so far (AED). */
  spent: number;
  /** People reached: messages delivered or ad impressions. */
  reach: number;
  /** Replies / clicks received. */
  responses: number;
  status: CampaignStatus;
  ownerId: string;
  createdAt: string;
}
