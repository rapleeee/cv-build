"use client";

import { useMemo, useState, useEffect, useRef, useCallback, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type {
  ResumeCertificate,
  ResumeEducation,
  ResumeExperience,
  ResumeFormData,
  ResumeOrganization,
  ResumeProject,
} from "@/types/resume";
import type { CVScoreReport, CVMatchAnalysis } from "@/lib/scoring/cv-score";

type StepKey = "profile" | "experience" | "skills" | "review";

type StepDefinition = {
  id: StepKey;
  title: string;
  caption: string;
};

type ResumeVersion = {
  id: string;
  created_at: string;
  data: ResumeFormData;
  score: CVScoreReport | null;
  label?: string | null;
};

type ResumeVersionPayload = {
  id: string;
  created_at: string;
  data: Partial<ResumeFormData>;
  score?: CVScoreReport | null;
  label?: string | null;
};

type CompareReport = {
  versionId: string;
  createdAt: string;
  summary: string;
  currentScore: number | null;
  versionScore: number | null;
  experience: {
    added: string[];
    removed: string[];
  };
  skills: {
    added: string[];
    removed: string[];
  };
  projects: {
    added: string[];
    removed: string[];
  };
  notes: string[];
};

const steps: StepDefinition[] = [
  {
    id: "profile",
    title: "Profil",
    caption: "Identitas & ringkasan profesional",
  },
  {
    id: "experience",
    title: "Pengalaman",
    caption: "Riwayat kerja & pendidikan",
  },
  {
    id: "skills",
    title: "Keahlian",
    caption: "Skill & pencapaian pendukung",
  },
  {
    id: "review",
    title: "Review",
    caption: "Validasi & unduh",
  },
];

const defaultFormState: ResumeFormData = {
  profile: {
    fullName: "",
    headline: "",
    summary: "",
    email: "",
    phone: "",
    location: "",
    website: "",
    linkedin: "",
  },
  experiences: [
    {
      id: "exp-1",
      position: "",
      company: "",
      start: "",
      end: "",
      summary: "",
    },
  ],
  education: [
    {
      id: "edu-1",
      institution: "",
      degree: "",
      start: "",
      end: "",
    },
  ],
  projects: [
    {
      id: "proj-1",
      name: "",
      role: "",
      link: "",
      summary: "",
    },
  ],
  organizations: [
    {
      id: "org-1",
      name: "",
      position: "",
      start: "",
      end: "",
      summary: "",
    },
  ],
  certificates: [
    {
      id: "cert-1",
      title: "",
      issuer: "",
      year: "",
      summary: "",
    },
  ],
  skills: {
    core: "",
    tools: "",
    languages: "",
    certifications: "",
    interests: "",
  },
  jobTarget: {
    title: "",
    description: "",
    keywords: "",
  },
};

function createId(prefix: string) {
  return `${prefix}-${Math.random().toString(36).slice(2, 8)}`;
}

const createEmptyExperience = () => ({
  id: createId("exp"),
  position: "",
  company: "",
  start: "",
  end: "",
  summary: "",
});

const createEmptyEducation = () => ({
  id: createId("edu"),
  institution: "",
  degree: "",
  start: "",
  end: "",
});

const createEmptyProject = () => ({
  id: createId("proj"),
  name: "",
  role: "",
  link: "",
  summary: "",
});

const createEmptyOrganization = () => ({
  id: createId("org"),
  name: "",
  position: "",
  start: "",
  end: "",
  summary: "",
});

const createEmptyCertificate = () => ({
  id: createId("cert"),
  title: "",
  issuer: "",
  year: "",
  summary: "",
});

function normalizeFormData(data?: Partial<ResumeFormData> | null): ResumeFormData {
  return {
    profile: { ...defaultFormState.profile, ...(data?.profile ?? {}) },
    experiences: (data?.experiences && data.experiences.length
      ? data.experiences.map((experience) => ({
          ...createEmptyExperience(),
          ...experience,
          id: experience.id ?? createId("exp"),
        }))
      : [createEmptyExperience()]),
    education: (data?.education && data.education.length
      ? data.education.map((item) => ({
          ...createEmptyEducation(),
          ...item,
          id: item.id ?? createId("edu"),
        }))
      : [createEmptyEducation()]),
    projects: (data?.projects && data.projects.length
      ? data.projects.map((item) => ({
          ...createEmptyProject(),
          ...item,
          id: item.id ?? createId("proj"),
        }))
      : [createEmptyProject()]),
    organizations: (data?.organizations && data.organizations.length
      ? data.organizations.map((item) => ({
          ...createEmptyOrganization(),
          ...item,
          id: item.id ?? createId("org"),
        }))
      : [createEmptyOrganization()]),
    certificates: (data?.certificates && data.certificates.length
      ? data.certificates.map((item) => ({
          ...createEmptyCertificate(),
          ...item,
          id: item.id ?? createId("cert"),
        }))
      : [createEmptyCertificate()]),
    skills: { ...defaultFormState.skills, ...(data?.skills ?? {}) },
    jobTarget: { ...defaultFormState.jobTarget, ...(data?.jobTarget ?? {}) },
  };
}

export function CVBuilder() {
  const [stepIndex, setStepIndex] = useState(0);
  const [maxVisitedStep, setMaxVisitedStep] = useState(0);
  const [formData, setFormData] = useState<ResumeFormData>(defaultFormState);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [scoreReport, setScoreReport] = useState<CVScoreReport | null>(null);
  const [scoring, setScoring] = useState(false);
  const [scoreError, setScoreError] = useState<string | null>(null);
  const { projects, organizations, certificates, jobTarget } = formData;
  const [initializing, setInitializing] = useState(true);
  const [loadingResume, setLoadingResume] = useState(true);
  const [saveStatus, setSaveStatus] = useState<"idle" | "saving" | "saved" | "error">("idle");
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const saveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [versions, setVersions] = useState<ResumeVersion[]>([]);
  const [loadingVersions, setLoadingVersions] = useState(false);
  const [versionError, setVersionError] = useState<string | null>(null);
  const [compareVersion, setCompareVersion] = useState<ResumeVersion | null>(null);
  const [compareReport, setCompareReport] = useState<CompareReport | null>(null);
  const compareVersionRef = useRef<ResumeVersion | null>(null);

  const logEvent = useCallback(async (type: string, metadata?: Record<string, unknown>) => {
    try {
      await fetch("/api/analytics/event", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type, metadata }),
      });
    } catch (error) {
      console.error("Failed to log event", error);
    }
  }, []);

  const loadVersions = useCallback(async () => {
    setLoadingVersions(true);
    setVersionError(null);
    try {
      const response = await fetch("/api/resume/version", { cache: "no-store" });
      if (!response.ok) {
        if (response.status === 401) return;
        throw new Error(await extractErrorMessage(response));
      }
      const json = (await response.json()) as ResumeVersionPayload[];
      const normalized = Array.isArray(json)
        ? json.map((item) => ({
            id: item.id,
            created_at: item.created_at,
            data: normalizeFormData(item.data),
            score: item.score ?? null,
            label: item.label ?? null,
          }))
        : [];
      setVersions(normalized);
      const compare = compareVersionRef.current;
      if (compare && !normalized.some((version) => version.id === compare.id)) {
        setCompareVersion(null);
        setCompareReport(null);
      }
    } catch (error) {
      console.error("Failed to load versions", error);
      setVersionError("Tidak dapat memuat versi CV.");
    } finally {
      setLoadingVersions(false);
    }
  }, []);


  useEffect(() => {
    compareVersionRef.current = compareVersion;
  }, [compareVersion]);
  useEffect(() => {
    let cancelled = false;
    const loadResume = async () => {
      setLoadingResume(true);
      try {
        const response = await fetch("/api/resume", { cache: "no-store" });
        if (!response.ok) {
          if (response.status === 401) return;
          throw new Error(await extractErrorMessage(response));
        }
        const payload = await response.json();
        if (!cancelled && payload?.data) {
          setFormData(normalizeFormData(payload.data));
          if (payload.score) setScoreReport(payload.score);
          if (payload.updated_at) setLastSavedAt(payload.updated_at);
        }
      } catch (error) {
        console.error("Failed to load resume", error);
      } finally {
        if (!cancelled) {
          setInitializing(false);
          setLoadingResume(false);
          setSaveStatus("idle");
        }
      }
    };

    loadResume().finally(() => {
      if (!cancelled) {
        loadVersions();
      }
    });

    return () => {
      cancelled = true;
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [loadVersions]);

  useEffect(() => {
    if (initializing) return;

    if (saveTimeoutRef.current) {
      clearTimeout(saveTimeoutRef.current);
    }

    setSaveStatus("saving");

    saveTimeoutRef.current = setTimeout(async () => {
      try {
        const response = await fetch("/api/resume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: formData, score: scoreReport }),
        });
        if (!response.ok) {
          throw new Error(await extractErrorMessage(response));
        }
        const result = await response.json();
        setSaveStatus("saved");
        if (result?.updated_at) {
          setLastSavedAt(result.updated_at);
        }
        void logEvent("resume_saved", { mode: "auto" });
      } catch (error) {
        console.error("Failed to save resume", error);
        setSaveStatus("error");
      }
    }, 1200);

    return () => {
      if (saveTimeoutRef.current) {
        clearTimeout(saveTimeoutRef.current);
      }
    };
  }, [formData, scoreReport, initializing, logEvent]);

  const resetDownloadStatus = () => {
    setDownloadError(null);
    setDownloadSuccess(false);
    setScoreReport(null);
    setScoreError(null);
  };

  const progress = useMemo(() => {
    const totalSteps = steps.length;
    if (totalSteps <= 1) return 100;
    return Math.round((stepIndex / (totalSteps - 1)) * 100);
  }, [stepIndex]);

  const clampStepIndex = (value: number) =>
    Math.max(0, Math.min(value, steps.length - 1));

  const goToStep = (index: number) => {
    if (index < 0 || index >= steps.length) return;
    if (index > maxVisitedStep) return;
    setStepIndex(index);
  };

  const nextStep = () => {
    const next = clampStepIndex(stepIndex + 1);
    setStepIndex(next);
    setMaxVisitedStep((prev) => Math.max(prev, next));
  };

  const previousStep = () => {
    const prev = Math.max(stepIndex - 1, 0);
    setStepIndex(prev);
  };

  const updateProfile = (field: keyof ResumeFormData["profile"], value: string) => {
    setFormData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        [field]: value,
      },
    }));
    resetDownloadStatus();
  };

  const updateJobTarget = (field: keyof ResumeFormData["jobTarget"], value: string) => {
    setFormData((prev) => ({
      ...prev,
      jobTarget: {
        ...prev.jobTarget,
        [field]: value,
      },
    }));
    resetDownloadStatus();
  };

  const updateExperience = (
    id: string,
    field: Exclude<keyof ResumeExperience, "id">,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      experiences: prev.experiences.map((exp) =>
        exp.id === id
          ? {
              ...exp,
              [field]: value,
            }
          : exp,
      ),
    }));
    resetDownloadStatus();
  };

  const addExperience = () => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      experiences: [...prev.experiences, createEmptyExperience()],
    }));
  };

  const removeExperience = (id: string) => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      experiences: prev.experiences.filter((exp) => exp.id !== id),
    }));
  };

  const updateEducation = (
    id: string,
    field: Exclude<keyof ResumeEducation, "id">,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      education: prev.education.map((edu) =>
        edu.id === id
          ? {
              ...edu,
              [field]: value,
            }
          : edu,
      ),
    }));
    resetDownloadStatus();
  };

  const addEducation = () => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      education: [...prev.education, createEmptyEducation()],
    }));
  };

  const removeEducation = (id: string) => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      education: prev.education.filter((edu) => edu.id !== id),
    }));
  };

  const updateProject = (
    id: string,
    field: Exclude<keyof ResumeProject, "id">,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      projects: prev.projects.map((project) =>
        project.id === id
          ? {
              ...project,
              [field]: value,
            }
          : project,
      ),
    }));
    resetDownloadStatus();
  };

  const addProject = () => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      projects: [...prev.projects, createEmptyProject()],
    }));
  };

  const removeProject = (id: string) => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      projects: prev.projects.filter((project) => project.id !== id),
    }));
  };

  const updateOrganization = (
    id: string,
    field: Exclude<keyof ResumeOrganization, "id">,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      organizations: prev.organizations.map((org) =>
        org.id === id
          ? {
              ...org,
              [field]: value,
            }
          : org,
      ),
    }));
    resetDownloadStatus();
  };

  const addOrganization = () => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      organizations: [...prev.organizations, createEmptyOrganization()],
    }));
  };

  const removeOrganization = (id: string) => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      organizations: prev.organizations.filter((org) => org.id !== id),
    }));
  };

  const updateCertificate = (
    id: string,
    field: Exclude<keyof ResumeCertificate, "id">,
    value: string,
  ) => {
    setFormData((prev) => ({
      ...prev,
      certificates: prev.certificates.map((cert) =>
        cert.id === id
          ? {
              ...cert,
              [field]: value,
            }
          : cert,
      ),
    }));
    resetDownloadStatus();
  };

  const addCertificate = () => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      certificates: [...prev.certificates, createEmptyCertificate()],
    }));
  };

  const removeCertificate = (id: string) => {
    resetDownloadStatus();
    setFormData((prev) => ({
      ...prev,
      certificates: prev.certificates.filter((cert) => cert.id !== id),
    }));
  };

  const updateSkills = (field: keyof ResumeFormData["skills"], value: string) => {
    setFormData((prev) => ({
      ...prev,
      skills: {
        ...prev.skills,
        [field]: value,
      },
    }));
    resetDownloadStatus();
  };

  const currentStep = steps[stepIndex];

  const handleSubmitStep = (event: React.FormEvent) => {
    event.preventDefault();
    const next = clampStepIndex(stepIndex + 1);
    setMaxVisitedStep((prev) => Math.max(prev, next));
    if (stepIndex !== steps.length - 1) {
      nextStep();
    }
  };

  const handleDownload = async () => {
    setDownloadError(null);
    setDownloadSuccess(false);
    setScoreError(null);

    setDownloading(true);
    try {
      const response = await fetch("/api/resume/pdf", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ data: formData }),
      });

      if (!response.ok) {
        const message = await extractErrorMessage(response);
        throw new Error(message || "Gagal mengunduh CV.");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      const safeName = formData.profile.fullName.trim() || "cv";
      link.download = `${safeName.replace(/\s+/g, "-").toLowerCase()}-resume.pdf`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      void logEvent("resume_downloaded", { score: scoreReport?.score ?? null });
      setDownloadSuccess(true);
    } catch (error) {
      setDownloadError(error instanceof Error ? error.message : "Gagal mengunduh CV.");
    } finally {
      setDownloading(false);
    }
  };

  const handleScoreCV = async () => {
    setScoreError(null);
    setScoreReport(null);
    setScoring(true);

    try {
      const response = await fetch("/api/resume/score", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          data: formData,
          jobDescription: jobTarget.description,
          jobKeywords: jobTarget.keywords,
        }),
      });

      if (!response.ok) {
        const message = await extractErrorMessage(response);
        throw new Error(message || "Gagal menilai CV.");
      }

      const report = (await response.json()) as CVScoreReport;
      setScoreReport(report);
      await logEvent("resume_scored", { score: report.score });
    } catch (error) {
      setScoreError(error instanceof Error ? error.message : "Gagal menilai CV.");
    } finally {
      setScoring(false);
    }
  };

  const handleSaveVersion = async () => {
    setVersionError(null);
    try {
      const response = await fetch("/api/resume/version", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ data: formData, score: scoreReport }),
      });
      if (!response.ok) {
        throw new Error(await extractErrorMessage(response));
      }
      await logEvent("resume_version_created", { score: scoreReport?.score ?? null });
      await loadVersions();
    } catch (error) {
      setVersionError(error instanceof Error ? error.message : "Gagal menyimpan versi.");
    }
  };

  const handleRestoreVersion = (version: ResumeVersion) => {
    setFormData(normalizeFormData(version.data));
    setScoreReport(version.score ?? null);
    setVersionError(null);
    setCompareVersion(null);
    setCompareReport(null);
    void logEvent("resume_version_restored", { versionId: version.id, score: version.score?.score ?? null });
  };

  const handleCompareVersion = (version: ResumeVersion) => {
    const report = buildCompareReport(formData, version, scoreReport);
    setCompareVersion(version);
    setCompareReport(report);
    compareVersionRef.current = version;
    void logEvent("resume_version_compared", { versionId: version.id, versionScore: version.score?.score ?? null });
  };

  const handleCloseCompare = () => {
    setCompareVersion(null);
    setCompareReport(null);
    compareVersionRef.current = null;
  };

  return (
    <div className="space-y-10">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <Badge variant="outline" className="mb-2">
              Builder Timeline
            </Badge>
            <SaveIndicator status={saveStatus} lastSavedAt={lastSavedAt} loading={loadingResume} />
          </div>
          <h2 className="text-3xl font-semibold text-slate-900">
            Isi data secara bertahap, preview langsung terlihat.
          </h2>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Setiap langkah fokus pada satu kelompok informasi agar kamu bisa menyusun CV dengan ritme yang nyaman.
          </p>
        </div>
        <div className="w-full max-w-xs">
          <div className="flex items-center justify-between text-xs font-medium text-slate-500">
            <span>Progress</span>
            <span>{progress}%</span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-slate-200">
            <div
              className="h-full rounded-full bg-slate-900 transition-all"
              style={{ width: `${progress}%` }}
            />
          </div>
        </div>
      </div>

      <StepTimeline
        steps={steps.map((step) => ({
          title: step.title,
          caption: step.caption,
        }))}
        activeIndex={stepIndex}
        maxVisitedIndex={maxVisitedStep}
        onStepClick={goToStep}
      />

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)]">
        <Card className="border-slate-200 shadow-sm">
          <CardHeader>
            <CardTitle>{currentStep.title}</CardTitle>
            <CardDescription>{currentStep.caption}</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-8" onSubmit={handleSubmitStep}>
              {stepIndex === 0 && (
                <div className="space-y-6">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <Field label="Nama Lengkap" htmlFor="fullName">
                      <Input
                        id="fullName"
                        value={formData.profile.fullName}
                        onChange={(event) =>
                          updateProfile("fullName", event.target.value)
                        }
                        placeholder="Contoh: Rafi Maulana"
                        required
                      />
                    </Field>
                    <Field label="Headline" htmlFor="headline">
                      <Input
                        id="headline"
                        value={formData.profile.headline}
                        onChange={(event) =>
                          updateProfile("headline", event.target.value)
                        }
                        placeholder="Contoh: Product Designer"
                        required
                      />
                    </Field>
                    <Field label="Email" htmlFor="email">
                      <Input
                        id="email"
                        type="email"
                        value={formData.profile.email}
                        onChange={(event) =>
                          updateProfile("email", event.target.value)
                        }
                        placeholder="kamu@email.com"
                        required
                      />
                    </Field>
                    <Field label="Nomor Telepon" htmlFor="phone">
                      <Input
                        id="phone"
                        value={formData.profile.phone}
                        onChange={(event) =>
                          updateProfile("phone", event.target.value)
                        }
                        placeholder="Contoh: +62 812-xxx"
                      />
                    </Field>
                    <Field label="Domisili" htmlFor="location">
                      <Input
                        id="location"
                        value={formData.profile.location}
                        onChange={(event) =>
                          updateProfile("location", event.target.value)
                        }
                        placeholder="Kota, Negara"
                      />
                    </Field>
                    <Field label="Website / Portfolio" htmlFor="website">
                      <Input
                        id="website"
                        value={formData.profile.website}
                        onChange={(event) =>
                          updateProfile("website", event.target.value)
                        }
                        placeholder="https://"
                      />
                    </Field>
                    <Field label="LinkedIn" htmlFor="linkedin" className="sm:col-span-2">
                      <Input
                        id="linkedin"
                        value={formData.profile.linkedin}
                        onChange={(event) =>
                          updateProfile("linkedin", event.target.value)
                        }
                        placeholder="linkedin.com/in/kamu"
                      />
                    </Field>
                  </div>
                  <Field label="Ringkasan Profesional" htmlFor="summary">
                    <Textarea
                      id="summary"
                      value={formData.profile.summary}
                      onChange={(event) =>
                        updateProfile("summary", event.target.value)
                      }
                      placeholder="Sorot pencapaian utama dan kekuatanmu."
                      rows={5}
                    />
                  </Field>
                </div>
              )}

              {stepIndex === 1 && (
                <div className="space-y-8">
                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">
                        Pengalaman Kerja
                      </h3>
                      <Button type="button" variant="ghost" onClick={addExperience}>
                        + Tambah Pengalaman
                      </Button>
                    </div>
                    <div className="space-y-4">
                      {formData.experiences.map((experience, index) => (
                        <div
                          key={experience.id}
                          className="space-y-4 rounded-lg border border-slate-200 p-4"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <p className="text-sm font-medium text-slate-500">
                              Pengalaman #{index + 1}
                            </p>
                            {formData.experiences.length > 1 && (
                              <button
                                type="button"
                                className="text-xs text-slate-500 hover:text-rose-500"
                                onClick={() => removeExperience(experience.id)}
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Posisi" htmlFor={`position-${experience.id}`}>
                              <Input
                                id={`position-${experience.id}`}
                                value={experience.position}
                                onChange={(event) =>
                                  updateExperience(
                                    experience.id,
                                    "position",
                                    event.target.value,
                                  )
                                }
                                placeholder="Contoh: Product Designer"
                                required={index === 0}
                              />
                            </Field>
                            <Field label="Perusahaan" htmlFor={`company-${experience.id}`}>
                              <Input
                                id={`company-${experience.id}`}
                                value={experience.company}
                                onChange={(event) =>
                                  updateExperience(
                                    experience.id,
                                    "company",
                                    event.target.value,
                                  )
                                }
                                placeholder="Nama perusahaan"
                                required={index === 0}
                              />
                            </Field>
                            <Field label="Mulai" htmlFor={`start-${experience.id}`}>
                              <Input
                                id={`start-${experience.id}`}
                                value={experience.start}
                                onChange={(event) =>
                                  updateExperience(
                                    experience.id,
                                    "start",
                                    event.target.value,
                                  )
                                }
                                placeholder="Tahun atau bulan"
                              />
                            </Field>
                            <Field label="Selesai" htmlFor={`end-${experience.id}`}>
                              <Input
                                id={`end-${experience.id}`}
                                value={experience.end}
                                onChange={(event) =>
                                  updateExperience(
                                    experience.id,
                                    "end",
                                    event.target.value,
                                  )
                                }
                                placeholder="Sekarang / 2023"
                              />
                            </Field>
                          </div>
                          <Field
                            label="Sorotan pencapaian"
                            htmlFor={`summary-${experience.id}`}
                          >
                            <Textarea
                              id={`summary-${experience.id}`}
                              value={experience.summary}
                              onChange={(event) =>
                                updateExperience(
                                  experience.id,
                                  "summary",
                                  event.target.value,
                                )
                              }
                              placeholder="Contoh: Mempercepat proses checkout 20% dengan eksperimen A/B."
                              rows={4}
                            />
                          </Field>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">
                        Pendidikan
                      </h3>
                      <Button type="button" variant="ghost" onClick={addEducation}>
                        + Tambah Pendidikan
                      </Button>
                    </div>
                    <div className="space-y-4">
                      {formData.education.map((education, index) => (
                        <div
                          key={education.id}
                          className="space-y-4 rounded-lg border border-slate-200 p-4"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <p className="text-sm font-medium text-slate-500">
                              Pendidikan #{index + 1}
                            </p>
                            {formData.education.length > 1 && (
                              <button
                                type="button"
                                className="text-xs text-slate-500 hover:text-rose-500"
                                onClick={() => removeEducation(education.id)}
                              >
                                Hapus
                              </button>
                            )}
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Institusi" htmlFor={`institution-${education.id}`}>
                              <Input
                                id={`institution-${education.id}`}
                                value={education.institution}
                                onChange={(event) =>
                                  updateEducation(
                                    education.id,
                                    "institution",
                                    event.target.value,
                                  )
                                }
                                placeholder="Universitas"
                                required={index === 0}
                              />
                            </Field>
                            <Field label="Gelar / Jurusan" htmlFor={`degree-${education.id}`}>
                              <Input
                                id={`degree-${education.id}`}
                                value={education.degree}
                                onChange={(event) =>
                                  updateEducation(
                                    education.id,
                                    "degree",
                                    event.target.value,
                                  )
                                }
                                placeholder="Contoh: S.T - Informatika"
                              />
                            </Field>
                            <Field label="Mulai" htmlFor={`edu-start-${education.id}`}>
                              <Input
                                id={`edu-start-${education.id}`}
                                value={education.start}
                                onChange={(event) =>
                                  updateEducation(
                                    education.id,
                                    "start",
                                    event.target.value,
                                  )
                                }
                                placeholder="2016"
                              />
                            </Field>
                            <Field label="Selesai" htmlFor={`edu-end-${education.id}`}>
                              <Input
                                id={`edu-end-${education.id}`}
                                value={education.end}
                                onChange={(event) =>
                                  updateEducation(
                                    education.id,
                                    "end",
                                    event.target.value,
                                  )
                                }
                                placeholder="2020"
                              />
                            </Field>
                          </div>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">
                        Proyek (Opsional)
                      </h3>
                      <Button type="button" variant="ghost" onClick={addProject}>
                        + Tambah Proyek
                      </Button>
                    </div>
                    <p className="text-xs text-slate-500">
                      Ceritakan inisiatif unggulan yang relevan, sertakan peran dan dampak.
                    </p>
                    <div className="space-y-4">
                      {projects.map((project, index) => (
                        <div
                          key={project.id}
                          className="space-y-4 rounded-lg border border-slate-200 p-4"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <p className="text-sm font-medium text-slate-500">
                              Proyek #{index + 1}
                            </p>
                            <button
                              type="button"
                              className="text-xs text-slate-500 hover:text-rose-500"
                              onClick={() => removeProject(project.id)}
                            >
                              Hapus
                            </button>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Nama Proyek" htmlFor={`project-name-${project.id}`}>
                              <Input
                                id={`project-name-${project.id}`}
                                value={project.name}
                                onChange={(event) =>
                                  updateProject(project.id, "name", event.target.value)
                                }
                                placeholder="Contoh: Talent Onboarding Revamp"
                              />
                            </Field>
                            <Field label="Peran" htmlFor={`project-role-${project.id}`}>
                              <Input
                                id={`project-role-${project.id}`}
                                value={project.role}
                                onChange={(event) =>
                                  updateProject(project.id, "role", event.target.value)
                                }
                                placeholder="Contoh: Product Designer"
                              />
                            </Field>
                            <Field label="Tautan" htmlFor={`project-link-${project.id}`}>
                              <Input
                                id={`project-link-${project.id}`}
                                value={project.link}
                                onChange={(event) =>
                                  updateProject(project.id, "link", event.target.value)
                                }
                                placeholder="https://"
                              />
                            </Field>
                            <div className="hidden sm:block" />
                          </div>
                          <Field label="Ringkasan" htmlFor={`project-summary-${project.id}`}>
                            <Textarea
                              id={`project-summary-${project.id}`}
                              value={project.summary}
                              onChange={(event) =>
                                updateProject(project.id, "summary", event.target.value)
                              }
                              placeholder="Highlight metrik atau insight utama dari proyek."
                              rows={3}
                            />
                          </Field>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">
                        Organisasi (Opsional)
                      </h3>
                      <Button type="button" variant="ghost" onClick={addOrganization}>
                        + Tambah Organisasi
                      </Button>
                    </div>
                    <div className="space-y-4">
                      {organizations.map((organization, index) => (
                        <div
                          key={organization.id}
                          className="space-y-4 rounded-lg border border-slate-200 p-4"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <p className="text-sm font-medium text-slate-500">
                              Organisasi #{index + 1}
                            </p>
                            <button
                              type="button"
                              className="text-xs text-slate-500 hover:text-rose-500"
                              onClick={() => removeOrganization(organization.id)}
                            >
                              Hapus
                            </button>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Nama Organisasi" htmlFor={`org-name-${organization.id}`}>
                              <Input
                                id={`org-name-${organization.id}`}
                                value={organization.name}
                                onChange={(event) =>
                                  updateOrganization(organization.id, "name", event.target.value)
                                }
                                placeholder="Contoh: UX Community"
                              />
                            </Field>
                            <Field label="Posisi" htmlFor={`org-position-${organization.id}`}>
                              <Input
                                id={`org-position-${organization.id}`}
                                value={organization.position}
                                onChange={(event) =>
                                  updateOrganization(
                                    organization.id,
                                    "position",
                                    event.target.value,
                                  )
                                }
                                placeholder="Contoh: Mentor UX"
                              />
                            </Field>
                            <Field label="Mulai" htmlFor={`org-start-${organization.id}`}>
                              <Input
                                id={`org-start-${organization.id}`}
                                value={organization.start}
                                onChange={(event) =>
                                  updateOrganization(
                                    organization.id,
                                    "start",
                                    event.target.value,
                                  )
                                }
                                placeholder="2019"
                              />
                            </Field>
                            <Field label="Selesai" htmlFor={`org-end-${organization.id}`}>
                              <Input
                                id={`org-end-${organization.id}`}
                                value={organization.end}
                                onChange={(event) =>
                                  updateOrganization(
                                    organization.id,
                                    "end",
                                    event.target.value,
                                  )
                                }
                                placeholder="Sekarang / 2023"
                              />
                            </Field>
                          </div>
                          <Field label="Ringkasan Kegiatan" htmlFor={`org-summary-${organization.id}`}>
                            <Textarea
                              id={`org-summary-${organization.id}`}
                              value={organization.summary}
                              onChange={(event) =>
                                updateOrganization(
                                  organization.id,
                                  "summary",
                                  event.target.value,
                                )
                              }
                              placeholder="Tuliskan kontribusi utama di organisasi."
                              rows={3}
                            />
                          </Field>
                        </div>
                      ))}
                    </div>
                  </section>

                  <section className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-base font-semibold text-slate-900">
                        Sertifikat (Opsional)
                      </h3>
                      <Button type="button" variant="ghost" onClick={addCertificate}>
                        + Tambah Sertifikat
                      </Button>
                    </div>
                    <div className="space-y-4">
                      {certificates.map((certificate, index) => (
                        <div
                          key={certificate.id}
                          className="space-y-4 rounded-lg border border-slate-200 p-4"
                        >
                          <div className="flex items-start justify-between gap-4">
                            <p className="text-sm font-medium text-slate-500">
                              Sertifikat #{index + 1}
                            </p>
                            <button
                              type="button"
                              className="text-xs text-slate-500 hover:text-rose-500"
                              onClick={() => removeCertificate(certificate.id)}
                            >
                              Hapus
                            </button>
                          </div>
                          <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Judul" htmlFor={`cert-title-${certificate.id}`}>
                              <Input
                                id={`cert-title-${certificate.id}`}
                                value={certificate.title}
                                onChange={(event) =>
                                  updateCertificate(
                                    certificate.id,
                                    "title",
                                    event.target.value,
                                  )
                                }
                                placeholder="Contoh: AWS Solutions Architect"
                              />
                            </Field>
                            <Field label="Penyelenggara" htmlFor={`cert-issuer-${certificate.id}`}>
                              <Input
                                id={`cert-issuer-${certificate.id}`}
                                value={certificate.issuer}
                                onChange={(event) =>
                                  updateCertificate(
                                    certificate.id,
                                    "issuer",
                                    event.target.value,
                                  )
                                }
                                placeholder="Contoh: Amazon"
                              />
                            </Field>
                            <Field label="Tahun" htmlFor={`cert-year-${certificate.id}`}>
                              <Input
                                id={`cert-year-${certificate.id}`}
                                value={certificate.year}
                                onChange={(event) =>
                                  updateCertificate(
                                    certificate.id,
                                    "year",
                                    event.target.value,
                                  )
                                }
                                placeholder="2022"
                              />
                            </Field>
                            <div className="hidden sm:block" />
                          </div>
                          <Field label="Catatan" htmlFor={`cert-summary-${certificate.id}`}>
                            <Textarea
                              id={`cert-summary-${certificate.id}`}
                              value={certificate.summary}
                              onChange={(event) =>
                                updateCertificate(
                                  certificate.id,
                                  "summary",
                                  event.target.value,
                                )
                              }
                              placeholder="Tambahkan detail tambahan jika diperlukan."
                              rows={3}
                            />
                          </Field>
                        </div>
                      ))}
                    </div>
                  </section>
                </div>
              )}

              {stepIndex === 2 && (
                <div className="grid gap-6">
                  <Field label="Core Skills" htmlFor="core-skills">
                    <Input
                      id="core-skills"
                      value={formData.skills.core}
                      onChange={(event) => updateSkills("core", event.target.value)}
                      placeholder="Pisahkan dengan koma, contoh: UX Research, Prototyping"
                    />
                  </Field>
                  <Field label="Tools" htmlFor="tools">
                    <Input
                      id="tools"
                      value={formData.skills.tools}
                      onChange={(event) => updateSkills("tools", event.target.value)}
                      placeholder="Contoh: Figma, Notion, Jira"
                    />
                  </Field>
                  <Field label="Bahasa" htmlFor="languages">
                    <Input
                      id="languages"
                      value={formData.skills.languages}
                      onChange={(event) =>
                        updateSkills("languages", event.target.value)
                      }
                      placeholder="Contoh: Bahasa Indonesia, English"
                    />
                  </Field>
                  <Field label="Sertifikasi" htmlFor="certifications">
                    <Textarea
                      id="certifications"
                      value={formData.skills.certifications}
                      onChange={(event) =>
                        updateSkills("certifications", event.target.value)
                      }
                      placeholder="Tulis sertifikasi atau pelatihan relevan"
                      rows={3}
                    />
                  </Field>
                  <Field label="Minat / Aktivitas" htmlFor="interests">
                    <Textarea
                      id="interests"
                      value={formData.skills.interests}
                      onChange={(event) =>
                        updateSkills("interests", event.target.value)
                      }
                      placeholder="Contoh: Mentoring komunitas designer"
                      rows={3}
                    />
                  </Field>
                </div>
              )}

              {stepIndex === 3 && (
                <div className="space-y-6">
                  <AlertBox
                    title="Siap diunduh dalam format PDF"
                    description="Pastikan seluruh detail sudah tepat. Kamu bisa kembali ke langkah sebelumnya kapan saja."
                  />
                  <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm text-slate-600">
                    <p className="font-medium text-slate-700">Checklist cepat:</p>
                    <ul className="mt-2 list-disc pl-5">
                      <li>Nama dan kontak sudah terbaru.</li>
                      <li>Pengalaman utama mencantumkan angka pencapaian.</li>
                      <li>Skill menggambarkan kekuatan utama sesuai posisi.</li>
                    </ul>
                  </div>
                  <Card className="border-slate-200 bg-white">
                    <CardHeader>
                      <CardTitle className="text-base">Target Pekerjaan</CardTitle>
                      <CardDescription>
                        Masukkan deskripsi pekerjaan atau kata kunci utama yang ingin kamu tonjolkan.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid gap-4 sm:grid-cols-2">
                        <Field label="Posisi/Judul" htmlFor="job-title">
                          <Input
                            id="job-title"
                            value={jobTarget.title}
                            onChange={(event) => updateJobTarget("title", event.target.value)}
                            placeholder="Contoh: Senior Product Designer"
                          />
                        </Field>
                        <Field label="Kata kunci" htmlFor="job-keywords">
                          <Input
                            id="job-keywords"
                            value={jobTarget.keywords}
                            onChange={(event) => updateJobTarget("keywords", event.target.value)}
                            placeholder="Pisahkan dengan koma, contoh: onboarding, analytics, stakeholder"
                          />
                        </Field>
                      </div>
                      <Field
                        label="Deskripsi pekerjaan"
                        htmlFor="job-description"
                      >
                        <Textarea
                          id="job-description"
                          value={jobTarget.description}
                          onChange={(event) => updateJobTarget("description", event.target.value)}
                          placeholder="Tempelkan ringkasan tanggung jawab dan requirement dari lowongan yang kamu incar."
                          rows={5}
                        />
                      </Field>
                    </CardContent>
                  </Card>
                  <Card className="border-slate-200 bg-white">
                    <CardHeader>
                      <CardTitle className="text-base">Scan CV-mu</CardTitle>
                      <CardDescription>
                        Dapatkan skor cepat berdasarkan kelengkapan profil, pengalaman, dan kata kunci.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-5">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                          type="button"
                          onClick={handleScoreCV}
                          disabled={scoring}
                          className="w-full sm:w-auto"
                        >
                          {scoring ? "Menilai..." : "Scan CV Sekarang"}
                        </Button>
                        {scoreReport && (
                          <div className="flex items-center gap-3 text-left sm:text-right">
                            <div>
                    <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
                                Skor keseluruhan
                              </p>
                              <p className="text-3xl font-semibold text-slate-900">
                                {scoreReport.score}
                              </p>
                            </div>
                            <p className="max-w-xs text-xs text-slate-500">
                              {scoreReport.summary}
                            </p>
                          </div>
                        )}
                      </div>
                      {scoreError && <p className="text-sm text-rose-600">{scoreError}</p>}
                      {scoreReport && (
                        <div className="space-y-4">
                          {scoreReport.buckets.map((bucket) => {
                            const percent = bucket.max === 0 ? 0 : Math.round((bucket.score / bucket.max) * 100);
                            return (
                              <div key={bucket.id} className="space-y-1">
                                <div className="flex items-center justify-between text-xs font-medium text-slate-500">
                                  <span>{bucket.label}</span>
                                  <span>
                                    {bucket.score}/{bucket.max}
                                  </span>
                                </div>
                                <div className="h-1.5 rounded-full bg-slate-200">
                                  <div
                                    className="h-full rounded-full bg-slate-900 transition-all"
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                                {bucket.tips.slice(0, 2).map((tip) => (
                                  <p key={tip} className="text-xs text-slate-500">
                                    • {tip}
                                  </p>
                                ))}
                              </div>
                            );
                          })}
                          {scoreReport.matchAnalysis && (
                            <MatchAnalysis analysis={scoreReport.matchAnalysis} />
                          )}
                        </div>
                      )}
                </CardContent>
              </Card>

                  <Card className="border-slate-200 bg-white">
                    <CardHeader>
                      <CardTitle className="text-base">Versi CV</CardTitle>
                      <CardDescription>
                        Simpan snapshot CV-mu untuk bereksperimen tanpa kehilangan versi sebelumnya.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <Button
                          type="button"
                          variant="secondary"
                          className="w-full sm:w-auto"
                          onClick={handleSaveVersion}
                          disabled={loadingVersions}
                        >
                          {loadingVersions ? "Menyimpan..." : "Simpan sebagai versi"}
                        </Button>
                        {versions.length > 0 && (
                          <p className="text-xs text-slate-500">
                            {versions.length} versi tersimpan.
                          </p>
                        )}
                      </div>
                      {versionError && <p className="text-sm text-rose-600">{versionError}</p>}
                      {loadingVersions ? (
                        <p className="text-sm text-slate-500">Memuat versi sebelumnya...</p>
                      ) : versions.length === 0 ? (
                        <p className="text-sm text-slate-500">Belum ada versi tersimpan.</p>
                      ) : (
                        <ul className="space-y-3">
                          {versions.map((version) => (
                            <li
                              key={version.id}
                              className="flex flex-col gap-2 rounded-lg border border-slate-200 p-3 text-sm sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div>
                                <p className="font-medium text-slate-700">
                                  {new Date(version.created_at).toLocaleString()}
                                </p>
                                {version.score?.score !== undefined && (
                                  <p className="text-xs text-slate-500">
                                    Skor {version.score.score}
                                  </p>
                                )}
                              </div>
                              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:gap-3">
                                <Button
                                  type="button"
                                  variant="outline"
                                  className="w-full sm:w-auto"
                                  onClick={() => handleCompareVersion(version)}
                                >
                                  Bandingkan
                                </Button>
                                <Button
                                  type="button"
                                  variant="ghost"
                                  className="w-full sm:w-auto"
                                  onClick={() => handleRestoreVersion(version)}
                                >
                                  Gunakan versi ini
                                </Button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}
                      {compareReport && compareVersion && (
                        <ComparePanel
                          report={compareReport}
                          version={compareVersion}
                          onClose={handleCloseCompare}
                        />
                      )}
                    </CardContent>
                  </Card>

                  <Card className="border-slate-200 bg-white">
                    <CardHeader>
                      <CardTitle className="text-base">Unduh CV kamu</CardTitle>
                      <CardDescription>
                        Kami akan men-generate PDF berdasarkan data terakhir yang kamu isi tanpa perlu refresh.
                      </CardDescription>
                    </CardHeader>
                    <CardFooter className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <Button
                        type="button"
                        onClick={handleDownload}
                        disabled={downloading}
                        className="w-full sm:w-auto"
                      >
                        {downloading ? "Menyiapkan..." : "Download PDF"}
                      </Button>
                      <p className="text-xs text-slate-500">
                        Pastikan kamu sudah login. File akan otomatis terunduh.
                      </p>
                    </CardFooter>
                  </Card>
                  {downloadError && (
                    <p className="text-sm text-rose-600">{downloadError}</p>
                  )}
                  {downloadSuccess && (
                    <p className="text-sm text-emerald-600">
                      Berhasil! Cek folder unduhanmu.
                    </p>
                  )}
                </div>
              )}

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    onClick={previousStep}
                    disabled={stepIndex === 0}
                  >
                    Kembali
                  </Button>
                  {stepIndex < steps.length - 1 && (
                    <Button type="submit">Lanjut</Button>
                  )}
                </div>
                {stepIndex < steps.length - 1 && (
                  <button
                    type="button"
                    className="text-sm text-slate-500 underline-offset-4 hover:underline"
                    onClick={() => {
                      const reviewIndex = steps.length - 1;
                      setMaxVisitedStep((prev) => Math.max(prev, reviewIndex));
                      setStepIndex(reviewIndex);
                    }}
                  >
                    Lewati ke review
                  </button>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="border-slate-200 bg-slate-100/70 shadow-inner">
          <CardHeader>
            <CardTitle>Preview CV</CardTitle>
            <CardDescription>
              Tampilannya menyesuaikan otomatis setiap kali kamu memperbarui data.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ResumePreview data={formData} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

type StepTimelineProps = {
  steps: Array<{ title: string; caption: string }>;
  activeIndex: number;
  maxVisitedIndex: number;
  onStepClick: (index: number) => void;
};

function StepTimeline({ steps, activeIndex, maxVisitedIndex, onStepClick }: StepTimelineProps) {
  return (
    <div className="overflow-x-auto">
      <ol className="grid min-w-full gap-4 rounded-2xl border border-slate-200 bg-white/70 p-4 sm:grid-cols-2 lg:flex lg:gap-6">
        {steps.map((step, index) => {
          const status =
            index === activeIndex ? "current" : index < activeIndex ? "done" : "upcoming";
          const isClickable = index <= maxVisitedIndex;

          return (
            <li key={step.title} className="flex min-w-[200px] flex-1">
              <button
                type="button"
                onClick={() => isClickable && onStepClick(index)}
                disabled={!isClickable}
                className={cn(
                  "grid h-full w-full grid-cols-[auto_1fr] items-center gap-3 rounded-xl border p-4 text-left transition-all",
                  status === "current" && "border-slate-900 bg-slate-900 text-white shadow-lg",
                  status === "done" && "border-slate-300 bg-white text-slate-700",
                  status === "upcoming" && "border-slate-200 bg-slate-100 text-slate-500/80",
                  !isClickable && "cursor-not-allowed opacity-70",
                )}
              >
                <div
                  className={cn(
                    "flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold",
                    status === "current" && "bg-white text-slate-900",
                    status === "done" && "bg-slate-900 text-white",
                    status === "upcoming" && "bg-slate-200 text-slate-500",
                  )}
                >
                  {index + 1}
                </div>
                <div className="flex flex-col">
                  <p className="text-sm font-semibold leading-tight">{step.title}</p>
                  <p className="text-xs text-slate-500">{step.caption}</p>
                </div>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

type FieldProps = {
  label: string;
  htmlFor: string;
  children: ReactNode;
  className?: string;
};

function Field({ label, htmlFor, children, className }: FieldProps) {
  return (
    <div className={className}>
      <Label htmlFor={htmlFor}>{label}</Label>
      <div className="mt-2">{children}</div>
    </div>
  );
}

type AlertBoxProps = {
  title: string;
  description: string;
};

function AlertBox({ title, description }: AlertBoxProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-100/60 p-5">
      <p className="text-sm font-semibold text-slate-700">{title}</p>
      <p className="mt-2 text-sm text-slate-600">{description}</p>
    </div>
  );
}

type ResumePreviewProps = {
  data: ResumeFormData;
};

type ResumePreviewProps = {
  data: ResumeFormData;
};

function ResumePreview({ data }: ResumePreviewProps) {
  const { profile, experiences, education, projects, organizations, certificates, skills, jobTarget } = data;
  const contactItems = [
    profile.email,
    profile.phone,
    profile.location,
    profile.website,
    profile.linkedin,
  ].filter(Boolean);

  return (
    <div className="mx-auto w-full max-w-[794px] rounded-xl border border-slate-200 bg-white shadow-xl">
      <div className="px-10 py-12">
        <header>
          <h3 className="text-[32px] font-semibold text-slate-900">
            {profile.fullName || "Nama Lengkap"}
          </h3>
          <p className="mt-1 text-lg text-slate-500">
            {profile.headline || "Headline profesional"}
          </p>
          {contactItems.length > 0 && (
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs uppercase tracking-[0.18em] text-slate-500">
              {contactItems.map((item) => (
                <span key={item}>{item}</span>
              ))}
            </div>
          )}
        </header>

        <div className="mt-8 space-y-8">
          {(jobTarget.title || jobTarget.description || jobTarget.keywords) && (
            <ResumeSection title="Target Pekerjaan" isFirst>
              <div className="space-y-2 text-sm text-slate-600">
                {jobTarget.title && <p className="font-medium text-slate-800">{jobTarget.title}</p>}
                {jobTarget.description && <p>{jobTarget.description}</p>}
                {jobTarget.keywords && (
                  <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                    Kata kunci: {jobTarget.keywords}
                  </p>
                )}
              </div>
            </ResumeSection>
          )}

          <ResumeSection
            title="Ringkasan"
            isFirst={!(jobTarget.title || jobTarget.description || jobTarget.keywords)}
          >
            <p className="text-sm leading-relaxed text-slate-600">
              {profile.summary ||
                "Tuliskan ringkasan singkat mengenai pengalaman dan nilai tambahmu."}
            </p>
          </ResumeSection>

          <ResumeSection title="Pengalaman">
            {experiences.filter(hasExperienceContent).length === 0 ? (
              <p className="text-sm text-slate-500">
                Isi pengalaman kerjamu beserta pencapaian terukur.
              </p>
            ) : (
              <div className="space-y-4">
                {experiences.filter(hasExperienceContent).map((experience) => (
                  <div key={experience.id} className="space-y-2">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">
                          {experience.position || "Posisi"}
                        </p>
                        <p className="text-xs text-slate-500">
                          {experience.company || "Perusahaan"}
                        </p>
                      </div>
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                        {[experience.start, experience.end].filter(Boolean).join(" – ") ||
                          "Tahun"}
                      </p>
                    </div>
                    {experience.summary && (
                      <p className="text-sm text-slate-600">{experience.summary}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </ResumeSection>

          <ResumeSection title="Pendidikan">
            {education.filter(hasEducationContent).length === 0 ? (
              <p className="text-sm text-slate-500">
                Tambahkan latar pendidikan, pelatihan, atau bootcamp.
              </p>
            ) : (
              <div className="space-y-3">
                {education.filter(hasEducationContent).map((item) => (
                  <div key={item.id} className="space-y-1">
                    <p className="text-sm font-semibold text-slate-800">
                      {item.institution || "Institusi"}
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.degree || "Gelar / Program"}
                    </p>
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">
                      {[item.start, item.end].filter(Boolean).join(" – ") || "Tahun"}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </ResumeSection>

          <ResumeSection title="Keahlian">
            <div className="grid gap-6 sm:grid-cols-2">
              <PreviewList title="Core Skills" values={splitValues(skills.core)} />
              <PreviewList title="Tools" values={splitValues(skills.tools)} />
              <PreviewList title="Bahasa" values={splitValues(skills.languages)} />
              <PreviewList title="Sertifikasi" values={splitValues(skills.certifications)} />
              <PreviewList title="Minat" values={splitValues(skills.interests)} />
            </div>
          </ResumeSection>

          <ResumeSection title="Proyek">
            {projects.filter(hasProjectContent).length === 0 ? (
              <p className="text-sm text-slate-500">Tambahkan proyek yang paling relevan untuk memamerkan kemampuanmu.</p>
            ) : (
              <div className="space-y-4">
                {projects.filter(hasProjectContent).map((project) => (
                  <div key={project.id} className="space-y-2">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{project.name || "Nama Proyek"}</p>
                        <p className="text-xs text-slate-500">{project.role || "Peran"}</p>
                      </div>
                    {project.link && (
                      <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{project.link}</p>
                    )}
                    </div>
                    {project.summary && (<p className="text-sm text-slate-600">{project.summary}</p>)}
                  </div>
                ))}
              </div>
            )}
          </ResumeSection>

          <ResumeSection title="Organisasi">
            {organizations.filter(hasOrganizationContent).length === 0 ? (
              <p className="text-sm text-slate-500">Cantumkan pengalaman organisasi untuk memperkuat narasi kepemimpinanmu.</p>
            ) : (
              <div className="space-y-4">
                {organizations.filter(hasOrganizationContent).map((org) => (
                  <div key={org.id} className="space-y-2">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{org.name || "Organisasi"}</p>
                        <p className="text-xs text-slate-500">{org.position || "Posisi"}</p>
                      </div>
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{[org.start, org.end].filter(Boolean).join(" – ") || "Tahun"}</p>
                    </div>
                    {org.summary && (<p className="text-sm text-slate-600">{org.summary}</p>)}
                  </div>
                ))}
              </div>
            )}
          </ResumeSection>

          <ResumeSection title="Sertifikat">
            {certificates.filter(hasCertificateContent).length === 0 ? (
              <p className="text-sm text-slate-500">Daftarkan sertifikasi penting agar kredibilitasmu semakin kuat.</p>
            ) : (
              <div className="space-y-4">
                {certificates.filter(hasCertificateContent).map((cert) => (
                  <div key={cert.id} className="space-y-1">
                    <div className="flex flex-col justify-between gap-2 sm:flex-row">
                      <div>
                        <p className="text-sm font-semibold text-slate-800">{cert.title || "Judul Sertifikat"}</p>
                        <p className="text-xs text-slate-500">{cert.issuer || "Penyelenggara"}</p>
                      </div>
                    <p className="text-xs uppercase tracking-[0.18em] text-slate-500">{cert.year || "Tahun"}</p>
                    </div>
                    {cert.summary && (<p className="text-sm text-slate-600">{cert.summary}</p>)}
                  </div>
                ))}
              </div>
            )}
          </ResumeSection>
        </div>
      </div>
    </div>
  );
}

function SectionTitle({ children }: { children: ReactNode }) {
  return <h4 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">{children}</h4>;
}

type ResumeSectionProps = {
  title: string;
  children: ReactNode;
  isFirst?: boolean;
};

function ResumeSection({ title, children, isFirst = false }: ResumeSectionProps) {
  return (
    <section
      className={cn(
        "space-y-3 border-t border-slate-200 pt-6",
        isFirst && "border-t-0 pt-0",
      )}
    >
      <SectionTitle>{title}</SectionTitle>
      <div className="space-y-3">{children}</div>
    </section>
  );
}

function SaveIndicator({
  status,
  lastSavedAt,
  loading,
}: {
  status: "idle" | "saving" | "saved" | "error";
  lastSavedAt: string | null;
  loading: boolean;
}) {
  if (loading) {
    return <span className="text-xs text-slate-500">Memuat data tersimpan...</span>;
  }

  if (status === "saving") {
    return <span className="text-xs text-slate-500">Menyimpan...</span>;
  }

  if (status === "saved" && lastSavedAt) {
    const time = new Date(lastSavedAt).toLocaleTimeString();
    return <span className="text-xs text-emerald-600">Tersimpan {time}</span>;
  }

  if (status === "error") {
    return <span className="text-xs text-rose-600">Gagal menyimpan otomatis</span>;
  }

  return null;
}

function MatchAnalysis({ analysis }: { analysis: CVMatchAnalysis }) {
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="flex items-center justify-between text-xs font-medium">
        <span className="text-slate-600">Kesesuaian kata kunci</span>
        <span className="text-slate-900">{analysis.coverage}%</span>
      </div>
      {analysis.matched.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500">Tercover:</p>
          <div className="flex flex-wrap gap-2">
            {analysis.matched.map((keyword) => (
              <span key={keyword} className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-700">
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}
      {analysis.missing.length > 0 && (
        <div className="space-y-1">
          <p className="text-xs font-semibold text-slate-500">Belum muncul:</p>
          <div className="flex flex-wrap gap-2">
            {analysis.missing.map((keyword) => (
              <span key={keyword} className="rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-600">
                {keyword}
              </span>
            ))}
          </div>
        </div>
      )}
      {analysis.missing.length === 0 && analysis.matched.length === 0 && (
        <p className="text-xs text-slate-500">Tambahkan kata kunci pekerjaan untuk menilai kesesuaian otomatis.</p>
      )}
    </div>
  );
}

function buildCompareReport(
  current: ResumeFormData,
  version: ResumeVersion,
  currentScore: CVScoreReport | null,
): CompareReport {
  const currentExp = new Set(current.experiences.map(formatExperienceEntry));
  const versionData = normalizeFormData(version.data);
  const versionExp = new Set(versionData.experiences.map(formatExperienceEntry));
  const experienceAdded = [...versionExp].filter((item) => !currentExp.has(item));
  const experienceRemoved = [...currentExp].filter((item) => !versionExp.has(item));

  const currentSkills = collectSkillsSet(current.skills);
  const versionSkills = collectSkillsSet(versionData.skills);
  const skillsAdded = [...versionSkills].filter((item) => !currentSkills.has(item));
  const skillsRemoved = [...currentSkills].filter((item) => !versionSkills.has(item));

  const currentProjects = collectProjectsSet(current.projects);
  const versionProjects = collectProjectsSet(versionData.projects);
  const projectsAdded = [...versionProjects].filter((item) => !currentProjects.has(item));
  const projectsRemoved = [...currentProjects].filter((item) => !versionProjects.has(item));

  const notes: string[] = [];
  if (current.jobTarget.title.trim() !== versionData.jobTarget.title.trim()) {
    notes.push("Judul target pekerjaan diperbarui.");
  }
  if (current.jobTarget.description.trim() !== versionData.jobTarget.description.trim()) {
    notes.push("Deskripsi job target mengalami perubahan.");
  }
  if (current.jobTarget.keywords.trim() !== versionData.jobTarget.keywords.trim()) {
    notes.push("Kata kunci job target diperbarui.");
  }

  if (projectsRemoved.length) {
    notes.push("Beberapa proyek sebelumnya tidak ada di versi ini.");
  }
  if (experienceAdded.length === 0 && experienceRemoved.length === 0 && skillsAdded.length === 0 && skillsRemoved.length === 0 && projectsAdded.length === 0 && projectsRemoved.length === 0 && notes.length === 0) {
    notes.push("Tidak ada perbedaan signifikan dibanding versi saat ini.");
  }

  const summaryParts: string[] = [];
  if (experienceAdded.length) summaryParts.push(`+${experienceAdded.length} pengalaman baru`);
  if (experienceRemoved.length) summaryParts.push(`-${experienceRemoved.length} pengalaman`);
  if (skillsAdded.length) summaryParts.push(`+${skillsAdded.length} skill baru`);
  if (skillsRemoved.length) summaryParts.push(`-${skillsRemoved.length} skill`);
  if (projectsAdded.length) summaryParts.push(`+${projectsAdded.length} proyek`);
  if (projectsRemoved.length) summaryParts.push(`-${projectsRemoved.length} proyek`);

  const summary = summaryParts.length
    ? summaryParts.join(", ")
    : "Perbedaan minimal antara versi ini dan CV saat ini.";

  return {
    versionId: version.id,
    createdAt: version.created_at,
    summary,
    currentScore: currentScore?.score ?? null,
    versionScore: version.score?.score ?? null,
    experience: {
      added: experienceAdded,
      removed: experienceRemoved,
    },
    skills: {
      added: skillsAdded,
      removed: skillsRemoved,
    },
    projects: {
      added: projectsAdded,
      removed: projectsRemoved,
    },
    notes,
  };
}

function formatExperienceEntry(experience: ResumeExperience) {
  const role = experience.position.trim() || "Peran";
  const company = experience.company.trim() || "Perusahaan";
  return `${role} @ ${company}`.trim();
}

function collectSkillsSet(skills: ResumeFormData["skills"]) {
  return new Set(
    [
      ...splitValues(skills.core),
      ...splitValues(skills.tools),
      ...splitValues(skills.languages),
      ...splitValues(skills.certifications),
    ].map((item) => item.toLowerCase()),
  );
}

function collectProjectsSet(projects: ResumeProject[]) {
  return new Set(projects.map((project) => project.name.trim()).filter(Boolean));
}

function ComparePanel({ report, onClose }: { report: CompareReport; onClose: () => void }) {
  return (
    <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">
            Versi {new Date(report.createdAt).toLocaleString()}
          </p>
          <p className="text-sm font-semibold text-slate-700">{report.summary}</p>
          <p className="text-xs text-slate-500">
            Skor saat ini {report.currentScore ?? "-"} vs {report.versionScore ?? "-"}
          </p>
        </div>
        <button
          type="button"
          className="text-xs text-slate-500 underline-offset-4 hover:underline"
          onClick={onClose}
        >
          Tutup
        </button>
      </div>
      {report.experience.added.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500">Pengalaman baru</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
            {report.experience.added.map((item) => (
              <li key={`exp-added-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {report.experience.removed.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500">Pengalaman yang dihapus</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
            {report.experience.removed.map((item) => (
              <li key={`exp-removed-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {(report.skills.added.length > 0 || report.skills.removed.length > 0) && (
        <div className="space-y-2">
          <p className="text-xs font-semibold text-slate-500">Perubahan skill</p>
          <div className="flex flex-wrap gap-2">
            {report.skills.added.map((skill) => (
              <span
                key={`skill-added-${skill}`}
                className="rounded-full bg-emerald-100 px-2.5 py-1 text-xs text-emerald-700"
              >
                + {skill}
              </span>
            ))}
            {report.skills.removed.map((skill) => (
              <span
                key={`skill-removed-${skill}`}
                className="rounded-full bg-rose-100 px-2.5 py-1 text-xs text-rose-600"
              >
                - {skill}
              </span>
            ))}
          </div>
        </div>
      )}
      {report.projects.added.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500">Proyek baru</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
            {report.projects.added.map((item) => (
              <li key={`project-added-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {report.projects.removed.length > 0 && (
        <div>
          <p className="text-xs font-semibold text-slate-500">Proyek yang dihapus</p>
          <ul className="mt-1 list-disc pl-5 text-xs text-slate-600">
            {report.projects.removed.map((item) => (
              <li key={`project-removed-${item}`}>{item}</li>
            ))}
          </ul>
        </div>
      )}
      {report.notes.length > 0 && (
        <ul className="space-y-1 text-xs text-slate-500">
          {report.notes.map((note) => (
            <li key={`note-${note}`}>• {note}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

type PreviewListProps = {
  title: string;
  values: string[];
};

function PreviewList({ title, values }: PreviewListProps) {
  if (values.length === 0) {
    return null;
  }

  return (
    <div>
      <p className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">
        {title}
      </p>
      <div className="mt-2 flex flex-wrap gap-2">
        {values.map((value) => (
          <span
            key={`${title}-${value}`}
            className="inline-flex items-center rounded-full border border-slate-200 px-3 py-1 text-xs text-slate-600"
          >
            {value}
          </span>
        ))}
      </div>
    </div>
  );
}

function splitValues(text: string) {
  return text
    .split(/[,\n]/)
    .map((item) => item.trim())
    .filter(Boolean);
}

function hasExperienceContent(experience: ResumeExperience) {
  return (
    experience.position.trim() !== "" ||
    experience.company.trim() !== "" ||
    experience.summary.trim() !== ""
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

async function extractErrorMessage(response: Response) {
  try {
    const contentType = response.headers.get("content-type") || "";
    if (contentType.includes("application/json")) {
      const data = await response.json();
      if (data && typeof data.message === "string") {
        return data.message;
      }
    }
  } catch (error) {
    console.error("Failed to parse error response", error);
  }

  return response.statusText;
}
