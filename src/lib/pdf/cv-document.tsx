import type { ReactNode } from "react";
import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";
import type {
  ResumeCertificate,
  ResumeEducation,
  ResumeExperience,
  ResumeFormData,
  ResumeOrganization,
  ResumeProject,
} from "@/types/resume";

const styles = StyleSheet.create({
  page: {
    padding: 40,
    fontSize: 10,
    fontFamily: "Helvetica",
    color: "#0f172a",
    backgroundColor: "#ffffff",
  },
  header: {
    borderBottomWidth: 1,
    borderColor: "#e2e8f0",
    paddingBottom: 12,
    marginBottom: 18,
  },
  name: {
    fontFamily: "Helvetica-Bold",
    fontSize: 20,
    marginBottom: 4,
  },
  headline: {
    fontSize: 12,
    color: "#475569",
    marginBottom: 8,
  },
  contactRow: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
  },
  contactItem: {
    color: "#64748b",
  },
  section: {
    marginBottom: 16,
    borderTopWidth: 1,
    borderColor: "#e2e8f0",
    paddingTop: 12,
  },
  sectionFirst: {
    borderTopWidth: 0,
    paddingTop: 0,
  },
  sectionTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 10,
    textTransform: "uppercase",
    letterSpacing: 1,
    color: "#1e293b",
    marginBottom: 6,
  },
  paragraph: {
    lineHeight: 1.4,
    color: "#334155",
  },
  experienceItem: {
    marginBottom: 10,
  },
  experienceHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 2,
  },
  experienceTitle: {
    fontFamily: "Helvetica-Bold",
    fontSize: 11,
    color: "#0f172a",
  },
  experienceSubtitle: {
    fontSize: 10,
    color: "#64748b",
  },
  bulletList: {
    marginTop: 4,
    paddingLeft: 12,
  },
  bulletItem: {
    marginBottom: 2,
    color: "#334155",
  },
  twoColumns: {
    flexDirection: "row",
    gap: 12,
  },
  column: {
    flex: 1,
  },
  skillsGroup: {
    marginBottom: 8,
  },
});

export function createResumeDocument(data: ResumeFormData) {
  return (
    <Document>
      <ResumeDocumentContent data={data} />
    </Document>
  );
}

function ResumeDocumentContent({ data }: { data: ResumeFormData }) {
  const { profile, experiences, education, projects, organizations, certificates, skills } = data;
  const contactItems = [
    profile.email,
    profile.phone,
    profile.location,
    profile.website,
    profile.linkedin,
  ].filter(Boolean);

  return (
    <Document>
      <Page size="A4" style={styles.page} wrap>
        <View style={styles.header}>
          <Text style={styles.name}>{profile.fullName || "Nama Lengkap"}</Text>
          <Text style={styles.headline}>{profile.headline || "Headline profesional"}</Text>
          {contactItems.length > 0 && (
            <View style={styles.contactRow}>
              {contactItems.map((contact) => (
                <Text key={contact} style={styles.contactItem}>
                  {contact}
                </Text>
              ))}
            </View>
          )}
        </View>

        <Section title="Ringkasan" isFirst>
          <Text style={styles.paragraph}>
            {profile.summary ||
              "Tuliskan ringkasan singkat mengenai pengalaman dan nilai tambahmu."}
          </Text>
        </Section>

        <Section title="Pengalaman">
          {filterExperiences(experiences).length === 0 ? (
            <Text style={styles.paragraph}>
              Isi pengalaman kerjamu beserta pencapaian terukur.
            </Text>
          ) : (
            filterExperiences(experiences).map((item) => (
              <View key={item.id} style={styles.experienceItem} wrap={false}>
                <View style={styles.experienceHeader}>
                  <View>
                    <Text style={styles.experienceTitle}>
                      {item.position || "Posisi"}
                    </Text>
                    <Text style={styles.experienceSubtitle}>
                      {item.company || "Perusahaan"}
                    </Text>
                  </View>
                  <Text style={styles.experienceSubtitle}>
                    {[item.start, item.end].filter(Boolean).join(" – ") || "Tahun"}
                  </Text>
                </View>
                {item.summary && (
                  <Text style={styles.paragraph}>{item.summary}</Text>
                )}
              </View>
            ))
          )}
        </Section>

        <Section title="Pendidikan">
          {filterEducation(education).length === 0 ? (
            <Text style={styles.paragraph}>
              Tambahkan latar pendidikan, pelatihan, atau bootcamp.
            </Text>
          ) : (
            filterEducation(education).map((item) => (
              <View key={item.id} style={styles.experienceItem} wrap={false}>
                <Text style={styles.experienceTitle}>
                  {item.institution || "Institusi"}
                </Text>
                <Text style={styles.experienceSubtitle}>
                  {item.degree || "Gelar / Program"}
                </Text>
                <Text style={styles.experienceSubtitle}>
                  {[item.start, item.end].filter(Boolean).join(" – ") || "Tahun"}
                </Text>
              </View>
            ))
          )}
        </Section>

        <Section title="Keahlian">
          <View style={styles.skillsGroup}>
            <View style={styles.twoColumns}>
              <ListBlock title="Core Skills" values={splitValues(skills.core)} />
              <ListBlock title="Tools" values={splitValues(skills.tools)} />
            </View>
          </View>
          <View style={styles.skillsGroup}>
            <View style={styles.twoColumns}>
              <ListBlock title="Bahasa" values={splitValues(skills.languages)} />
              <ListBlock title="Sertifikasi" values={splitValues(skills.certifications)} />
            </View>
          </View>
          <View>
            <ListBlock title="Minat" values={splitValues(skills.interests)} />
          </View>
        </Section>

        {(() => {
          const projectItems = filterProjects(projects);
          if (projectItems.length === 0) return null;
          return (
        <Section title="Proyek">
              {projectItems.map((project) => (
                <View key={project.id} style={styles.experienceItem} wrap={false}>
                  <View style={styles.experienceHeader}>
                    <View>
                      <Text style={styles.experienceTitle}>{project.name || "Nama Proyek"}</Text>
                      <Text style={styles.experienceSubtitle}>{project.role || "Peran"}</Text>
                    </View>
                    {project.link && (
                      <Text style={styles.experienceSubtitle}>{project.link}</Text>
                    )}
                  </View>
                  {project.summary && (
                    <Text style={styles.paragraph}>{project.summary}</Text>
                  )}
                </View>
              ))}
            </Section>
          );
        })()}

        {(() => {
          const organizationItems = filterOrganizations(organizations);
          if (organizationItems.length === 0) return null;
          return (
            <Section title="Organisasi">
              {organizationItems.map((org) => (
                <View key={org.id} style={styles.experienceItem} wrap={false}>
                  <View style={styles.experienceHeader}>
                    <View>
                      <Text style={styles.experienceTitle}>{org.name || "Organisasi"}</Text>
                      <Text style={styles.experienceSubtitle}>{org.position || "Posisi"}</Text>
                    </View>
                    <Text style={styles.experienceSubtitle}>
                      {[org.start, org.end].filter(Boolean).join(" – ") || "Tahun"}
                    </Text>
                  </View>
                  {org.summary && <Text style={styles.paragraph}>{org.summary}</Text>}
                </View>
              ))}
            </Section>
          );
        })()}

        {(() => {
          const certificateItems = filterCertificates(certificates);
          if (certificateItems.length === 0) return null;
          return (
            <Section title="Sertifikat">
              {certificateItems.map((cert) => (
                <View key={cert.id} style={styles.experienceItem} wrap={false}>
                  <View style={styles.experienceHeader}>
                    <View>
                      <Text style={styles.experienceTitle}>{cert.title || "Sertifikat"}</Text>
                      <Text style={styles.experienceSubtitle}>{cert.issuer || "Penyelenggara"}</Text>
                    </View>
                    <Text style={styles.experienceSubtitle}>{cert.year || "Tahun"}</Text>
                  </View>
                  {cert.summary && <Text style={styles.paragraph}>{cert.summary}</Text>}
                </View>
              ))}
            </Section>
          );
        })()}
      </Page>
    </Document>
  );
}

type SectionProps = {
  title: string;
  children: ReactNode;
  isFirst?: boolean;
};

function Section({ title, children, isFirst = false }: SectionProps) {
  const sectionStyles = isFirst
    ? [styles.section, styles.sectionFirst]
    : [styles.section];
  return (
    <View style={sectionStyles} wrap>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function ListBlock({ title, values }: { title: string; values: string[] }) {
  if (values.length === 0) {
    return (
      <View style={styles.column} wrap>
        <Text style={styles.sectionTitle}>{title}</Text>
        <Text style={styles.paragraph}>-</Text>
      </View>
    );
  }

  return (
    <View style={styles.column} wrap>
      <Text style={styles.sectionTitle}>{title}</Text>
      <View style={styles.bulletList}>
        {values.map((value) => (
          <Text key={`${title}-${value}`} style={styles.bulletItem}>
            • {value}
          </Text>
        ))}
      </View>
    </View>
  );
}

function splitValues(text: string) {
  return text
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function filterExperiences(experiences: ResumeExperience[]) {
  return experiences.filter((experience) =>
    [experience.position, experience.company, experience.summary].some((value) =>
      value.trim(),
    ),
  );
}

function filterEducation(education: ResumeEducation[]) {
  return education.filter((item) =>
    [item.institution, item.degree].some((value) => value.trim()),
  );
}

function filterProjects(projects: ResumeProject[]) {
  return projects.filter((project) =>
    [project.name, project.role, project.summary, project.link].some((value) =>
      value.trim(),
    ),
  );
}

function filterOrganizations(organizations: ResumeOrganization[]) {
  return organizations.filter((org) =>
    [org.name, org.position, org.summary].some((value) => value.trim()),
  );
}

function filterCertificates(certificates: ResumeCertificate[]) {
  return certificates.filter((cert) =>
    [cert.title, cert.issuer, cert.summary].some((value) => value.trim()),
  );
}
