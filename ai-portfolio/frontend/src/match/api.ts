/** Structured response returned by POST /api/match. */
export interface MatchSkill { skill: string; evidence: string }
export interface MissingSkill { skill: string; importance: 'High' | 'Medium' | 'Low' }
export interface MatchReport {
  role_title: string;
  overall_score: number;
  verdict: 'Strong' | 'Good' | 'Partial' | 'Weak';
  matched_skills: MatchSkill[];
  missing_skills: MissingSkill[];
  strengths: string[];
  gaps: string[];
  honest_summary: string;
  suggested_questions: string[];
}

/** Request and validate the profile-to-role match report. */
export async function analyzeJobFit(jobDescription: string): Promise<MatchReport> {
  const baseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
  const response = await fetch(`${baseUrl}/api/match`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({ job_description: jobDescription }),
  });
  if (!response.ok) {
    const body = await response.json().catch(() => ({})) as { detail?: string };
    throw new Error(body.detail || `Fit analysis failed (${response.status}).`);
  }
  return await response.json() as MatchReport;
}
