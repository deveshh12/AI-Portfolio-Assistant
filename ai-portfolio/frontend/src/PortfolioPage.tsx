import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDown, ArrowUpRight, BriefcaseBusiness, Code2, Download, ExternalLink, GraduationCap, MapPin, Moon, Sparkles, Sun } from 'lucide-react';
import { fetchProfile } from './profile/api';
import { fallbackProfile } from './profile/fallback';
import type { Profile } from './profile/types';
import { Link, useNavigate } from 'react-router-dom';

const navLinks = [{ id: 'about', label: 'About' }, { id: 'projects', label: 'Projects' }, { id: 'journey', label: 'Experience' }, { id: 'contact', label: 'Contact' }];
const skillGroups: { key: keyof Profile['skills']; label: string; note: string }[] = [
  { key: 'languages', label: 'Languages', note: 'The building blocks' },
  { key: 'frameworks', label: 'Frameworks', note: 'Where ideas take shape' },
  { key: 'tools', label: 'Tools', note: 'Part of the daily craft' },
  { key: 'concepts', label: 'Concepts', note: 'How I think about software' },
];

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => localStorage.getItem('portfolio-theme') === 'light' ? 'light' : 'dark');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('portfolio-theme', theme); }, [theme]);
  return { theme, toggle: () => setTheme((value) => value === 'dark' ? 'light' : 'dark') };
}
function Reveal({ children, className = '', delay = 0 }: { children: React.ReactNode; className?: string; delay?: number }) {
  const reduceMotion = useReducedMotion();
  return <motion.div className={className} initial={reduceMotion ? false : { opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.12 }} transition={{ duration: reduceMotion ? 0 : 0.58, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}
function SectionTitle({ index, label, title, copy }: { index: string; label: string; title: React.ReactNode; copy: string }) {
  return <div className="portfolio-section-title"><span className="p-eyebrow"><span>{index}</span>{label}</span><h2>{title}</h2><p>{copy}</p></div>;
}
function hasUrl(value?: string | null): value is string { return Boolean(value && /^https?:\/\//i.test(value)); }
function deriveStats(profile: Profile) {
  const gpa = profile.education[0]?.cgpa.match(/\d+(?:\.\d+)?/)?.[0];
  const problemAchievement = profile.achievements.find((item) => /DSA problems solved/i.test(item));
  const solved = problemAchievement?.match(/\d+\+?\s+DSA problems solved/i)?.[0].replace(/\s+DSA problems solved/i, '');
  const competition = profile.achievements.find((item) => /semi-finalist/i.test(item));
  const competitionValue = competition?.split(':')[0].replace(/^.*?:\s*/, '') || competition?.match(/\b[A-Z][A-Za-z0-9. ]+\b/)?.[0];
  const workshop = profile.experience.flatMap((item) => item.achievements).map((item) => item.match(/(\d+\+?)\s+students/i)?.[1]).find(Boolean);
  return [
    { value: gpa || String(profile.education.length), label: gpa ? 'CGPA through current semester' : 'Education records' },
    { value: solved || String(profile.projects.length), label: solved ? 'DSA problems solved' : 'Projects in portfolio' },
    { value: competitionValue || String(profile.experience.length), label: competition ? 'Competition milestone' : 'Experience entries' },
    { value: workshop || String(Object.values(profile.skills).reduce((sum, skills) => sum + skills.length, 0)), label: workshop ? 'Students in live workshop' : 'Skills in the toolkit' },
  ];
}
function SocialLinks({ profile, className = '' }: { profile: Profile; className?: string }) {
  const links = [
    { name: 'GitHub', href: profile.contact.github, icon: <Code2 size={17} /> },
    { name: 'LinkedIn', href: profile.contact.linkedin, icon: <span className="linkedin-mark" aria-hidden="true">in</span> },
    { name: 'LeetCode', href: profile.contact.leetcode, icon: <Code2 size={17} /> },
  ].filter((item) => hasUrl(item.href));
  return <div className={`social-links ${className}`}>{links.map((item) => <a key={item.name} href={item.href ?? undefined} target="_blank" rel="noreferrer" aria-label={`Open ${item.name} profile`} title={item.name}>{item.icon}</a>)}</div>;
}
function PortfolioNav({ profile, theme, toggle }: { profile: Profile; theme: 'dark' | 'light'; toggle: () => void }) {
  const [active, setActive] = useState('about');
  useEffect(() => {
    const sections = navLinks.map(({ id }) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver((entries) => { const entry = entries.filter((item) => item.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (entry) setActive(entry.target.id); }, { rootMargin: '-22% 0px -62% 0px', threshold: [0, 0.12, 0.35] });
    sections.forEach((section) => observer.observe(section)); return () => observer.disconnect();
  }, []);
  return <header className="portfolio-nav-wrap"><nav className="portfolio-nav" aria-label="Main navigation">
    <a className="portfolio-brand" href="#top" aria-label={`${profile.name} homepage`}><span className="portfolio-monogram">{profile.name.trim().slice(0, 1).toUpperCase()}</span><span>{profile.name.split(' ')[0]}<small>PORTFOLIO</small></span></a>
    <div className="portfolio-nav-links">{navLinks.map((link) => <a key={link.id} href={`#${link.id}`} className={active === link.id ? 'active' : ''} aria-current={active === link.id ? 'location' : undefined}>{link.label}</a>)}</div>
    <div className="portfolio-nav-right"><Link className="nav-contact-link match-nav-link" to="/match">Match a job <ArrowUpRight size={14} /></Link><button className="theme-toggle" onClick={toggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</button><a className="nav-contact-link portfolio-contact-link" href="#contact">Let’s talk <ArrowUpRight size={14} /></a></div>
  </nav></header>;
}
function ProjectCard({ project, index, total }: { project: Profile['projects'][number]; index: number; total: number }) {
  const navigate = useNavigate();
  const hues = ['project-art-indigo', 'project-art-violet', 'project-art-teal', 'project-art-rose'];
  return <article className="project-card">
    <div className={`project-art ${hues[index % hues.length]}`} aria-hidden="true"><div className="project-art-top"><span>SELECTED WORK</span><span>{String(index + 1).padStart(2, '0')} / {String(total).padStart(2, '0')}</span></div><div className="project-art-orbit orbit-large" /><div className="project-art-orbit orbit-small" /><div className="project-art-glass"><span>{project.id.replace(/-/g, ' ')}</span><ArrowUpRight size={18} /></div><div className="project-art-grid" /></div>
    <div className="project-body"><div className="project-title-row"><div><span className="project-kicker">PROJECT {String(index + 1).padStart(2, '0')}</span><h3>{project.name}</h3></div><span className="project-index">0{index + 1}</span></div><p className="project-description">{project.description}</p>
      <div className="project-tags">{project.tech_stack.map((tech) => <span className="project-tag" key={tech}>{tech}</span>)}</div>
      {project.highlights.length > 0 && <ul className="project-highlights">{project.highlights.slice(0, 3).map((highlight) => <li key={highlight}><span />{highlight}</li>)}</ul>}
      <div className="project-footer"><div className="project-links">{hasUrl(project.github_url) && <a href={project.github_url} target="_blank" rel="noreferrer"><Code2 size={15} /> GitHub <ExternalLink size={12} /></a>}{hasUrl(project.live_url) && <a href={project.live_url} target="_blank" rel="noreferrer">Live site <ArrowUpRight size={13} /></a>}</div><button className="ask-project" type="button" onClick={() => navigate('/chat', { state: { question: `Tell me about ${project.name}.` } })}>Ask AI about this project <Sparkles size={13} /></button></div>
    </div>
  </article>;
}

export default function PortfolioPage() {
  const { theme, toggle } = useTheme();
  const reduceMotion = useReducedMotion();
  const [profile, setProfile] = useState<Profile>(fallbackProfile);
  const [offline, setOffline] = useState(false);
  const [taglineIndex, setTaglineIndex] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    fetchProfile(controller.signal).then(setProfile).catch(() => { if (!controller.signal.aborted) setOffline(true); });
    return () => controller.abort();
  }, []);
  useEffect(() => { document.title = `${profile.name} — Portfolio`; }, [profile.name]);
  const taglines = useMemo(() => {
    const stack = [...profile.skills.frameworks, ...profile.skills.languages].slice(0, 4);
    return stack.length ? stack.map((skill) => `Building with ${skill}`) : ['Building useful things', 'Thoughtful by design', 'Always learning'];
  }, [profile.skills.frameworks, profile.skills.languages]);
  useEffect(() => {
    if (reduceMotion || taglines.length < 2) return;
    const timer = window.setInterval(() => setTaglineIndex((value) => (value + 1) % taglines.length), 3000);
    return () => window.clearInterval(timer);
  }, [reduceMotion, taglines.length]);
  const stats = deriveStats(profile);

  return <div className="portfolio-app" id="top"><PortfolioNav profile={profile} theme={theme} toggle={toggle} />
    {offline && <div className="offline-note" role="status">Showing the offline preview. Profile data will load from the API when it’s available.</div>}
    <main>
      <section className="portfolio-hero"><div className="hero-mesh" aria-hidden="true"><div className="mesh-glow mesh-glow-a" /><div className="mesh-glow mesh-glow-b" /><div className="mesh-grid" /></div><div className="portfolio-container hero-container">
        <Reveal className="portfolio-hero-content"><div className="availability"><span className="profile-pill">{profile.headline}</span><span className="hero-location"><MapPin size={13} />{profile.location}</span></div><h1>Hi, I’m<br /><span className="hero-name">{profile.name}<i>.</i></span></h1><div className="hero-role"><AnimatePresence mode="wait"><motion.span key={taglines[taglineIndex]} initial={reduceMotion ? false : { opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -9 }} transition={{ duration: reduceMotion ? 0 : 0.32 }}>{taglines[taglineIndex]}.</motion.span></AnimatePresence></div><p className="portfolio-summary">{profile.summary}</p><div className="portfolio-hero-actions"><Link className="portfolio-button button-primary" to="/chat">Chat with my AI <Sparkles size={15} /></Link><a className="portfolio-button button-ghost" href="/resume.pdf" download>Download resume <Download size={15} /></a></div><div className="hero-social-row"><SocialLinks profile={profile} /><span className="hero-social-caption">FIND ME AROUND THE WEB</span></div></Reveal>
        <Reveal delay={0.13} className="hero-chat-panel"><div className="chat-head"><span className="chat-avatar">{profile.name.trim().slice(0, 1).toUpperCase()}</span><div><strong>Ask {profile.name.split(' ')[0]}’s AI</strong><span><i /> Answers only from this profile</span></div><Sparkles size={15} /></div><div className="chat-messages"><div className="chat-user">What’s a project you’re proud of?</div><div className="chat-answer">{profile.projects[0] ? <><strong>{profile.projects[0].name}.</strong> {profile.projects[0].description}</> : 'Add project details to your profile and they’ll appear here.'}</div><div className="chat-user">What technologies do you use?</div><div className="chat-answer">{profile.skills.frameworks.slice(0, 4).join(', ') || 'Your skills will appear when the profile API is connected.'}</div></div><div className="chat-suggestions">{profile.projects.slice(0, 2).map((project) => <span key={project.id}>About {project.name}</span>)}</div><div className="chat-input" aria-label="AI chat preview"><span>Ask about projects, skills, experience...</span><span className="chat-send"><ArrowUpRight size={15} /></span></div><div className="chat-footnote">AI ASSISTANT PREVIEW <span>COMING SOON</span></div></Reveal>
        <a href="#about" className="scroll-cue" aria-label="Scroll to About"><span>SCROLL TO EXPLORE</span><ArrowDown size={14} /></a>
      </div><div className="portfolio-container hero-stats">{stats.map((stat, index) => <Reveal key={stat.label} delay={index * 0.06}><div className="hero-stat-card"><strong>{stat.value}</strong><span>{stat.label}</span></div></Reveal>)}</div></section>

      <section className="portfolio-section about-section" id="about"><div className="portfolio-container"><Reveal><SectionTitle index="01" label="A little about me" title={<>Curious mind.<br /><em>Careful maker.</em></>} copy="The short version, and a few things I’m proud of." /></Reveal><div className="about-layout about-copy-layout"><Reveal className="about-story"><span className="story-mark">“</span><p>{profile.summary}</p><div className="story-foot"><span><MapPin size={13} /> Based in {profile.location}</span><span className="story-line" /><span>SCROLL LESS. BUILD MORE.</span></div></Reveal><div className="about-highlights"><span className="p-eyebrow">A FEW THINGS I’M PROUD OF</span>{profile.achievements.slice(0, 3).map((achievement, index) => <div key={achievement}><span>{String(index + 1).padStart(2, '0')}</span>{achievement}</div>)}</div></div></div></section>

      <section className="portfolio-section skills-section" id="skills"><div className="portfolio-container"><Reveal><SectionTitle index="02" label="What I work with" title={<>A growing <em>toolkit.</em></>} copy="A few favorite tools, languages, and concepts I reach for to make good ideas real." /></Reveal><div className="skill-grid">{skillGroups.map((group, index) => <Reveal key={group.key} delay={index * 0.07}><article className="skill-card"><div className="skill-card-head"><span className="skill-icon">{index === 0 ? <Code2 size={17} /> : index === 1 ? <LayersIcon /> : index === 2 ? <Sparkles size={17} /> : <BriefcaseBusiness size={17} />}</span><span className="skill-count">{String(profile.skills[group.key].length).padStart(2, '0')}</span></div><h3>{group.label}</h3><p>{group.note}</p><div className="skill-badges">{profile.skills[group.key].map((skill) => <span key={skill}>{skill}</span>)}</div></article></Reveal>)}</div></div></section>

      <section className="portfolio-section projects-section" id="projects"><div className="portfolio-container"><Reveal><SectionTitle index="03" label="Selected work" title={<>Made with <em>intention.</em></>} copy="A selection of projects that taught me something new and solved a real problem." /></Reveal><div className="projects-grid">{profile.projects.map((project, index) => <Reveal key={project.id} delay={(index % 2) * 0.08}><ProjectCard project={project} index={index} total={profile.projects.length} /></Reveal>)}</div></div></section>

      <section className="portfolio-section journey-section" id="journey"><div className="portfolio-container"><Reveal><SectionTitle index="04" label="The path so far" title={<>Learning by <em>doing.</em></>} copy="The people and places that have shaped the work so far." /></Reveal><div className="journey-grid"><div className="timeline-column"><div className="timeline-heading"><span className="timeline-heading-icon"><BriefcaseBusiness size={16} /></span><div><span>CHAPTERS</span><h3>Experience</h3></div></div><div className="timeline">{profile.experience.map((item, index) => <Reveal key={`${item.company}-${item.duration}`} delay={index * 0.07}><article className="timeline-item"><span className="timeline-dot" /><span className="timeline-period">{item.duration}</span><h4>{item.role}</h4><span className="timeline-org">{item.company}</span><ul>{item.achievements.map((achievement) => <li key={achievement}>{achievement}</li>)}</ul></article></Reveal>)}</div></div>
        <div className="timeline-column"><div className="timeline-heading"><span className="timeline-heading-icon"><GraduationCap size={17} /></span><div><span>FOUNDATIONS</span><h3>Education</h3></div></div><div className="timeline">{profile.education.map((item, index) => <Reveal key={`${item.institution}-${item.years}`} delay={index * 0.07}><article className="timeline-item"><span className="timeline-dot" /><span className="timeline-period">{item.years}</span><h4>{item.degree}</h4><span className="timeline-org">{item.institution}</span><p className="timeline-detail">{item.cgpa}</p></article></Reveal>)}</div>{profile.certifications.length > 0 && <div className="certification-list"><span className="certification-label">CERTIFICATIONS</span>{profile.certifications.map((certification) => <span key={certification}>{certification}</span>)}</div>}</div></div></div></section>

      <section className="portfolio-section contact-section" id="contact"><div className="portfolio-container"><Reveal><div className="contact-panel"><div className="contact-decoration" aria-hidden="true"><div /><div /><div /></div><span className="p-eyebrow"><span>05</span> MAKE SOMETHING MATTER</span><h2>Have a good one<br />in <em>mind?</em></h2><p>I’m always up for a thoughtful conversation, a curious question, or a project worth caring about.</p><div className="contact-actions">{profile.contact.email && <a className="portfolio-button button-primary" href={`mailto:${profile.contact.email}`}>Say hello <ArrowUpRight size={15} /></a>}<SocialLinks profile={profile} /></div><span className="contact-mail">{profile.contact.email}</span></div></Reveal></div></section>
    </main><footer className="portfolio-footer"><div className="portfolio-container footer-inner"><a className="portfolio-brand" href="#top"><span className="portfolio-monogram">{profile.name.slice(0, 1).toUpperCase()}</span><span>{profile.name.split(' ')[0]}<small>PORTFOLIO</small></span></a><span>Designed with curiosity. Built with care.</span><span>LAST UPDATED <b>{profile.last_updated}</b></span></div></footer>
  </div>;
}
function LayersIcon() { return <span className="stacked-layers" aria-hidden="true"><span /><span /><span /></span>; }

