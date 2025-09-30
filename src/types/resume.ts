export type ResumeExperience = {
  id: string;
  position: string;
  company: string;
  start: string;
  end: string;
  summary: string;
};

export type ResumeEducation = {
  id: string;
  institution: string;
  degree: string;
  start: string;
  end: string;
};

export type ResumeProfile = {
  fullName: string;
  headline: string;
  summary: string;
  email: string;
  phone: string;
  location: string;
  website: string;
  linkedin: string;
};

export type ResumeSkills = {
  core: string;
  tools: string;
  languages: string;
  certifications: string;
  interests: string;
};

export type ResumeJobTarget = {
  title: string;
  description: string;
  keywords: string;
};


export type ResumeProject = {
  id: string;
  name: string;
  role: string;
  link: string;
  summary: string;
};

export type ResumeOrganization = {
  id: string;
  name: string;
  position: string;
  start: string;
  end: string;
  summary: string;
};

export type ResumeCertificate = {
  id: string;
  title: string;
  issuer: string;
  year: string;
  summary: string;
};

export type ResumeFormData = {
  profile: ResumeProfile;
  experiences: ResumeExperience[];
  education: ResumeEducation[];
  projects: ResumeProject[];
  organizations: ResumeOrganization[];
  certificates: ResumeCertificate[];
  skills: ResumeSkills;
  jobTarget: ResumeJobTarget;
};
