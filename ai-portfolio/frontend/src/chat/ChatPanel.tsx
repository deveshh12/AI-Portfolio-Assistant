import { useEffect, useRef, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import { ArrowUp, Check, Copy, Expand, RotateCcw, Sparkles, Square, Trash2, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useChat } from './useChat';

const suggestions = [
  'What is their strongest project?',
  'Summarize their experience',
  'Which technologies do they know best?',
  'Why should we hire them?',
];

export function ChatPanel({ variant = 'widget', onClose, onExpand, title, subtitle, avatarText }: {
  variant?: 'widget' | 'full' | 'hero';
  onClose?: () => void;
  onExpand?: () => void;
  title?: string;
  subtitle?: string;
  avatarText?: string;
}) {
  const { messages, isStreaming, isWakingUp, error, send, retry, stop, clear } = useChat();
  const navigate = useNavigate();
  const [draft, setDraft] = useState('');
  const [copiedId, setCopiedId] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: isStreaming ? 'auto' : 'smooth' });
  }, [messages, isStreaming, isWakingUp, error]);
  useEffect(() => {
    if (variant !== 'full') return;
    inputRef.current?.focus();
    const focusComposer = () => inputRef.current?.focus();
    window.addEventListener('portfolio:focus-chat', focusComposer);
    return () => window.removeEventListener('portfolio:focus-chat', focusComposer);
  }, [variant]);

  const submit = async (content = draft) => {
    if (!content.trim() || isStreaming) return;
    setDraft('');
    if (variant === 'hero') {
      navigate('/chat', { state: { question: content.trim() } });
      return;
    }
    await send(content);
  };
  const copyMessage = async (id: string, content: string) => {
    try {
      await navigator.clipboard.writeText(content);
      setCopiedId(id);
      window.setTimeout(() => setCopiedId((current) => current === id ? '' : current), 1400);
    } catch {
      // Clipboard can be unavailable outside a secure browser context.
    }
  };
  const onComposerKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === 'Enter' && !event.shiftKey) { event.preventDefault(); void submit(); }
  };

  return <section className={`chat-panel chat-panel-${variant}`} aria-label="AI portfolio chat">
    <header className="chat-panel-head">
      <span className="chat-panel-avatar">{avatarText || <Sparkles size={15} />}</span>
      <div className="chat-panel-title"><strong>{title || 'Portfolio assistant'}</strong><span><i /> {subtitle || 'Grounded in the candidate profile'}</span></div>
      <div className="chat-panel-actions">
        <button type="button" className="chat-icon-button" onClick={clear} aria-label="Clear chat" title="Clear chat"><Trash2 size={15} /></button>
        {onExpand && <button type="button" className="chat-icon-button" onClick={onExpand} aria-label="Open full-screen chat" title="Open full-screen chat"><Expand size={15} /></button>}
        {onClose && <button type="button" className="chat-icon-button" onClick={onClose} aria-label="Close chat" title="Close chat"><X size={17} /></button>}
      </div>
    </header>

    <div className="chat-transcript" ref={scrollRef} aria-live="polite" aria-relevant="additions text">
      {messages.length === 0 ? <div className="chat-welcome">
        <span className="chat-welcome-mark"><Sparkles size={21} /></span>
        <h2>Ask me anything.</h2>
        <p>I’ll answer from the portfolio profile and let you know when something isn’t included.</p>
        <div className="chat-starters">{suggestions.map((question) => <button type="button" key={question} onClick={() => void submit(question)}>{question}<ArrowUp size={13} /></button>)}</div>
      </div> : <div className="chat-message-list">{messages.map((message) => <article className={`chat-message chat-message-${message.role}`} key={message.id}>
        <span className={`message-avatar message-avatar-${message.role}`} aria-hidden="true">{message.role === 'assistant' ? <Sparkles size={13} /> : 'Y'}</span>
        <div className="message-content-wrap"><div className="message-label">{message.role === 'assistant' ? 'ASSISTANT' : 'YOU'}</div>
          {message.role === 'assistant' && isStreaming && !message.content ? <div className="typing-state"><span className="typing-dots"><i /><i /><i /></span>{isWakingUp && <span className="waking-message">Waking up the server...</span>}</div> : <div className="message-markdown"><ReactMarkdown>{message.content}</ReactMarkdown></div>}
          {message.content && <button type="button" className="message-copy" onClick={() => void copyMessage(message.id, message.content)} aria-label="Copy message" title="Copy message">{copiedId === message.id ? <Check size={13} /> : <Copy size={13} />}{copiedId === message.id && <span>Copied</span>}</button>}
        </div>
      </article>)}</div>}
      {error && <div className="chat-error" role="alert"><span>{error}</span><button type="button" onClick={() => void retry()} disabled={isStreaming}><RotateCcw size={13} /> Try again</button></div>}
    </div>

    <form className="chat-composer" onSubmit={(event) => { event.preventDefault(); void submit(); }}>
      <textarea ref={inputRef} value={draft} onChange={(event) => setDraft(event.target.value)} onKeyDown={onComposerKeyDown} placeholder="Ask about projects, skills, or experience…" aria-label="Message the portfolio assistant" rows={1} disabled={isStreaming} />
      {isStreaming ? <button type="button" className="chat-stop-button" onClick={stop} aria-label="Stop generating" title="Stop generating"><Square size={14} fill="currentColor" /></button> : <button type="submit" className="chat-send-button" disabled={!draft.trim()} aria-label="Send message" title="Send message"><ArrowUp size={17} /></button>}
      <span className="composer-hint">ENTER TO SEND <kbd>SHIFT</kbd> + ENTER FOR NEW LINE</span>
    </form>
    {variant === 'full' && <p className="chat-privacy-note">Replies are grounded in profile data. The assistant will say when a detail isn’t available.</p>}
  </section>;
}
