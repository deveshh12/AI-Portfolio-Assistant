/** Public profile shape returned by the FastAPI endpoint. */
export interface Contact { email: string; linkedin: string; github: string; leetcode?: string | null }
export interface Education { degree: string; institution: string; cgpa: string; years: string }
export interface Skills { languages: string[]; frameworks: string[]; tools: string[]; concepts: string[] }
export interface Project {
  id: string; name: string; description: string; tech_stack: string[]; highlights: string[];
  challenges: string; outcomes: string; github_url: string; live_url: string | null;
}
export interface Experience { role: string; company: string; duration: string; achievements: string[] }
export interface Profile {
  name: string; headline: string; summary: string; location: string; last_updated: string; resume_url: string;
  contact: Contact; education: Education[]; skills: Skills; projects: Project[];
  experience: Experience[]; certifications: string[]; achievements: string[];
}
