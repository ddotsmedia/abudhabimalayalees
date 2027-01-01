import { z } from 'zod';
import { desc, eq } from 'drizzle-orm';
import ExcelJS from 'exceljs';
import { createTRPCRouter, adminProcedure } from '@/server/trpc/trpc';
import { admGroupRegistrations, businesses, llhRegistrations, members } from '@/server/db/schema';
import { LLH_STATUS_VALUES } from '@/server/db/schema/enums';
import type { db as Db } from '@/server/db';
import { formatMemberNo } from '@/lib/member-number';
import { normalizeUaeMobile } from '@/lib/uae-phone';
import { toCsv } from '@/lib/csv';

type Status = (typeof LLH_STATUS_VALUES)[number];
/** The words the admin sees on the lists. */
const STATUS_NAMES: Record<Status, string> = { pending: 'Pending', contacted: 'Contacted', completed: 'Approved', rejected: 'Rejected' };

type Table = { title: string; headers: string[]; rows: string[][] };

/** UAE mobiles always as +9715XXXXXXXX; anything else (a landline, a foreign number) as it was typed. */
const phone = (v: string | null) => (v ? (normalizeUaeMobile(v) ?? v) : '');
/** 2026-12-23 18:41, Abu Dhabi time. */
const when = (d: Date | null) => (d ? d.toLocaleString('sv-SE', { timeZone: 'Asia/Dubai', dateStyle: 'short', timeStyle: 'short' }) : '');
const yes = (v: boolean) => (v ? 'Yes' : 'No');

// The full list, or one of its lists (Pending, Approved...), newest first. Never just the page or search on screen.
const TABLES = {
  'group-members': async (db: typeof Db, status?: Status): Promise<Table> => {
    const rows = await db.select().from(admGroupRegistrations).where(status && eq(admGroupRegistrations.status, status)).orderBy(desc(admGroupRegistrations.submittedAt));
    return {
      title: 'Group Members',
      headers: ['Membership Number', 'Full Name', 'WhatsApp Number', 'UAE Location', 'Home (place, state, country)', 'Profession', 'Status', 'Registered'],
      rows: rows.map((r) => [formatMemberNo(r.memberNo), r.fullName, phone(r.whatsappNumber), r.uaeLocation, r.keralaLocation, r.profession, STATUS_NAMES[r.status], when(r.submittedAt)]),
    };
  },
  'llh-card': async (db: typeof Db, status?: Status): Promise<Table> => {
    const rows = await db
      .select({ r: llhRegistrations, memberNo: admGroupRegistrations.memberNo, profession: admGroupRegistrations.profession })
      .from(llhRegistrations)
      .leftJoin(admGroupRegistrations, eq(admGroupRegistrations.id, llhRegistrations.groupRegistrationId))
      .where(status && eq(llhRegistrations.status, status))
      .orderBy(desc(llhRegistrations.createdAt));
    return {
      title: 'LLH Privilege Card',
      headers: ['Membership Number', 'Full Name', 'WhatsApp Number', 'UAE Location', 'Home (place, state, country)', 'Profession', 'Status', 'Registered'],
      rows: rows.map(({ r, memberNo, profession }) => [memberNo ? formatMemberNo(memberNo) : '', r.fullName, phone(r.whatsappNumber), r.uaeLocation ?? '', r.keralaLocation ?? '', profession ?? '', STATUS_NAMES[r.status], when(r.createdAt)]),
    };
  },
  'website-accounts': async (db: typeof Db): Promise<Table> => {
    const rows = await db.select().from(members).orderBy(desc(members.createdAt));
    return {
      title: 'Website Accounts',
      headers: ['Name', 'Email', 'Phone', 'WhatsApp Number', 'Occupation', 'Company', 'UAE Area', 'Kerala District', 'Status', 'Verified', 'Registered'],
      rows: rows.map((r) => [r.name, r.email ?? '', phone(r.phone), phone(r.whatsapp), r.occupation ?? '', r.company ?? '', r.uaeArea ?? '', r.keralaDistrict ?? '', r.membershipStatus, yes(r.isVerified), when(r.createdAt)]),
    };
  },
  businesses: async (db: typeof Db): Promise<Table> => {
    const rows = await db.select().from(businesses).orderBy(desc(businesses.createdAt));
    return {
      title: 'Businesses',
      headers: ['Name', 'Category', 'Phone', 'WhatsApp Number', 'Email', 'Website', 'Address', 'Area', 'Emirate', 'Listing', 'Verification', 'Registered'],
      rows: rows.map((r) => [r.name, r.category, phone(r.phone), phone(r.whatsapp), r.email ?? '', r.website ?? '', r.address ?? '', r.area ?? '', r.emirate, r.status, r.verificationStatus, when(r.createdAt)]),
    };
  },
};

export const EXPORT_LISTS = ['group-members', 'llh-card', 'website-accounts', 'businesses'] as const;

export const adminExportsRouter = createTRPCRouter({
  registrations: adminProcedure
    .input(z.object({ list: z.enum(EXPORT_LISTS), format: z.enum(['csv', 'excel']), status: z.enum(LLH_STATUS_VALUES).optional() }))
    .mutation(async ({ ctx, input }) => {
      const { title, headers, rows } = await TABLES[input.list](ctx.db, input.status);
      const name = `${input.list}${input.status ? `-${STATUS_NAMES[input.status].toLowerCase()}` : ''}-${when(new Date()).slice(0, 10)}`;

      if (input.format === 'csv') {
        // The byte-order mark makes Excel read Malayalam names and places correctly.
        const csv = `\uFEFF${toCsv(headers, rows)}`;
        return { filename: `${name}.csv`, mimeType: 'text/csv;charset=utf-8', base64: Buffer.from(csv, 'utf8').toString('base64'), count: rows.length };
      }

      const workbook = new ExcelJS.Workbook();
      const sheet = workbook.addWorksheet(title, { views: [{ state: 'frozen', ySplit: 1 }] });
      // Every cell is text, so +971 numbers stay whole and nothing typed in a form can run as a formula.
      sheet.columns = headers.map((header, i) => ({
        header,
        width: Math.min(44, Math.max(header.length, ...rows.map((r) => r[i].length)) + 3),
        style: { numFmt: '@' },
      }));
      sheet.addRows(rows);
      sheet.getRow(1).font = { bold: true };
      sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: headers.length } };
      const buffer = await workbook.xlsx.writeBuffer();
      return {
        filename: `${name}.xlsx`,
        mimeType: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        base64: Buffer.from(buffer).toString('base64'),
        count: rows.length,
      };
    }),
});
