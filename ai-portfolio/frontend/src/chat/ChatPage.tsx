import { useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ArrowLeft, Command } from 'lucide-react';
import { ChatPanel } from './ChatPanel';
import { useChat } from './useChat';
import { SiteCredit } from '../SiteCredit';

interface ChatNavigationState { question?: string }

export default function ChatPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const { send } = useChat();
  const sentForLocation = useRef('');
  const question = (location.state as ChatNavigationState | null)?.question;
  useEffect(() => {
    if (!question || sentForLocation.current === location.key) return;
    sentForLocation.current = location.key;
    void send(question);
    navigate('/chat', { replace: true, state: null });
  }, [location.key, navigate, question, send]);

  return <main className="full-chat-page">
    <header className="full-chat-topbar"><Link to="/" className="chat-back-link"><ArrowLeft size={16} /> Portfolio</Link><span className="chat-full-brand"><span><Command size={14} /></span> FOLIO / AI</span><span className="chat-topbar-spacer" /></header>
    <div className="full-chat-layout"><div className="full-chat-intro"><span className="p-eyebrow"><span>01</span> A CONVERSATION WITH THE PROFILE</span><h1>Curious?<br /><em>Go deeper.</em></h1><p>Ask about projects, skills, experience, or the thinking behind the work.</p><span className="chat-boundary-note"><i /> Answers stay grounded in the profile.</span></div><ChatPanel variant="full" /></div>
    <footer className="full-chat-footer"><span>FOLIO ASSISTANT</span><span>PROFILE-GROUNDED RESPONSES</span><SiteCredit /></footer>
  </main>;
}
