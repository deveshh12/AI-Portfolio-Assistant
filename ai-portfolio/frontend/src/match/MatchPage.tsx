import { FormEvent, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft, ArrowUpRight, Check, CircleAlert, Download, MessageCircle, Sparkles, X } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { analyzeJobFit, type MatchReport } from './api';
import { SiteCredit } from '../SiteCredit';

const MIN_LENGTH = 80;
const MAX_LENGTH = 12000;
const samples = [
  {
    label: 'Full-stack developer',
    description: 'We are looking for an early-career Full-Stack Developer to build customer-facing products. You should be comfortable with React, JavaScript, Node.js, Express, MongoDB, and REST API design. Experience with authentication, secure cookies, transactional data, and idempotent requests is valuable. Strong personal or academic projects are accepted in place of full-time experience. Familiarity with Git and deployment workflows is a plus.',
  },
  {
    label: 'Senior Java platform engineer',
    description: 'We need a Senior Java Platform Engineer with at least five years of professional experience. Required expertise includes Java, Spring Boot, Kubernetes, AWS, Kafka, distributed systems, and leading backend teams. The role owns high-scale production infrastructure, service reliability, and architecture reviews. Candidates must have previously managed engineers and operated multi-region cloud services.',
  },
];

function ScoreGauge({ report }: { report: MatchReport }) {
  return <motion.div className={`score-gauge score-${report.verdict.toLowerCase()}`} initial={{ opacity: 0, scale: .92 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: .4, ease: [.2, .75, .3, 1] }}>
    <svg viewBox="0 0 120 120" aria-label={`Overall match score: ${report.overall_score} out of 100`} role="img">
      <circle className="score-track" cx="60" cy="60" r="50" pathLength="100" />
      <motion.circle className="score-progress" cx="60" cy="60" r="50" pathLength="100" initial={{ strokeDashoffset: 100 }} animate={{ strokeDashoffset: 100 - report.overall_score }} transition={{ duration: 1.1, ease: [.2, .75, .3, 1] }} />
    </svg>
    <div className="score-number"><strong>{report.overall_score}</strong><span>OUT OF 100</span></div>
  </motion.div>;
}

function ReportSkeleton() {
  return <div className="match-skeleton" aria-label="Analyzing job description" aria-busy="true">
    <div className="skeleton-overview"><span className="skeleton-block skeleton-gauge" /><div><span className="skeleton-block skeleton-title" /><span className="skeleton-block skeleton-badge" /><span className="skeleton-block skeleton-copy" /></div></div>
    <div className="skeleton-two-col"><div><span className="skeleton-block skeleton-subhead" /><span className="skeleton-block skeleton-row" /><span className="skeleton-block skeleton-row" /><span className="skeleton-block skeleton-row" /></div><div><span className="skeleton-block skeleton-subhead" /><span className="skeleton-block skeleton-row" /><span className="skeleton-block skeleton-row" /></div></div>
    <span className="skeleton-block skeleton-summary" />
  </div>;
}

function MatchResults({ report }: { report: MatchReport }) {
  const navigate = useNavigate();
  return <motion.section className="match-report" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .42 }} aria-live="polite">
    <div className="report-header"><div><span className="match-eyebrow"><Sparkles size={13} /> ROLE ALIGNMENT</span><h2>{report.role_title}</h2><p className="report-subtitle">A profile-grounded read on fit, evidence, and open questions.</p></div><button type="button" className="report-download" onClick={() => window.print()}><Download size={15} /> Download report as PDF</button></div>
    <div className="report-overview"><ScoreGauge report={report} /><div className="overview-copy"><div className="verdict-row"><span className={`verdict-badge verdict-${report.verdict.toLowerCase()}`}><i />{report.verdict} match</span><span className="score-caption">OVERALL FIT</span></div><p>{report.honest_summary}</p><span className="evidence-note"><Check size={13} /> Assessment uses evidence from the candidate profile.</span></div></div>
    <div className="report-section report-skills"><div className="report-section-heading"><span className="report-section-icon matched-icon"><Check size={15} /></span><div><span>01 / EVIDENCE</span><h3>Matched skills</h3></div><b>{report.matched_skills.length}</b></div>{report.matched_skills.length ? <div className="evidence-list">{report.matched_skills.map((item) => <article className="evidence-card" key={`${item.skill}-${item.evidence}`}><span className="evidence-check"><Check size={12} /></span><div><strong>{item.skill}</strong><p>{item.evidence}</p></div></article>)}</div> : <p className="empty-report-note">No direct skill matches were identified in the profile.</p>}</div>
    <div className="report-section report-skills"><div className="report-section-heading"><span className="report-section-icon missing-icon"><CircleAlert size={15} /></span><div><span>02 / OPEN AREAS</span><h3>Missing skills</h3></div><b>{report.missing_skills.length}</b></div>{report.missing_skills.length ? <div className="missing-list">{report.missing_skills.map((item) => <article className="missing-card" key={`${item.skill}-${item.importance}`}><span>{item.skill}</span><b className={`importance importance-${item.importance.toLowerCase()}`}>{item.importance} importance</b></article>)}</div> : <p className="empty-report-note">No specific missing skills were identified.</p>}</div>
    <div className="report-columns"><section className="report-section"><div className="report-section-heading"><span className="report-section-icon strength-icon"><Sparkles size={15} /></span><div><span>03 / WHERE IT LANDS</span><h3>Strengths</h3></div></div><ul className="report-bullet-list strengths-list">{report.strengths.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul></section><section className="report-section"><div className="report-section-heading"><span className="report-section-icon gap-icon"><X size={15} /></span><div><span>04 / WHAT’S NOT SHOWN</span><h3>Gaps</h3></div></div><ul className="report-bullet-list gaps-list">{report.gaps.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul></section></div>
    <section className="follow-up-section"><div><span className="match-eyebrow"><MessageCircle size={13} /> KEEP THE CONVERSATION GOING</span><h3>Useful follow-ups</h3><p>Open any question in the profile assistant.</p></div><div className="follow-up-list">{report.suggested_questions.map((question) => <button type="button" key={question} onClick={() => navigate('/chat', { state: { question } })}>{question}<ArrowUpRight size={14} /></button>)}</div></section>
  </motion.section>;
}

export default function MatchPage() {
  const [jobDescription, setJobDescription] = useState('');
  const [report, setReport] = useState<MatchReport | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const tooShort = jobDescription.trim().length > 0 && jobDescription.trim().length < MIN_LENGTH;
  const tooLong = jobDescription.length > MAX_LENGTH;

  const analyze = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const cleaned = jobDescription.trim();
    if (cleaned.length < MIN_LENGTH || cleaned.length > MAX_LENGTH || isLoading) {
      setSubmitted(true);
      return;
    }
    setSubmitted(true);
    setIsLoading(true);
    setError('');
    setReport(null);
    try {
      setReport(await analyzeJobFit(cleaned));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'We couldn’t analyze this description. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };
  const useSample = async (description: string) => {
    if (isLoading) return;
    setJobDescription(description);
    setSubmitted(true);
    setReport(null);
    setError('');
    setIsLoading(true);
    try {
      setReport(await analyzeJobFit(description));
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'We couldn’t analyze this description. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return <main className="match-page">
        <header className="match-topbar"><Link to="/" className="match-back-link"><ArrowLeft size={15} /> Portfolio</Link><span className="match-topbar-mark"><span><Sparkles size={13} /></span> FOLIO / ROLE MATCH</span><span className="match-topbar-empty" /></header>
    <div className="match-layout"><section className="match-intro"><span className="match-eyebrow"><span className="match-index">01</span> A MORE USEFUL FIRST LOOK</span><h1>Find the<br /><em>real fit.</em></h1><p>Compare a role with the candidate profile. Get an evidence-based match, clear gaps, and useful questions for the conversation.</p><div className="match-trust"><span className="trust-mark"><Check size={13} /></span><span>Honest by design.<br /><small>Only profile-backed evidence counts.</small></span></div></section>
      <section className="match-form-card"><div className="match-form-head"><span className="form-step">ROLE DESCRIPTION <i>01</i></span><h2>What are you hiring for?</h2><p>Paste the job description. We’ll compare its requirements with the candidate’s documented experience.</p></div><form onSubmit={(event) => void analyze(event)} noValidate><label className="sr-only" htmlFor="job-description">Job description</label><textarea id="job-description" value={jobDescription} onChange={(event) => { setJobDescription(event.target.value); if (error) setError(''); }} maxLength={MAX_LENGTH + 1} placeholder="Paste the full job description here…" aria-invalid={submitted && (tooShort || tooLong)} aria-describedby="match-input-help match-input-count" />
          <div className="match-input-meta"><span id="match-input-help" className={submitted && (tooShort || tooLong) ? 'input-error-text' : ''}>{submitted && tooShort ? `Please add at least ${MIN_LENGTH} characters.` : submitted && tooLong ? `Keep it under ${MAX_LENGTH.toLocaleString()} characters.` : `Use at least ${MIN_LENGTH} characters for a useful analysis.`}</span><span id="match-input-count">{jobDescription.length.toLocaleString()} / {MAX_LENGTH.toLocaleString()}</span></div>
          {error && <div className="match-request-error" role="alert"><CircleAlert size={15} /><span>{error}</span><button type="button" onClick={() => void analyze()} disabled={isLoading}>Retry</button></div>}
          <button className="analyze-button" type="submit" disabled={isLoading || jobDescription.trim().length < MIN_LENGTH || jobDescription.length > MAX_LENGTH}>{isLoading ? <><span className="analyze-spinner" /> Analyzing fit…</> : <>Analyze Fit <ArrowUpRight size={16} /></>}</button>
        </form><div className="sample-divider"><span /> OR TRY A SAMPLE <span /></div><div className="sample-buttons">{samples.map((sample) => <button type="button" key={sample.label} onClick={() => void useSample(sample.description)} disabled={isLoading}><span>{sample.label}</span><ArrowUpRight size={14} /></button>)}</div></section></div>
    <section className="match-results-wrap">{isLoading && <ReportSkeleton />}{report && !isLoading && <MatchResults report={report} />}</section>
    <footer className="match-page-footer"><Link to="/">FOLIO <span>PORTFOLIO</span></Link><span>PROFILE-GROUNDED ROLE ANALYSIS</span><SiteCredit /></footer>
  </main>;
}
