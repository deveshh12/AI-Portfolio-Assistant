import type { Profile } from './types';

/** Neutral offline preview content; live personal details always come from the API. */
export const fallbackProfile: Profile = {
  name: 'Your Name',
  headline: 'Developer · Designer · Curious mind',
  summary: 'I enjoy turning thoughtful ideas into useful digital experiences. This offline preview is ready to connect to your portfolio profile.',
  location: 'Your location',
  last_updated: new Date().toISOString().slice(0, 10),
  contact: { email: '', linkedin: '', github: '', leetcode: '' },
  education: [],
  skills: {
    languages: ['TypeScript', 'JavaScript'],
    frameworks: ['React'],
    tools: ['Git'],
    concepts: ['Accessible interfaces'],
  },
  projects: [{
    id: 'example-project',
    name: 'Example project',
    description: 'A sample card shown while the profile API is offline.',
    tech_stack: ['React', 'TypeScript'],
    highlights: ['Connect the backend API to replace this sample with live portfolio content.'],
    challenges: '', outcomes: '', github_url: '', live_url: null,
  }],
  experience: [],
  certifications: [],
  achievements: [],
};
