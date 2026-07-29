import { Document, Page, View, Text, StyleSheet } from '@react-pdf/renderer';
import type { ComparisonBusiness } from '@/components/business-directory/business-comparison-view';
import { CATEGORY_LABELS } from '@/components/business-directory/business-card';
import { SUPPLIER_TYPE_LABELS } from '@/components/business-directory/supplier-type-badges';

const TEAL = '#0EA5A5';
const TEXT_DARK = '#1e1e1e';
const TEXT_SECONDARY = '#52514e';
const BORDER = '#e1e0d9';

const styles = StyleSheet.create({
  page: { padding: 32, fontSize: 9, fontFamily: 'Helvetica', color: TEXT_DARK },
  title: { fontSize: 16, fontFamily: 'Helvetica-Bold', color: TEXT_DARK, marginBottom: 4 },
  subtitle: { fontSize: 9, color: TEXT_SECONDARY, marginBottom: 16 },
  row: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: BORDER, paddingVertical: 6 },
  headerRow: { flexDirection: 'row', borderBottomWidth: 1.5, borderBottomColor: TEAL, paddingBottom: 8, marginBottom: 2 },
  labelCell: { width: '18%', fontFamily: 'Helvetica-Bold', color: TEXT_SECONDARY, paddingRight: 6 },
  cell: { flex: 1, paddingHorizontal: 4 },
  businessName: { fontSize: 10, fontFamily: 'Helvetica-Bold', color: TEXT_DARK, marginBottom: 1 },
  businessMeta: { fontSize: 8, color: TEXT_SECONDARY },
  winner: { fontFamily: 'Helvetica-Bold', color: TEAL },
  listItem: { marginBottom: 2 },
});

// Same "index set of every business tied for the best value" helper as
// business-comparison-view.tsx's own `winningIndices` -- duplicated
// rather than imported since that file also imports client-only
// (`next/image`/`next/link`) components this server-rendered PDF
// document must never pull in.
function winningIndices(values: (number | null)[], bestIsLowest = false): Set<number> {
  const real = values.filter((v): v is number => v != null);
  if (real.length === 0) return new Set();
  const best = bestIsLowest ? Math.min(...real) : Math.max(...real);
  const set = new Set<number>();
  values.forEach((v, i) => {
    if (v === best) set.add(i);
  });
  return set;
}

function priceRangeFor(business: ComparisonBusiness): { label: string; sortValue: number | null } {
  if (business.keyProducts.length === 0) return { label: 'No pricing data', sortValue: null };
  const prices = business.keyProducts.map((p) => Number(p.unitPrice));
  const currency = business.keyProducts[0].currency;
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const label = min === max ? `${currency} ${min.toLocaleString()}` : `${currency} ${min.toLocaleString()} - ${currency} ${max.toLocaleString()}`;
  return { label, sortValue: min };
}

function MetricRow({ label, businesses, values, winners, render }: { label: string; businesses: ComparisonBusiness[]; values: (number | null)[]; winners: Set<number>; render: (b: ComparisonBusiness, i: number) => string }) {
  return (
    <View style={styles.row}>
      <Text style={styles.labelCell}>{label}</Text>
      {businesses.map((b, i) => (
        <Text key={b.id} style={winners.has(i) ? [styles.cell, styles.winner] : styles.cell}>
          {render(b, i)}
        </Text>
      ))}
    </View>
  );
}

// Deferred-items follow-up -- "Download as PDF" button on
// `/business-directory/compare`. Mirrors `BusinessComparisonTable`'s own
// metrics/winner-highlighting exactly (same rows, same
// higher/lower-is-better logic) so the file never disagrees with what
// the visitor saw on screen before downloading it. Contact info and
// logos are deliberately omitted -- see `exportComparisonPdf`'s own
// comment on why contact data never leaves the gated page, and logos
// would need a same-request base64 refetch of every logo URL (this
// app's own `profile-export.ts` does that for a single member photo;
// not worth the extra round trips here for 2-3 small thumbnails a
// comparison table already shows on screen).
export function ComparisonPdfDocument({ businesses }: { businesses: ComparisonBusiness[] }) {
  const ratingWinners = winningIndices(businesses.map((b) => b.avgRating));
  const yearsWinners = winningIndices(businesses.map((b) => b.yearsInBusiness));
  const certWinners = winningIndices(businesses.map((b) => (b.certifications.length > 0 ? b.certifications.length : null)));
  const prices = businesses.map((b) => priceRangeFor(b));
  const priceWinners = winningIndices(
    prices.map((p) => p.sortValue),
    true
  );

  return (
    <Document title="Business Comparison">
      <Page size="A4" style={styles.page}>
        <Text style={styles.title}>Business Comparison</Text>
        <Text style={styles.subtitle}>{businesses.map((b) => b.name).join(' vs ')}</Text>

        <View style={styles.headerRow}>
          <Text style={styles.labelCell}> </Text>
          {businesses.map((b) => (
            <View key={b.id} style={styles.cell}>
              <Text style={styles.businessName}>{b.name}</Text>
              <Text style={styles.businessMeta}>{CATEGORY_LABELS[b.category] ?? b.category}</Text>
              {b.area && <Text style={styles.businessMeta}>{b.area}, {b.emirate}</Text>}
            </View>
          ))}
        </View>

        <MetricRow label="Rating" businesses={businesses} values={businesses.map((b) => b.avgRating)} winners={ratingWinners} render={(b) => (b.avgRating != null ? `${b.avgRating.toFixed(1)} (${b.reviewCount} reviews)` : 'No reviews')} />
        <MetricRow
          label="Years in business"
          businesses={businesses}
          values={businesses.map((b) => b.yearsInBusiness)}
          winners={yearsWinners}
          render={(b) => (b.yearsInBusiness != null ? `${b.yearsInBusiness} yr${b.yearsInBusiness === 1 ? '' : 's'}` : '—')}
        />
        <View style={styles.row}>
          <Text style={styles.labelCell}>Supplier types</Text>
          {businesses.map((b) => (
            <Text key={b.id} style={styles.cell}>
              {b.supplierTypes.length > 0 ? b.supplierTypes.map((t) => SUPPLIER_TYPE_LABELS[t]).join(', ') : '—'}
            </Text>
          ))}
        </View>
        <View style={styles.row}>
          <Text style={styles.labelCell}>Certifications</Text>
          {businesses.map((b, i) => (
            <View key={b.id} style={styles.cell}>
              {b.certifications.length > 0 ? (
                b.certifications.map((c) => (
                  <Text key={c.id} style={certWinners.has(i) ? [styles.listItem, styles.winner] : styles.listItem}>
                    {c.name}
                    {c.issuer ? ` — ${c.issuer}` : ''}
                  </Text>
                ))
              ) : (
                <Text>{'—'}</Text>
              )}
            </View>
          ))}
        </View>
        <View style={styles.row}>
          <Text style={styles.labelCell}>Key products</Text>
          {businesses.map((b) => (
            <View key={b.id} style={styles.cell}>
              {b.keyProducts.length > 0 ? (
                b.keyProducts.map((p) => (
                  <Text key={p.id} style={styles.listItem}>
                    {p.name} — {p.currency} {Number(p.unitPrice).toLocaleString()}
                  </Text>
                ))
              ) : (
                <Text>{'—'}</Text>
              )}
            </View>
          ))}
        </View>
        <MetricRow label="Price range" businesses={businesses} values={prices.map((p) => p.sortValue)} winners={priceWinners} render={(_b, i) => prices[i].label} />
        <View style={styles.row}>
          <Text style={styles.labelCell}>Website</Text>
          {businesses.map((b) => (
            <Text key={b.id} style={styles.cell}>
              {b.website ?? '—'}
            </Text>
          ))}
        </View>
        <View style={styles.row}>
          <Text style={styles.labelCell}>Contact</Text>
          {businesses.map((b) => (
            <Text key={b.id} style={styles.cell}>
              View full profile for contact details
            </Text>
          ))}
        </View>
      </Page>
    </Document>
  );
}
