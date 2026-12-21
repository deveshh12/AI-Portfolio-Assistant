import { lazy, Suspense, useEffect, useState } from 'react';
import { Link, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import { ArrowDownRight, ArrowRight, Check, Command, Copy, Layers3, Moon, Sparkles, Sun, Zap } from 'lucide-react';
import { ChatWidget } from './chat/ChatWidget';
import { ChatProvider } from './chat/useChat';
import { SiteCredit } from './SiteCredit';

const PortfolioPage = lazy(() => import('./PortfolioPage'));
const ChatPage = lazy(() => import('./chat/ChatPage'));
const MatchPage = lazy(() => import('./match/MatchPage'));

const navItems = [{ id: 'foundations', label: 'Foundations' }, { id: 'components', label: 'Components' }, { id: 'motion', label: 'Motion' }];
type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: 'primary' | 'ghost' };

function useTheme() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => localStorage.getItem('portfolio-theme') === 'light' ? 'light' : 'dark');
  useEffect(() => { document.documentElement.dataset.theme = theme; localStorage.setItem('portfolio-theme', theme); }, [theme]);
  return { theme, toggle: () => setTheme((current) => current === 'dark' ? 'light' : 'dark') };
}
function Button({ children, variant = 'primary', className = '', ...props }: ButtonProps) { return <button className={`button button-${variant} ${className}`} {...props}>{children}</button>; }
function Card({ children, className = '', ...props }: React.HTMLAttributes<HTMLElement>) { return <article className={`glass-card ${className}`} {...props}>{children}</article>; }
function Badge({ children, tone = 'neutral' }: { children: React.ReactNode; tone?: 'neutral' | 'accent' | 'success' }) { return <span className={`badge badge-${tone}`}>{children}</span>; }
function Section({ id, children, className = '' }: { id: string; children: React.ReactNode; className?: string }) { return <section id={id} className={`section-wrap ${className}`}>{children}</section>; }
function GradientText({ children }: { children: React.ReactNode }) { return <span className="gradient-text">{children}</span>; }
function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: React.ReactNode; description: string }) { return <div className="section-heading"><span className="eyebrow"><span className="eyebrow-line" />{eyebrow}</span><h2>{title}</h2><p>{description}</p></div>; }
function Reveal({ children, delay = 0, className = '' }: { children: React.ReactNode; delay?: number; className?: string }) {
  const reduceMotion = useReducedMotion();
  return <motion.div className={className} initial={reduceMotion ? false : { opacity: 0, y: 22 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.16 }} transition={{ duration: reduceMotion ? 0 : 0.65, delay, ease: [0.22, 1, 0.36, 1] }}>{children}</motion.div>;
}
function Navbar({ theme, onToggle }: { theme: 'dark' | 'light'; onToggle: () => void }) {
  const [active, setActive] = useState('foundations'); const location = useLocation();
  useEffect(() => {
    const nodes = navItems.map(({ id }) => document.getElementById(id)).filter((node): node is HTMLElement => Boolean(node));
    const observer = new IntersectionObserver((entries) => { const visible = entries.filter((entry) => entry.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0]; if (visible) setActive(visible.target.id); }, { rootMargin: '-20% 0px -58% 0px', threshold: [0, 0.15, 0.4] });
    nodes.forEach((node) => observer.observe(node)); return () => observer.disconnect();
  }, [location.pathname]);
  return <header className="nav-shell"><nav className="navbar" aria-label="Styleguide navigation">
    <Link className="brand" to="/styleguide" aria-label="Folio design system home"><span className="brand-mark"><Command size={16} strokeWidth={2.2} /></span><span>folio<span className="brand-dot">.</span><small>DESIGN SYSTEM</small></span></Link>
    <div className="nav-links">{navItems.map(({ id, label }) => <a key={id} href={`#${id}`} className={active === id ? 'active' : ''} aria-current={active === id ? 'location' : undefined}>{label}</a>)}</div>
    <div className="nav-actions"><span className="version-label">V 1.0</span><button className="theme-toggle" onClick={onToggle} aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`} title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}>{theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}</button><Button variant="ghost" className="nav-cta" onClick={() => document.getElementById('components')?.scrollIntoView({ behavior: 'smooth' })}>Explore <ArrowRight size={14} /></Button></div>
  </nav></header>;
}
function Styleguide() {
  const { theme, toggle } = useTheme(); const [copied, setCopied] = useState('');
  const copyValue = async (value: string) => { await navigator.clipboard?.writeText(value); setCopied(value); window.setTimeout(() => setCopied(''), 1500); };
  return <div className="app-shell"><Navbar theme={theme} onToggle={toggle} /><main>
    <Section id="intro" className="hero-section"><div className="hero-orb orb-one" /><div className="hero-orb orb-two" /><Reveal className="hero-content">
      <div className="hero-meta"><span className="live-dot" /> COMPONENT LIBRARY <span className="meta-divider">/</span> 2026 EDITION</div>
      <h1>Quietly bold.<br /><GradientText>Beautifully useful.</GradientText></h1>
      <p className="hero-copy">A thoughtful visual language for digital experiences that feel clear, considered, and a little bit electric.</p>
      <div className="hero-buttons"><Button onClick={() => document.getElementById('components')?.scrollIntoView({ behavior: 'smooth' })}>Explore the system <ArrowDownRight size={16} /></Button><Button variant="ghost" onClick={() => document.getElementById('foundations')?.scrollIntoView({ behavior: 'smooth' })}>View foundations</Button></div>
      <div className="hero-footnote"><span>DESIGNED FOR THE DETAILS</span><span className="footnote-rule" /><span>01 — 03</span></div>
    </Reveal><div className="hero-side-note" aria-hidden="true"><span>F</span><span>O</span><span>L</span><span>I</span><span>O</span></div></Section>
    <Section id="foundations" className="foundation-section"><Reveal><SectionHeading eyebrow="The foundations" title={<>A system with <GradientText>intention.</GradientText></>} description="A small set of expressive tokens creates a consistent canvas. Every value is designed to feel calm, tactile, and clear." /></Reveal>
      <div className="foundation-grid"><Reveal className="foundation-wide"><Card className="palette-card"><div className="card-topline"><span>01 / COLOR</span><span>ATMOSPHERIC + ACCESSIBLE</span></div><h3>Depth, with a pulse.</h3><p>Near-black surfaces bring focus. Violet and indigo give the interface its quiet signal.</p><div className="swatch-row">{[{ name: 'Obsidian', hex: '#0A0A0F', kind: 'swatch-obsidian' }, { name: 'Surface', hex: '#12121A', kind: 'swatch-surface' }, { name: 'Indigo', hex: '#7775F6', kind: 'swatch-indigo' }, { name: 'Violet', hex: '#B178F5', kind: 'swatch-violet' }, { name: 'Mint', hex: '#87E0C2', kind: 'swatch-mint' }].map((swatch) => <button key={swatch.hex} className="swatch" onClick={() => copyValue(swatch.hex)} aria-label={`Copy ${swatch.name} color ${swatch.hex}`}><span className={`swatch-color ${swatch.kind}`} /><span className="swatch-name">{swatch.name}</span><span className="swatch-hex">{copied === swatch.hex ? 'COPIED' : swatch.hex}</span></button>)}</div></Card></Reveal>
      <Reveal delay={0.08}><Card className="type-card"><div className="card-topline"><span>02 / TYPE</span><span>SPACE GROTESK + INTER</span></div><div className="type-sample">Aa<span>Rr</span></div><h3 className="type-heading">Make room<br />for meaning.</h3><p>Display / Space Grotesk<br />Body / Inter</p><div className="type-scale"><span>DISPLAY 56 / 1.04</span><span>BODY 15 / 1.7</span></div></Card></Reveal>
      <Reveal delay={0.16}><Card className="spacing-card"><div className="card-topline"><span>03 / SPACING</span><span>AN EASY RHYTHM</span></div><h3>Room to breathe.</h3><p>Consistent increments let content feel composed, never crowded.</p><div className="space-bars">{[4, 8, 12, 16, 24, 32].map((n) => <button key={n} onClick={() => copyValue(`${n}px`)} aria-label={`Copy ${n} pixel spacing`}><span style={{ width: `${n * 2}px` }} /><small>{n}</small></button>)}</div></Card></Reveal></div>
    </Section>
    <Section id="components" className="component-section"><Reveal><SectionHeading eyebrow="The building blocks" title={<>Small pieces. <GradientText>Strong character.</GradientText></>} description="Reusable by design, expressive by default. Each component has a clear job and enough personality to feel at home." /></Reveal>
      <div className="component-grid"><Reveal className="component-span"><Card className="showcase-card button-showcase"><div className="card-topline"><span>01 / BUTTONS</span><span>DIRECT, TACTILE, CLEAR</span></div><div className="showcase-row"><div><span className="spec-label">PRIMARY ACTION</span><Button>Get in touch <ArrowRight size={15} /></Button></div><div><span className="spec-label">QUIET ACTION</span><Button variant="ghost">Read the story <ArrowRight size={15} /></Button></div><div><span className="spec-label">ICON ACTION</span><Button className="icon-button" aria-label="Open quick actions"><ArrowRight size={17} /></Button></div></div><p className="component-caption">Clear labels. Visible focus. Comfortable touch targets.</p></Card></Reveal>
      <Reveal delay={0.06}><Card className="showcase-card"><div className="card-topline"><span>02 / BADGES</span><span>STATUS + CONTEXT</span></div><div className="badge-stack"><Badge tone="accent"><Sparkles size={12} /> Featured</Badge><Badge tone="success"><span className="live-dot" /> Available</Badge><Badge>Product design</Badge><Badge>React · TypeScript</Badge></div><p className="component-caption">A soft signal for metadata and status.</p></Card></Reveal>
      <Reveal delay={0.12}><Card className="showcase-card card-demo"><div className="card-topline"><span>03 / SURFACES</span><span>GLASS + GLOW</span></div><Card className="mini-project"><div className="mini-project-icon"><Layers3 size={18} /></div><div className="mini-project-content"><span className="spec-label">CASE STUDY / 2026</span><h3>Built for clarity.</h3><p>Thoughtful systems that make complex work feel simple.</p></div><ArrowRight size={16} className="mini-arrow" /></Card><p className="component-caption">Hover to lift. A quiet border glow follows.</p></Card></Reveal>
      <Reveal className="component-span" delay={0.08}><Card className="showcase-card section-demo"><div className="card-topline"><span>04 / SECTION HEADING</span><span>HIERARCHY, MADE HUMAN</span></div><div className="section-demo-content"><SectionHeading eyebrow="A closer look" title={<>Designed to feel <GradientText>effortless.</GradientText></>} description="A simple hierarchy lets the work speak first. Small labels orient, clear titles invite, and a short line of copy adds context." /></div></Card></Reveal></div>
    </Section>
    <Section id="motion" className="motion-section"><Reveal><SectionHeading eyebrow="The movement" title={<>A little motion. <GradientText>A lot of life.</GradientText></>} description="Purposeful movement points to what matters and keeps the experience feeling responsive. It always steps aside when motion is reduced." /></Reveal>
      <div className="motion-grid"><Reveal><Card className="motion-card"><div className="motion-art art-reveal"><div className="motion-window"><span /><span /><span /><div className="art-line line-a" /><div className="art-line line-b" /><div className="art-block" /></div></div><div className="motion-description"><div><Badge tone="accent">01 / REVEAL</Badge><h3>Arrive with ease.</h3><p>Elements rise gently as they enter view.</p></div><span className="duration">650 ms</span></div></Card></Reveal>
      <Reveal delay={0.1}><Card className="motion-card"><div className="motion-art art-hover"><div className="hover-tile"><Zap size={24} /><span>Hover me</span></div></div><div className="motion-description"><div><Badge tone="accent">02 / RESPONSE</Badge><h3>Feel the feedback.</h3><p>Hover states add lift and a soft glow.</p></div><span className="duration">220 ms</span></div></Card></Reveal>
      <Reveal delay={0.2}><Card className="motion-card"><div className="motion-art art-gradient"><div className="gradient-orbit orbit-a" /><div className="gradient-orbit orbit-b" /><Sparkles className="orbit-spark" size={22} /></div><div className="motion-description"><div><Badge tone="accent">03 / ATMOSPHERE</Badge><h3>Keep it subtle.</h3><p>Light and color add depth without noise.</p></div><span className="duration">ambient</span></div></Card></Reveal></div>
    </Section>
    <footer className="footer"><Link className="brand" to="/styleguide"><span className="brand-mark"><Command size={16} /></span><span>folio<span className="brand-dot">.</span><small>DESIGN SYSTEM</small></span></Link><span>Made with care, down to the last pixel.</span><SiteCredit /><a href="#foundations">BACK TO TOP <ArrowRight size={13} /></a></footer>
  </main><button className="copy-token" aria-label={copied ? 'Copied token value' : 'Copy current theme token'} title={copied || 'Copy a color token'} onClick={() => copyValue(theme === 'dark' ? '#0A0A0F' : '#F7F7FB')}>{copied ? <Check size={15} /> : <Copy size={15} />}</button></div>;
}
function NotFound() { return <main className="not-found"><span className="eyebrow">PAGE NOT FOUND</span><h1>That path is <GradientText>quiet.</GradientText></h1><Link to="/styleguide">Back to the styleguide <ArrowRight size={15} /></Link></main>; }
function RouteLoading() { return <main className="profile-loading" role="status" aria-live="polite"><span className="p-eyebrow">LOADING</span><h1>Opening this page…</h1><span className="route-loading-bar" aria-hidden="true" /></main>; }
export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 6000);
    void fetch(`${apiUrl}/health`, { signal: controller.signal, cache: 'no-store' }).catch(() => undefined).finally(() => window.clearTimeout(timeout));
    return () => { window.clearTimeout(timeout); controller.abort(); };
  }, []);
  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        if (location.pathname === '/chat') window.dispatchEvent(new Event('portfolio:focus-chat'));
        else navigate('/chat');
      }
    };
    window.addEventListener('keydown', onShortcut);
    return () => window.removeEventListener('keydown', onShortcut);
  }, [location.pathname, navigate]);
  return <ChatProvider><AnimatePresence mode="wait" initial={false}><motion.div key={location.pathname} className="route-transition" initial={reduceMotion ? false : { opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={reduceMotion ? undefined : { opacity: 0, y: -5 }} transition={{ duration: reduceMotion ? 0 : .2, ease: 'easeOut' }}><Suspense fallback={<RouteLoading />}><Routes location={location}><Route path="/" element={<PortfolioPage />} /><Route path="/styleguide" element={<Styleguide />} /><Route path="/chat" element={<ChatPage />} /><Route path="/match" element={<MatchPage />} /><Route path="*" element={<NotFound />} /></Routes></Suspense></motion.div></AnimatePresence><ChatWidget /></ChatProvider>;
}
