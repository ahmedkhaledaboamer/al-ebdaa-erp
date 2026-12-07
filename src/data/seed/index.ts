import type { DbShape } from '../../types/db';
import { serviceCatalogSeed } from '../pricing';
import { seedCompanies, seedCustomers, seedEmployees, seedUsers } from './people';
import { seedTransactions } from './transactions';
import { seedAccounts, seedExpenses, seedInvoices, seedPayments, seedReceipts, seedSuppliers, seedTransfers } from './finance';
import { defaultSettings, seedActivity, seedDocuments, seedTasks } from './misc';
import { seedCampaigns, seedLeads, seedMarketingActivity } from './marketing';

export const SCHEMA_VERSION = 8; // v6: marketing (leads + campaigns); v7: marketing activity; v8: Arabic campaign offers

/** Builds a fresh, deep-cloned demo database from the seed files. */
export function buildSeed(): DbShape {
  const db: DbShape = {
    schemaVersion: SCHEMA_VERSION,
    customers: seedCustomers,
    companies: seedCompanies,
    employees: seedEmployees,
    transactions: seedTransactions,
    catalog: serviceCatalogSeed,
    priceHistory: [],
    invoices: seedInvoices,
    receipts: seedReceipts,
    payments: seedPayments,
    expenses: seedExpenses,
    suppliers: seedSuppliers,
    accounts: seedAccounts,
    transfers: seedTransfers,
    documents: seedDocuments,
    tasks: seedTasks,
    users: seedUsers,
    activity: [...seedActivity, ...seedMarketingActivity].sort((a, b) => b.at.localeCompare(a.at)),
    leads: seedLeads,
    campaigns: seedCampaigns,
    settings: defaultSettings
  };
  return JSON.parse(JSON.stringify(db)) as DbShape;
}
