import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';

const GOLD = '#c9a13b';
const TEXT_DARK = '#1e1e1e';
const TEXT_SECONDARY = '#52514e';
const BORDER = '#e1e0d9';

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 8, fontFamily: 'Helvetica', color: TEXT_DARK },
  title: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: TEXT_DARK, marginBottom: 4 },
  subtitle: { fontSize: 9, color: TEXT_SECONDARY, marginBottom: 16 },
  headerRow: { flexDirection: 'row', borderBottomWidth: 1.5, borderBottomColor: GOLD, paddingBottom: 6, marginBottom: 2 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: BORDER, paddingVertical: 5 },
  headerCell: { flex: 1, fontFamily: 'Helvetica-Bold', color: TEXT_SECONDARY, paddingRight: 4 },
  cell: { flex: 1, paddingRight: 4 },
  footer: { position: 'absolute', bottom: 20, left: 32, right: 32, fontSize: 7, color: TEXT_SECONDARY, textAlign: 'center' },
});

export type ReportColumn = { key: string; label: string };

// Admin Panel Upgrade — a single generic report table, reused for every
// report type on /admin/reports (members/businesses/jobs/transactions),
// rather than one PDF document component per type. Rows are pre-flattened
// to plain string values by the router before reaching this component —
// this file has no knowledge of any specific schema.
export function ReportPdfDocument({ title, subtitle, columns, rows }: { title: string; subtitle: string; columns: ReportColumn[]; rows: Record<string, string>[] }) {
  return (
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <Text style={styles.title}>{title}</Text>
        <Text style={styles.subtitle}>{subtitle}</Text>
        <View style={styles.headerRow}>
          {columns.map((c) => (
            <Text key={c.key} style={styles.headerCell}>
              {c.label}
            </Text>
          ))}
        </View>
        {rows.map((row, i) => (
          <View key={i} style={styles.row} wrap={false}>
            {columns.map((c) => (
              <Text key={c.key} style={styles.cell}>
                {row[c.key] ?? ''}
              </Text>
            ))}
          </View>
        ))}
        <Text style={styles.footer} render={({ pageNumber, totalPages }) => `Abu Dhabi Malayalees — Page ${pageNumber} of ${totalPages}`} fixed />
      </Page>
    </Document>
  );
}
