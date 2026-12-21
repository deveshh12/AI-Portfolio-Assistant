import { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { MessageCircle, X } from 'lucide-react';
import { ChatPanel } from './ChatPanel';

/** Floating chat surface shared with the full-page conversation. */
export function ChatWidget() {
  const [open, setOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  if (location.pathname === '/chat') return null;
  return <div className={`chat-widget ${open ? 'chat-widget-open' : ''}`}>
    {open && <ChatPanel variant="widget" onClose={() => setOpen(false)} onExpand={() => { setOpen(false); navigate('/chat'); }} />}
    <button type="button" className="chat-widget-launcher" onClick={() => setOpen((value) => !value)} aria-expanded={open} aria-label={open ? 'Close portfolio assistant' : 'Open portfolio assistant'} title={open ? 'Close assistant' : 'Chat with the portfolio assistant'}>{open ? <X size={19} /> : <MessageCircle size={19} />}<span>{open ? 'Close' : 'Ask AI'}</span></button>
  </div>;
}
