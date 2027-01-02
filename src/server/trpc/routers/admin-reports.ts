import { z } from 'zod';
import { and, desc, eq, gte, inArray, lte, type Column, type SQL } from 'drizzle-orm';
import { renderToBuffer } from '@react-pdf/renderer';
import Papa from 'papaparse';
import { neutralizeCsvFormula } from '@/lib/csv';
import ExcelJS from 'exceljs';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { members, businesses, jobs, transactions, classifieds, user } from '@/server/db/schema';
import { ReportPdfDocument, type ReportColumn } from '@/lib/pdf/report-document';

const REPORT_TYPES = ['members', 'businesses', 'jobs', 'transactions'] as const;
type ReportType = (typeof REPORT_TYPES)[number];

const REPORT_LABELS: Record<ReportType, string> = {
  members: 'Members',
  businesses: 'Businesses',
  jobs: 'Job Postings',
  // Not "Revenue" — see admin-analytics.ts's own comment on why this app
  // has no real revenue/subscription concept, only marketplace sales.
  transactions: 'Marketplace Transactions',
};

const MEMBERS_COLUMNS: ReportColumn[] = [
  { key: 'name', label: 'Name' },
  { key: 'email', label: 'Email' },
  { key: 'uaeArea', label: 'Area' },
  { key: 'careerLevel', label: 'Career Level' },
  { key: 'membershipStatus', label: 'Status' },
  { key: 'isVerified', label: 'Verified' },
  { key: 'createdAt', label: 'Joined' },
];

const BUSINESSES_COLUMNS: ReportColumn[] = [
  { key: 'name', label: 'Name' },
  { key: 'category', label: 'Category' },
  { key: 'area', label: 'Area' },
  { key: 'emirate', label: 'Emirate' },
  { key: 'status', label: 'Status' },
  { key: 'verificationStatus', label: 'Verification' },
  { key: 'createdAt', label: 'Registered' },
];

const JOBS_COLUMNS: ReportColumn[] = [
  { key: 'title', label: 'Title' },
  { key: 'company', label: 'Company' },
  { key: 'employmentType', label: 'Type' },
  { key: 'status', label: 'Status' },
  { key: 'views', label: 'Views' },
  { key: 'createdAt', label: 'Posted' },
];

const TRANSACTIONS_COLUMNS: ReportColumn[] = [
  { key: 'listingTitle', label: 'Listing' },
  { key: 'buyerName', label: 'Buyer' },
  { key: 'sellerName', label: 'Seller' },
  { key: 'price', label: 'Price (AED)' },
  { key: 'status', label: 'Status' },
  { key: 'completedAt', label: 'Date' },
];

function fmtDate(d: Date | null): string {
  return d ? d.toISOString().slice(0, 10) : '';
}

async function fetchRows(ctx: { db: typeof import('@/server/db').db }, reportType: ReportType, dateFrom?: string, dateTo?: string): Promise<Record<string, string>[]> {
  const dateConditions = (col: Column): SQL[] => {
    const conditions: SQL[] = [];
    if (dateFrom) conditions.push(gte(col, new Date(dateFrom)));
    if (dateTo) conditions.push(lte(col, new Date(dateTo)));
    return conditions;
  };

  if (reportType === 'members') {
    const rows = await ctx.db
      .select({ name: members.name, email: members.email, uaeArea: members.uaeArea, careerLevel: members.careerLevel, membershipStatus: members.membershipStatus, isVerified: members.isVerified, createdAt: members.createdAt })
      .from(members)
      .where(and(...dateConditions(members.createdAt)))
      .orderBy(desc(members.createdAt));
    return rows.map((r) => ({ ...r, email: r.email ?? '', uaeArea: r.uaeArea ?? '', careerLevel: r.careerLevel ?? '', isVerified: r.isVerified ? 'Yes' : 'No', createdAt: fmtDate(r.createdAt) }));
  }

  if (reportType === 'businesses') {
    const rows = await ctx.db
      .select({ name: businesses.name, category: businesses.category, area: businesses.area, emirate: businesses.emirate, status: businesses.status, verificationStatus: businesses.verificationStatus, createdAt: businesses.createdAt })
      .from(businesses)
      .where(and(...dateConditions(businesses.createdAt)))
      .orderBy(desc(businesses.createdAt));
    return rows.map((r) => ({ ...r, area: r.area ?? '', createdAt: fmtDate(r.createdAt) }));
  }

  if (reportType === 'jobs') {
    const rows = await ctx.db
      .select({ title: jobs.title, company: jobs.company, employmentType: jobs.employmentType, status: jobs.status, views: jobs.views, createdAt: jobs.createdAt })
      .from(jobs)
      .where(and(...dateConditions(jobs.createdAt)))
      .orderBy(desc(jobs.createdAt));
    return rows.map((r) => ({ ...r, views: String(r.views), createdAt: fmtDate(r.createdAt) }));
  }

  const rows = await ctx.db
    .select({
      listingTitle: classifieds.title,
      price: classifieds.price,
      status: transactions.status,
      completedAt: transactions.completedAt,
      buyerId: transactions.buyerId,
      sellerId: transactions.sellerId,
    })
    .from(transactions)
    .innerJoin(classifieds, eq(classifieds.id, transactions.listingId))
    .where(and(...dateConditions(transactions.completedAt)))
    .orderBy(desc(transactions.completedAt));

  if (rows.length === 0) return [];

  // Batched name lookup (one query for every buyer/seller involved,
  // not N+1 per row) — same shape as comparison.ts's own batched
  // aggregate joins.
  const involvedIds = Array.from(new Set(rows.flatMap((r) => [r.buyerId, r.sellerId])));
  const userRows = await ctx.db.select({ id: user.id, name: user.name }).from(user).where(inArray(user.id, involvedIds));
  const userMap = new Map(userRows.map((u) => [u.id, u.name]));

  return rows.map((r) => ({
    listingTitle: r.listingTitle,
    buyerName: userMap.get(r.buyerId) ?? r.buyerId,
    sellerName: userMap.get(r.sellerId) ?? r.sellerId,
    price: r.price != null ? String(r.price) : '',
    status: r.status,
    completedAt: fmtDate(r.completedAt),
  }));
}

const COLUMNS: Record<ReportType, ReportColumn[]> = {
  members: MEMBERS_COLUMNS,
  businesses: BUSINESSES_COLUMNS,
  jobs: JOBS_COLUMNS,
  transactions: TRANSACTIONS_COLUMNS,
};

export const adminReportsRouter = createTRPCRouter({
  // Client fetches this first for the on-screen preview table before
  // deciding whether/how to export — same "fetch full rows, format
  // client-side for preview" split as the export procedures below.
  preview: adminProcedure
    .input(z.object({ reportType: z.enum(REPORT_TYPES), dateFrom: z.string().optional(), dateTo: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const rows = await fetchRows(ctx, input.reportType, input.dateFrom, input.dateTo);
      return { columns: COLUMNS[input.reportType], rows: rows.slice(0, 500), total: rows.length };
    }),

  export: adminProcedure
    .input(z.object({ reportType: z.enum(REPORT_TYPES), dateFrom: z.string().optional(), dateTo: z.string().optional(), format: z.enum(['csv', 'pdf', 'excel']) }))
    .mutation(async ({ ctx, input }) => {
      const rows = await fetchRows(ctx, input.reportType, input.dateFrom, input.dateTo);
      const columns = COLUMNS[input.reportType];
      const label = REPORT_LABELS[input.reportType];
      const dateStamp = new Date().toISOString().slice(0, 10);

      if (input.format === 'csv') {
        const csv = Papa.unparse({ fields: columns.map((c) => c.label), data: rows.map((r) => columns.map((c) => neutralizeCsvFormula(String(r[c.key] ?? '')))) });
        return { filename: `${input.reportType}-report-${dateStamp}.csv`, mimeType: 'text/csv', content: csv, encoding: 'utf8' as const };
      }

      if (input.format === 'pdf') {
        const buffer = await renderToBuffer(
          ReportPdfDocument({ title: `${label} Report`, subtitle: `Generated ${dateStamp} — ${rows.length} row(s)`, columns, rows })
        );
        return { filename: `${input.reportType}-report-${dateStamp}.pdf`, mimeType: 'application/pdf', content: buffer.toString('base64'), encoding: 'base64' as const };
      }

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(label);
      sheet.columns = columns.map((c) => ({ header: c.label, key: c.key, width: 22 }));
      sheet.addRows(rows);
      sheet.getRow(1).font = { bold: true };
      const buffer = await workbook.xlsx.writeBuffer();
      return { filename: `${input.reportType}-report-${dateStamp}.xlsx`, mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet', content: Buffer.from(buffer).toString('base64'), encoding: 'base64' as const };
    }),
});
