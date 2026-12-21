import { ExternalLink } from 'lucide-react';

const sourceRepository = 'https://github.com/deveshh12/AI-Portfolio-Assistant';

export function SiteCredit() {
  return <span className="site-credit">Built with React, FastAPI and Groq. <a href={sourceRepository} target="_blank" rel="noreferrer">View source <ExternalLink size={12} aria-hidden="true" /></a></span>;
}
