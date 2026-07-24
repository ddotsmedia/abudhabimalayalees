import { Document, Page, View, Text, Image, StyleSheet } from '@react-pdf/renderer';

// Profile Enhancement Phase 2.2 task 2 — task 2's own field list, minus
// "certifications": no certifications concept exists for members
// anywhere in this schema (only `businesses` has one, Business
// Directory Phase 8.3, keyed by businessId with no member equivalent)
// — building a whole new member-certifications system just to fill one
// PDF section would be far outside "one feature per prompt." Omitted,
// not faked. See BLOCKERS.md.
export type ResumeData = {
  name: string;
  photoDataUri: string | null;
  occupation: string | null;
  company: string | null;
  careerLevelLabel: string | null;
  email: string | null;
  phone: string | null;
  location: string | null;
  summary: string | null;
  skills: string[];
  experience: string | null;
  education: string | null;
  socialLinks: { platform: string; profileUrl: string }[];
  profileUrl: string;
  qrCodeDataUri: string;
};

const GOLD = '#c9a13b';
const TEXT_DARK = '#1e1e1e';
const TEXT_SECONDARY = '#52514e';

const styles = StyleSheet.create({
  page: { padding: 40, fontSize: 10, fontFamily: 'Helvetica', color: TEXT_DARK },
  header: { flexDirection: 'row', gap: 16, marginBottom: 20, alignItems: 'center' },
  photo: { width: 64, height: 64, borderRadius: 32, objectFit: 'cover' },
  name: { fontSize: 20, fontFamily: 'Helvetica-Bold', color: TEXT_DARK },
  title: { fontSize: 11, color: TEXT_SECONDARY, marginTop: 2 },
  contactRow: { flexDirection: 'row', gap: 12, marginTop: 4, fontSize: 9, color: TEXT_SECONDARY },
  section: { marginBottom: 14 },
  sectionTitle: { fontSize: 11, fontFamily: 'Helvetica-Bold', color: GOLD, marginBottom: 4, textTransform: 'uppercase', letterSpacing: 1 },
  body: { fontSize: 10, lineHeight: 1.5, color: TEXT_DARK },
  skillsRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  skillPill: { fontSize: 9, paddingVertical: 3, paddingHorizontal: 8, borderRadius: 10, borderWidth: 1, borderColor: GOLD, color: TEXT_DARK },
  socialLine: { fontSize: 9, color: TEXT_SECONDARY, marginBottom: 2 },
  footer: { marginTop: 'auto', paddingTop: 16, borderTopWidth: 1, borderTopColor: '#e1e0d9', flexDirection: 'row', alignItems: 'center', gap: 10 },
  qrCode: { width: 56, height: 56 },
  footerText: { fontSize: 8, color: TEXT_SECONDARY },
});

export function ResumeDocument({ data }: { data: ResumeData }) {
  const titleLine = [data.occupation, data.company ? `at ${data.company}` : null].filter(Boolean).join(' ');

  return (
    <Document title={`${data.name} - Resume`} author={data.name}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- @react-pdf/renderer's <Image> renders into a PDF document, not the DOM; it has no `alt` prop at all (react-pdf's own type definitions confirm this) — jsx-a11y's rule is a false positive here, matching the element name only. */}
          {data.photoDataUri && <Image src={data.photoDataUri} style={styles.photo} />}
          <View>
            <Text style={styles.name}>{data.name}</Text>
            {(titleLine || data.careerLevelLabel) && (
              <Text style={styles.title}>{[titleLine, data.careerLevelLabel].filter(Boolean).join(' · ')}</Text>
            )}
            <View style={styles.contactRow}>
              {data.email && <Text>{data.email}</Text>}
              {data.phone && <Text>{data.phone}</Text>}
              {data.location && <Text>{data.location}</Text>}
            </View>
          </View>
        </View>

        {data.summary && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Summary</Text>
            <Text style={styles.body}>{data.summary}</Text>
          </View>
        )}

        {data.skills.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Skills</Text>
            <View style={styles.skillsRow}>
              {data.skills.map((skill) => (
                <Text key={skill} style={styles.skillPill}>
                  {skill}
                </Text>
              ))}
            </View>
          </View>
        )}

        {data.experience && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Experience</Text>
            <Text style={styles.body}>{data.experience}</Text>
          </View>
        )}

        {data.education && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Education</Text>
            <Text style={styles.body}>{data.education}</Text>
          </View>
        )}

        {data.socialLinks.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Social Links</Text>
            {data.socialLinks.map((link) => (
              <Text key={link.platform} style={styles.socialLine}>
                {link.platform}: {link.profileUrl}
              </Text>
            ))}
          </View>
        )}

        <View style={styles.footer}>
          {/* eslint-disable-next-line jsx-a11y/alt-text -- same false positive as the photo Image above. */}
          <Image src={data.qrCodeDataUri} style={styles.qrCode} />
          <View>
            <Text style={styles.footerText}>Scan to view the full profile online:</Text>
            <Text style={styles.footerText}>{data.profileUrl}</Text>
          </View>
        </View>
      </Page>
    </Document>
  );
}
