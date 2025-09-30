import type {
  ResumeCertificate,
  ResumeEducation,
  ResumeExperience,
  ResumeFormData,
  ResumeOrganization,
  ResumeProject,
} from "@/types/resume";

export type CVMatchAnalysis = {
  score: number;
  coverage: number;
  matched: string[];
  missing: string[];
  keywords: string[];
};

export type CVScoreReport = {
  score: number;
  buckets: Array<{
    id: ScoreBucket;
    label: string;
    score: number;
    max: number;
    tips: string[];
  }>;
  summary: string;
  matchAnalysis?: CVMatchAnalysis;
};

type ScoreBucket =
  | "profile"
  | "experiences"
  | "education"
  | "projects"
  | "organizations"
  | "certificates"
  | "skills"
  | "match";

export function evaluateResume(
  data: ResumeFormData,
  options?: { jobDescription?: string; jobKeywords?: string },
): CVScoreReport {
  const buckets: CVScoreReport["buckets"] = [];

  const profile = scoreProfile(data.profile);
  buckets.push({
    id: "profile",
    label: "Profil",
    score: profile.score,
    max: profile.max,
    tips: profile.tips,
  });

  const experiences = scoreExperiences(data.experiences);
  buckets.push({
    id: "experiences",
    label: "Pengalaman",
    score: experiences.score,
    max: experiences.max,
    tips: experiences.tips,
  });

  const education = scoreEducation(data.education);
  buckets.push({
    id: "education",
    label: "Pendidikan",
    score: education.score,
    max: education.max,
    tips: education.tips,
  });

  const projects = scoreProjects(data.projects);
  buckets.push({
    id: "projects",
    label: "Proyek",
    score: projects.score,
    max: projects.max,
    tips: projects.tips,
  });

  const organizations = scoreOrganizations(data.organizations);
  buckets.push({
    id: "organizations",
    label: "Organisasi",
    score: organizations.score,
    max: organizations.max,
    tips: organizations.tips,
  });

  const certificates = scoreCertificates(data.certificates);
  buckets.push({
    id: "certificates",
    label: "Sertifikat",
    score: certificates.score,
    max: certificates.max,
    tips: certificates.tips,
  });

  const skills = scoreSkills(data.skills);
  buckets.push({
    id: "skills",
    label: "Keahlian",
    score: skills.score,
    max: skills.max,
    tips: skills.tips,
  });

  const jobText = [
    options?.jobDescription ?? "",
    options?.jobKeywords ?? "",
    data.jobTarget?.title ?? "",
    data.jobTarget?.description ?? "",
    data.jobTarget?.keywords ?? "",
  ]
    .filter(Boolean)
    .join(" ");

  let matchAnalysis: CVMatchAnalysis | undefined;
  if (jobText.trim().length > 0) {
    const match = scoreJobMatch(data, jobText);
    if (match) {
      buckets.push({
        id: "match",
        label: "Kesesuaian Job",
        score: match.score,
        max: match.max,
        tips: match.tips,
      });
      matchAnalysis = match.analysis;
    }
  }

  const totalScore = buckets.reduce((acc, bucket) => acc + bucket.score, 0);
  const totalMax = buckets.reduce((acc, bucket) => acc + bucket.max, 0);
  const normalized = totalMax === 0 ? 0 : Math.round((totalScore / totalMax) * 100);

  return {
    score: normalized,
    summary: buildSummary(normalized),
    buckets,
    matchAnalysis,
  };
}

function buildSummary(score: number) {
  if (score >= 85) return "CV-mu sudah sangat kuat. Pertahankan detail dan fokus pada personalisasi untuk tiap lamaran.";
  if (score >= 70)
    return "Struktur CV-mu sudah baik. Optimalkan lagi dengan menambahkan metrik terukur dan konteks tambahan.";
  if (score >= 50)
    return "CV-mu sudah di jalur yang benar tetapi masih butuh perapihan pada pengalaman dan skill agar lebih spesifik.";
  return "Mulai lengkapi informasi utama seperti profil, pengalaman dengan pencapaian, dan keahlian inti.";
}

function scoreProfile(profile: ResumeFormData["profile"]) {
  let score = 0;
  const tips: string[] = [];
  const max = 20;

  if (profile.fullName.trim()) score += 4;
  else tips.push("Isi nama lengkapmu dengan jelas.");

  if (profile.headline.trim()) score += 4;
  else tips.push("Tambahkan headline profesional yang menggambarkan spesialisasimu.");

  if (profile.summary.trim().length >= 120) score += 6;
  else tips.push("Ringkasan idealnya 2-3 kalimat dengan pencapaian utama.");

  const contactFields = [profile.email, profile.phone, profile.location, profile.website, profile.linkedin].filter(
    (field) => field.trim() !== "",
  );
  score += Math.min(contactFields.length * 1.5, 6);
  if (contactFields.length < 3) tips.push("Tambahkan informasi kontak penting seperti email, lokasi, dan profil profesional.");

  return { score, max, tips };
}

function scoreExperiences(experiences: ResumeExperience[]) {
  const max = 25;
  let score = 0;
  const tips: string[] = [];
  const hasAny = experiences.some((experience) => hasExperienceContent(experience));
  if (!hasAny) {
    tips.push("Tambahkan pengalaman kerja dengan peran, perusahaan, dan pencapaian terukur.");
    return { score, max, tips };
  }

  const filledExperiences = experiences.filter(hasExperienceContent);
  score += Math.min(filledExperiences.length * 5, 15);
  if (filledExperiences.length === 0) tips.push("Isi minimal satu pengalaman kerja utama.");

  filledExperiences.forEach((experience) => {
    if (experience.summary.trim().length >= 80) score += 2;
    else tips.push(`Perjelas pencapaian di ${experience.position || "pengalaman"} dengan angka atau hasil terukur.`);

    if (/\d+%|\d+\s?(?:orang|klien|users|customers|%)/i.test(experience.summary)) {
      score += 2;
    } else {
      tips.push(`Tambahkan metrik atau hasil konkret pada ${experience.position || "pengalaman"}.`);
    }

    if (experience.start.trim()) score += 1;
    if (experience.end.trim()) score += 1;
  });

  return { score: Math.min(score, max), max, tips };
}

function scoreEducation(education: ResumeEducation[]) {
  const max = 10;
  let score = 0;
  const tips: string[] = [];
  const filled = education.filter(hasEducationContent);
  if (filled.length === 0) {
    tips.push("Tambahkan latar pendidikan atau pelatihan relevan.");
    return { score, max, tips };
  }

  score += Math.min(filled.length * 4, 8);
  filled.forEach((item) => {
    if (item.degree.trim()) score += 1;
    if (item.start.trim() && item.end.trim()) score += 1;
  });

  return { score: Math.min(score, max), max, tips };
}

function scoreProjects(projects: ResumeProject[]) {
  const max = 10;
  let score = 0;
  const tips: string[] = [];
  const filled = projects.filter(hasProjectContent);

  if (filled.length === 0) {
    tips.push("Tambahkan proyek unggulan untuk menampilkan pencapaian di luar pekerjaan formal.");
    return { score, max, tips };
  }

  score += Math.min(filled.length * 3, 6);
  filled.forEach((project) => {
    if (project.summary.trim().length >= 60) score += 2;
    if (project.link.trim()) score += 1;
  });

  return { score: Math.min(score, max), max, tips };
}

function scoreOrganizations(organizations: ResumeOrganization[]) {
  const max = 8;
  let score = 0;
  const tips: string[] = [];
  const filled = organizations.filter(hasOrganizationContent);
  if (filled.length === 0) {
    tips.push("Pengalaman organisasi/komunitas bisa menambah nilai kolaboratifmu.");
    return { score, max, tips };
  }

  score += Math.min(filled.length * 3, 6);
  filled.forEach((organization) => {
    if (organization.summary.trim()) score += 1;
    if (organization.start.trim() && organization.end.trim()) score += 1;
  });

  return { score: Math.min(score, max), max, tips };
}

function scoreCertificates(certificates: ResumeCertificate[]) {
  const max = 7;
  let score = 0;
  const tips: string[] = [];
  const filled = certificates.filter(hasCertificateContent);
  if (filled.length === 0) {
    tips.push("Sertifikasi relevan dapat memperkuat keahlianmu di mata recruiter.");
    return { score, max, tips };
  }

  score += Math.min(filled.length * 2, 5);
  filled.forEach((certificate) => {
    if (certificate.year.trim()) score += 1;
    if (certificate.summary.trim()) score += 1;
  });

  return { score: Math.min(score, max), max, tips };
}

function hasExperienceContent(experience: ResumeExperience) {
  return (
    experience.position.trim() !== "" ||
    experience.company.trim() !== "" ||
    experience.summary.trim() !== ""
  );
}

function scoreSkills(skills: ResumeFormData["skills"]) {
  const max = 20;
  let score = 0;
  const tips: string[] = [];

  const coreList = splitValues(skills.core);
  const toolsList = splitValues(skills.tools);
  const languagesList = splitValues(skills.languages);
  const certificationsList = splitValues(skills.certifications);
  const interestsList = splitValues(skills.interests);

  if (coreList.length) score += Math.min(coreList.length * 2, 8);
  else tips.push("Tambahkan core skills utama yang relevan dengan posisi.");

  if (toolsList.length) score += Math.min(toolsList.length * 1.5, 6);
  else tips.push("Cantumkan tools yang dikuasai untuk menunjukkan kesiapan teknis.");

  if (languagesList.length) score += Math.min(languagesList.length * 1.5, 3);
  else tips.push("Bahasa yang dikuasai dapat menambah daya tarik CV.");

  if (certificationsList.length >= 1) score += 2;
  if (interestsList.length >= 1) score += 1;

  return { score: Math.min(score, max), max, tips };
}

function scoreJobMatch(data: ResumeFormData, jobText: string) {
  const max = 15;
  const tips: string[] = [];

  const jobKeywords = extractKeywords(jobText);
  if (jobKeywords.length === 0) {
    return null;
  }

  const candidateKeywords = collectCandidateKeywords(data);
  const matched = jobKeywords.filter((keyword) => candidateKeywords.has(keyword));
  const missing = jobKeywords.filter((keyword) => !candidateKeywords.has(keyword));
  const coverage = matched.length / jobKeywords.length;
  const score = Math.min(Math.round(coverage * max), max);

  if (coverage < 0.5) {
    tips.push("Perkuat kesesuaian dengan menambahkan kata kunci penting dari deskripsi pekerjaan.");
  }
  if (missing.length > 0) {
    tips.push(`Pertimbangkan untuk menyertakan kata kunci: ${missing.slice(0, 5).join(", ")}.`);
  }

  return {
    score,
    max,
    tips,
    analysis: {
      score,
      coverage: Math.round(coverage * 100),
      matched,
      missing,
      keywords: jobKeywords,
    },
  } as const;
}

function collectCandidateKeywords(data: ResumeFormData) {
  const keywords = new Set<string>();
  const pushTokens = (text: string) => {
    extractKeywords(text).forEach((token) => keywords.add(token));
  };

  pushTokens(data.profile.headline);
  pushTokens(data.profile.summary);
  data.experiences.forEach((experience) => {
    pushTokens(experience.position);
    pushTokens(experience.company);
    pushTokens(experience.summary);
  });
  data.projects.forEach((project) => {
    pushTokens(project.name);
    pushTokens(project.summary);
  });
  data.organizations.forEach((organization) => {
    pushTokens(organization.name);
    pushTokens(organization.summary);
  });
  data.certificates.forEach((certificate) => {
    pushTokens(certificate.title);
    pushTokens(certificate.summary);
  });
  pushTokens(data.skills.core);
  pushTokens(data.skills.tools);
  pushTokens(data.skills.languages);
  pushTokens(data.skills.certifications);
  pushTokens(data.skills.interests);
  pushTokens(data.jobTarget?.title ?? "");
  pushTokens(data.jobTarget?.description ?? "");
  pushTokens(data.jobTarget?.keywords ?? "");

  return keywords;
}

function extractKeywords(text: string) {
  return Array.from(
    new Set(
      text
        .toLowerCase()
        .replace(/[^a-z0-9\s]/gi, " ")
        .split(/\s+/)
        .filter((token) => token.length > 3),
    ),
  );
}

function hasEducationContent(education: ResumeEducation) {
  return (
    education.institution.trim() !== "" ||
    education.degree.trim() !== ""
  );
}

function hasProjectContent(project: ResumeProject) {
  return (
    project.name.trim() !== "" ||
    project.role.trim() !== "" ||
    project.summary.trim() !== "" ||
    project.link.trim() !== ""
  );
}

function hasOrganizationContent(organization: ResumeOrganization) {
  return (
    organization.name.trim() !== "" ||
    organization.position.trim() !== "" ||
    organization.summary.trim() !== ""
  );
}

function hasCertificateContent(certificate: ResumeCertificate) {
  return (
    certificate.title.trim() !== "" ||
    certificate.issuer.trim() !== "" ||
    certificate.summary.trim() !== ""
  );
}

function splitValues(text: string) {
  return text
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}
