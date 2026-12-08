import { Document, Page, Text, View, Image, StyleSheet } from "@react-pdf/renderer";
import { CertificateType } from "@/lib/enums";

// NOTE: Register a real serif/display font for a formal certificate look, e.g.:
// Font.register({ family: "PlayfairDisplay", src: "/fonts/PlayfairDisplay-Bold.ttf" });

const styles = StyleSheet.create({
  page: {
    padding: 56,
    fontFamily: "Helvetica",
    fontSize: 12,
    color: "#1a2942",
    position: "relative",
  },
  // Extra top space when an uploaded template is used, to clear a typical
  // letterhead / logo band — the template is expected to carry the school name.
  pageWithTemplate: {
    paddingTop: 130,
  },
  templateBackground: {
    position: "absolute",
    top: 0,
    left: 0,
    width: "100%",
    height: "100%",
  },
  border: {
    position: "absolute",
    top: 20,
    left: 20,
    right: 20,
    bottom: 20,
    borderWidth: 2,
    borderColor: "#b8860b",
  },
  header: {
    textAlign: "center",
    marginBottom: 28,
    marginTop: 12,
  },
  schoolName: {
    fontSize: 22,
    fontWeight: 700,
    marginBottom: 4,
    // paste dynamic school name here (fetched from CmsContent key: "org.schoolName")
  },
  schoolAddress: {
    fontSize: 10,
    color: "#5b6b82",
    // paste dynamic school address here (fetched from CmsContent key: "org.address")
  },
  certTitle: {
    fontSize: 16,
    fontWeight: 700,
    textAlign: "center",
    textTransform: "uppercase",
    letterSpacing: 2,
    marginVertical: 24,
    color: "#b8860b",
  },
  certNo: {
    position: "absolute",
    top: 40,
    right: 40,
    fontSize: 9,
    color: "#5b6b82",
  },
  body: {
    lineHeight: 1.8,
    textAlign: "justify",
    marginBottom: 24,
    marginHorizontal: 12,
  },
  bold: {
    fontWeight: 700,
  },
  footerRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 64,
    marginHorizontal: 12,
  },
  signatureBlock: {
    textAlign: "center",
    width: 160,
  },
  signatureLine: {
    borderTopWidth: 1,
    borderTopColor: "#1a2942",
    marginBottom: 4,
    marginTop: 40,
  },
});

export interface CertificateData {
  certificateNo: string;
  studentName: string;
  admissionNo: string;
  rollNo: string | null;
  className: string;
  section: string;
  guardianName: string;
  dateOfBirth: string; // pre-formatted
  issuedDate: string; // pre-formatted
  schoolName: string; // sourced from CMS at render time
  schoolAddress: string; // sourced from CMS at render time
  // TC-specific
  dateOfLeaving?: string;
  reasonForLeaving?: string;
  // Character-certificate-specific
  conductRemark?: string;
}

interface PageProps {
  data: CertificateData;
  /** Uploaded background data URL or image URL. When set, it replaces the built-in border and school header. */
  template?: string | null;
}

function CertificateHeader({ data, hasTemplate }: { data: CertificateData; hasTemplate: boolean }) {
  return (
    <View style={styles.header}>
      <Text style={styles.certNo}>Cert. No: {data.certificateNo}</Text>
      {!hasTemplate && (
        <>
          <Text style={styles.schoolName}>{data.schoolName}</Text>
          <Text style={styles.schoolAddress}>{data.schoolAddress}</Text>
        </>
      )}
    </View>
  );
}

function SignatureFooter() {
  return (
    <View style={styles.footerRow}>
      <View style={styles.signatureBlock}>
        <View style={styles.signatureLine} />
        <Text>Class Teacher</Text>
      </View>
      <View style={styles.signatureBlock}>
        <View style={styles.signatureLine} />
        <Text>Principal</Text>
      </View>
    </View>
  );
}

/** Shared page chrome: uploaded background if there is one, otherwise the built-in gold border. */
function PageFrame({ template, children }: { template?: string | null; children: React.ReactNode }) {
  return (
    <Page size="A4" style={template ? [styles.page, styles.pageWithTemplate] : styles.page}>
      {template ? <Image src={template} style={styles.templateBackground} fixed /> : <View style={styles.border} />}
      {children}
    </Page>
  );
}

function BonafideCertificate({ data, template }: PageProps) {
  return (
    <PageFrame template={template}>
      <CertificateHeader data={data} hasTemplate={!!template} />
      <Text style={styles.certTitle}>Bonafide Certificate</Text>
      <Text style={styles.body}>
        This is to certify that <Text style={styles.bold}>{data.studentName}</Text>, son/daughter of{" "}
        <Text style={styles.bold}>{data.guardianName}</Text>, bearing Admission No.{" "}
        <Text style={styles.bold}>{data.admissionNo}</Text>
        {data.rollNo ? (
          <>
            {" "}
            and Roll No. <Text style={styles.bold}>{data.rollNo}</Text>
          </>
        ) : null}
        , is a bonafide student of this institution, currently studying in Class{" "}
        <Text style={styles.bold}>
          {data.className} - {data.section}
        </Text>{" "}
        during the current academic session.
      </Text>
      <Text style={styles.body}>
        Date of Birth as per school records: <Text style={styles.bold}>{data.dateOfBirth}</Text>.
      </Text>
      <Text style={styles.body}>
        This certificate is issued upon request for whatever legal or official purpose it may serve.
      </Text>
      <Text style={{ marginHorizontal: 12 }}>Issued on: {data.issuedDate}</Text>
      <SignatureFooter />
    </PageFrame>
  );
}

function TransferCertificate({ data, template }: PageProps) {
  return (
    <PageFrame template={template}>
      <CertificateHeader data={data} hasTemplate={!!template} />
      <Text style={styles.certTitle}>Transfer / Leaving Certificate</Text>
      <Text style={styles.body}>
        This is to certify that <Text style={styles.bold}>{data.studentName}</Text>, son/daughter of{" "}
        <Text style={styles.bold}>{data.guardianName}</Text>, Admission No.{" "}
        <Text style={styles.bold}>{data.admissionNo}</Text>, was a student of Class{" "}
        <Text style={styles.bold}>
          {data.className} - {data.section}
        </Text>{" "}
        at this institution.
      </Text>
      <Text style={styles.body}>
        Date of Birth: <Text style={styles.bold}>{data.dateOfBirth}</Text>
      </Text>
      <Text style={styles.body}>
        Date of Leaving the institution: <Text style={styles.bold}>{data.dateOfLeaving ?? "—"}</Text>
      </Text>
      <Text style={styles.body}>
        Reason for Leaving: <Text style={styles.bold}>{data.reasonForLeaving ?? "—"}</Text>
      </Text>
      <Text style={styles.body}>
        The student's conduct and character during the period of study were found to be satisfactory.
      </Text>
      <Text style={{ marginHorizontal: 12 }}>Issued on: {data.issuedDate}</Text>
      <SignatureFooter />
    </PageFrame>
  );
}

function CharacterCertificate({ data, template }: PageProps) {
  return (
    <PageFrame template={template}>
      <CertificateHeader data={data} hasTemplate={!!template} />
      <Text style={styles.certTitle}>Character / Conduct Certificate</Text>
      <Text style={styles.body}>
        This is to certify that <Text style={styles.bold}>{data.studentName}</Text>, son/daughter of{" "}
        <Text style={styles.bold}>{data.guardianName}</Text>, Admission No.{" "}
        <Text style={styles.bold}>{data.admissionNo}</Text>, studying in Class{" "}
        <Text style={styles.bold}>
          {data.className} - {data.section}
        </Text>
        , has been a student of this institution.
      </Text>
      <Text style={styles.body}>
        During this period, the student's conduct and character have been observed to be{" "}
        <Text style={styles.bold}>{data.conductRemark ?? "satisfactory"}</Text>.
      </Text>
      <Text style={styles.body}>
        This certificate is issued upon request for whatever legal or official purpose it may serve.
      </Text>
      <Text style={{ marginHorizontal: 12 }}>Issued on: {data.issuedDate}</Text>
      <SignatureFooter />
    </PageFrame>
  );
}

/**
 * Root document component. Given a certificate type and data payload,
 * renders the correct A4 template. This is the single entry point used
 * by both the server-side PDF generation action and the client preview.
 */
export function CertificateDocument({
  type,
  data,
  template,
}: {
  type: CertificateType;
  data: CertificateData;
  template?: string | null;
}) {
  return (
    <Document title={`${type}_${data.certificateNo}`}>
      {type === CertificateType.BONAFIDE && <BonafideCertificate data={data} template={template} />}
      {type === CertificateType.TRANSFER && <TransferCertificate data={data} template={template} />}
      {type === CertificateType.CHARACTER && <CharacterCertificate data={data} template={template} />}
    </Document>
  );
}