import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';

export interface ChatMessage { id: string; role: 'user' | 'assistant'; content: string }
interface ChatContextValue {
  messages: ChatMessage[];
  isStreaming: boolean;
  isWakingUp: boolean;
  error: string | null;
  send: (content: string) => Promise<void>;
  retry: () => Promise<void>;
  stop: () => void;
  clear: () => void;
}

const ChatContext = createContext<ChatContextValue | null>(null);
const apiBaseUrl = (import.meta.env.VITE_API_URL || 'http://localhost:8000').replace(/\/$/, '');
const makeId = () => globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`;

/** Shared conversation state and robust SSE stream reader for all chat surfaces. */
export function ChatProvider({ children }: { children: React.ReactNode }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [isStreaming, setIsStreaming] = useState(false);
  const [isWakingUp, setIsWakingUp] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const controllerRef = useRef<AbortController | null>(null);
  const messagesRef = useRef(messages);
  const lastQuestionRef = useRef('');
  useEffect(() => { messagesRef.current = messages; }, [messages]);

  const streamReply = useCallback(async (history: ChatMessage[], assistantId: string) => {
    const controller = new AbortController();
    controllerRef.current = controller;
    const wakeTimer = window.setTimeout(() => setIsWakingUp(true), 1500);
    setIsStreaming(true);
    setIsWakingUp(false);
    setError(null);
    let reader: ReadableStreamDefaultReader<Uint8Array> | undefined;
    try {
      const response = await fetch(`${apiBaseUrl}/api/chat`, {
        method: 'POST',
        signal: controller.signal,
        headers: { 'Content-Type': 'application/json', Accept: 'text/event-stream' },
        body: JSON.stringify({ messages: history.map(({ role, content }) => ({ role, content })) }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => ({})) as { detail?: string };
        throw new Error(body.detail || `The chat request failed (${response.status}).`);
      }
      if (!response.body) throw new Error('This browser cannot read the chat stream.');
      reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = '';
      let eventData: string[] = [];
      let finished = false;
      let hasToken = false;
      const dispatchEvent = () => {
        if (eventData.length === 0) return;
        const payload = eventData.join('\n');
        eventData = [];
        if (payload === '[DONE]') { finished = true; return; }
        try {
          const value = JSON.parse(payload) as { token?: unknown };
          if (typeof value.token !== 'string' || !value.token) return;
          hasToken = true;
          setMessages((current) => current.map((message) => message.id === assistantId ? { ...message, content: message.content + value.token } : message));
        } catch {
          // Ignore malformed or non-token SSE messages and keep reading the stream.
        }
      };
      while (!finished) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split(/\r?\n/);
        buffer = lines.pop() ?? '';
        for (const line of lines) {
          if (line === '') dispatchEvent();
          else if (line.startsWith('data:')) eventData.push(line.slice(5).trimStart());
          if (finished) break;
        }
      }
      if (eventData.length > 0) dispatchEvent();
      if (!hasToken && !controller.signal.aborted) throw new Error('The assistant returned an empty reply. Please try again.');
    } catch (caught) {
      if (!controller.signal.aborted) setError(caught instanceof Error ? caught.message : 'Something went wrong. Please try again.');
    } finally {
      window.clearTimeout(wakeTimer);
      if (reader) await reader.cancel().catch(() => undefined);
      if (controllerRef.current === controller) {
        controllerRef.current = null;
        setIsWakingUp(false);
        setIsStreaming(false);
      }
    }
  }, []);

  const send = useCallback(async (content: string) => {
    const question = content.trim();
    if (!question || controllerRef.current) return;
    lastQuestionRef.current = question;
    const history = [...messagesRef.current, { id: makeId(), role: 'user' as const, content: question }];
    const assistant = { id: makeId(), role: 'assistant' as const, content: '' };
    messagesRef.current = [...history, assistant];
    setMessages(messagesRef.current);
    await streamReply(history, assistant.id);
  }, [streamReply]);

  const retry = useCallback(async () => {
    if (controllerRef.current || !lastQuestionRef.current) return;
    const current = messagesRef.current;
    const history = current[current.length - 1]?.role === 'assistant' ? current.slice(0, -1) : current;
    const assistant = { id: makeId(), role: 'assistant' as const, content: '' };
    messagesRef.current = [...history, assistant];
    setMessages(messagesRef.current);
    await streamReply(history, assistant.id);
  }, [streamReply]);

  const stop = useCallback(() => {
    controllerRef.current?.abort();
    const current = messagesRef.current;
    if (current[current.length - 1]?.role === 'assistant' && !current[current.length - 1].content) {
      messagesRef.current = current.slice(0, -1);
      setMessages(messagesRef.current);
    }
  }, []);
  const clear = useCallback(() => {
    controllerRef.current?.abort();
    controllerRef.current = null;
    messagesRef.current = [];
    lastQuestionRef.current = '';
    setMessages([]);
    setError(null);
    setIsStreaming(false);
    setIsWakingUp(false);
  }, []);

  return <ChatContext.Provider value={{ messages, isStreaming, isWakingUp, error, send, retry, stop, clear }}>{children}</ChatContext.Provider>;
}

export function useChat(): ChatContextValue {
  const context = useContext(ChatContext);
  if (!context) throw new Error('useChat must be used inside ChatProvider.');
  return context;
}
