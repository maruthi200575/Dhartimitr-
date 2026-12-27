import React, { useEffect, useRef, useState } from 'react';
import {
  Send,
  Mic,
  MicOff,
  ImagePlus,
  Plus,
  MessageSquare,
  X,
} from 'lucide-react';
import { LanguageSwitcher } from '../../components/common/LanguageSwitcher.tsx';
import { useLanguage } from '../../contexts/LanguageContext.tsx';
import { useToast } from '../../components/common/Toast.tsx';
import { authFetch } from '../../lib/firebase.ts';
import { compressImageToDataUrl, formatDate } from '../../utils/format.ts';

interface Conversation {
  id: number;
  title: string;
  language: string;
  cropSlug: string | null;
  updatedAt: string;
}

interface ChatMessage {
  id: number;
  role: 'user' | 'assistant';
  content: string;
  imageData: string | null;
  createdAt: string;
}

const SUGGESTED = [
  'Why are my rice leaves turning yellow?',
  'How do I control tomato leaf diseases?',
  'What causes rust in maize?',
  'How can I prevent cotton leaf curl?',
  'What is the treatment for ragi blast?',
  'Why is my sugarcane turning red?',
];

export function AssistantPage() {
  const { language, t } = useLanguage();
  const { showToast } = useToast();
  const fileRef = useRef<HTMLInputElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<{ stop: () => void; abort: () => void } | null>(null);
  const voiceBaseInputRef = useRef('');

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [activeId, setActiveId] = useState<number | undefined>();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [cropContext, setCropContext] = useState('general');
  const [imageData, setImageData] = useState('');
  const [sending, setSending] = useState(false);
  const [listening, setListening] = useState(false);
  const [followUps, setFollowUps] = useState<string[]>([]);

  const loadConversations = async () => {
    const res = await authFetch('/api/farmer/chat/conversations');
    if (res.ok) {
      const data = (await res.json()) as { conversations: Conversation[] };
      setConversations(data.conversations);
    }
  };

  useEffect(() => {
    loadConversations().catch(() => {});
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore teardown errors
      }
      recognitionRef.current = null;
    };
  }, []);

  const openConversation = async (id: number) => {
    setActiveId(id);
    setFollowUps([]);
    const res = await authFetch(`/api/farmer/chat/conversations/${id}/messages`);
    if (res.ok) {
      const data = (await res.json()) as { messages: ChatMessage[] };
      setMessages(data.messages);
    }
  };

  const startNew = () => {
    setActiveId(undefined);
    setMessages([]);
    setImageData('');
    setFollowUps([]);
  };

  const handleImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageToDataUrl(file, 900, 0.85);
      setImageData(compressed);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Invalid image.', 'error');
    }
  };

  const stopVoice = () => {
    try {
      recognitionRef.current?.stop();
    } catch {
      // Ignore stop errors if recognition already ended
    }
    recognitionRef.current = null;
    setListening(false);
  };

  const handleVoice = () => {
    if (listening || recognitionRef.current) {
      stopVoice();
      return;
    }

    const win = window as unknown as {
      SpeechRecognition?: new () => unknown;
      webkitSpeechRecognition?: new () => unknown;
    };
    const SpeechRec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!SpeechRec) {
      showToast(
        'Voice-to-text is not supported in this browser. Try Chrome or Edge.',
        'info',
      );
      return;
    }

    try {
      const recognition = new SpeechRec() as {
        lang: string;
        interimResults: boolean;
        continuous: boolean;
        maxAlternatives: number;
        onresult: (ev: {
          resultIndex?: number;
          results: ArrayLike<{
            isFinal?: boolean;
            0?: { transcript?: string };
          }>;
        }) => void;
        onerror: (ev: { error?: string }) => void;
        onend: () => void;
        start: () => void;
        stop: () => void;
        abort: () => void;
      };

      recognition.lang =
        language === 'kn'
          ? 'kn-IN'
          : language === 'hi'
            ? 'hi-IN'
            : language === 'mr'
              ? 'mr-IN'
              : language === 'te'
                ? 'te-IN'
                : 'en-IN';
      recognition.interimResults = true;
      recognition.continuous = false;
      recognition.maxAlternatives = 1;

      voiceBaseInputRef.current = input.trim();

      recognition.onresult = (ev) => {
        try {
          let finalChunk = '';
          let interimChunk = '';
          for (let i = 0; i < ev.results.length; i += 1) {
            const res = ev.results[i];
            const text = res?.[0]?.transcript ?? '';
            if (!text) continue;
            if (res.isFinal) {
              finalChunk += text;
            } else {
              interimChunk += text;
            }
          }
          const combinedSpeech = `${finalChunk}${interimChunk}`.trim();
          const base = voiceBaseInputRef.current;
          setInput(base ? (combinedSpeech ? `${base} ${combinedSpeech}` : base) : combinedSpeech);
        } catch {
          // Safely ignore unexpected result payload shapes
        }
      };

      recognition.onerror = (ev) => {
        const code = ev?.error || '';
        recognitionRef.current = null;
        setListening(false);
        if (code === 'aborted') return;
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          showToast(
            'Microphone access was blocked. Please allow microphone permission in your browser.',
            'error',
          );
          return;
        }
        if (code === 'no-speech') {
          showToast('No speech detected. Tap the mic and try speaking clearly.', 'info');
          return;
        }
        if (code === 'audio-capture') {
          showToast('No microphone found on this device.', 'error');
          return;
        }
        if (code === 'network') {
          showToast('Voice service needs an internet connection. Please try again.', 'error');
          return;
        }
        showToast('Could not capture voice input. Please try again.', 'error');
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      recognitionRef.current = null;
      setListening(false);
      showToast('Could not start voice capture. Please check mic permissions.', 'error');
    }
  };

  const sendMessage = async (textOverride?: string) => {
    const text = (textOverride ?? input).trim();
    if (!text || sending) return;
    if (listening) stopVoice();
    setSending(true);
    setInput('');
    setFollowUps([]);
    const currentImg = imageData;
    setImageData('');

    const tempUserMsg: ChatMessage = {
      id: Date.now(),
      role: 'user',
      content: text,
      imageData: currentImg || null,
      createdAt: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, tempUserMsg]);

    try {
      const res = await authFetch('/api/farmer/chat/send', {
        method: 'POST',
        body: JSON.stringify({
          conversationId: activeId,
          message: text,
          language,
          cropSlug: cropContext,
          imageData: currentImg || undefined,
        }),
      });
      const data = (await res.json().catch(() => ({}))) as {
        conversationId?: number;
        message?: ChatMessage;
        followUps?: string[];
        error?: string;
      };
      if (!res.ok || !data.message) {
        throw new Error(data.error || 'Could not reach AI assistant.');
      }
      setActiveId(data.conversationId);
      setMessages((prev) => [...prev, data.message!]);
      setFollowUps(Array.isArray(data.followUps) ? data.followUps.slice(0, 3) : []);
      await loadConversations();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Assistant error.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-dm-ink">{t('aiAssistant')}</h1>
          <p className="text-xs sm:text-sm text-dm-muted">
            Multilingual guidance grounded in verified treatments and government schemes
          </p>
        </div>
        <div className="flex items-center gap-2">
          <LanguageSwitcher />
          <button
            type="button"
            onClick={startNew}
            className="min-h-[38px] px-3 py-1.5 bg-dm-surface border border-dm-border rounded-xl text-xs font-semibold text-dm-accent hover:bg-dm-light inline-flex items-center gap-1.5 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            New Chat
          </button>
        </div>
      </div>

      <div className="grid lg:grid-cols-12 gap-5 items-stretch">
        {/* Conversation History */}
        <aside className="hidden lg:flex lg:col-span-3 flex-col bg-dm-surface border border-dm-border rounded-2xl overflow-hidden max-h-[620px]">
          <div className="px-4 py-3 border-b border-dm-border text-xs font-semibold text-dm-muted">
            Conversation History
          </div>
          <div className="flex-1 overflow-y-auto divide-y divide-dm-border">
            {conversations.length === 0 ? (
              <p className="p-4 text-xs text-dm-muted">No saved chats yet.</p>
            ) : (
              conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => openConversation(c.id)}
                  className={`w-full px-4 py-3 text-left hover:bg-dm-bg cursor-pointer ${
                    activeId === c.id ? 'bg-dm-light' : ''
                  }`}
                >
                  <p className="text-xs font-semibold text-dm-ink truncate">{c.title}</p>
                  <p className="text-[11px] text-dm-muted mt-0.5 uppercase">
                    {c.language} · {formatDate(c.updatedAt)}
                  </p>
                </button>
              ))
            )}
          </div>
        </aside>

        {/* Active Chat */}
        <section className="lg:col-span-9 bg-dm-surface border border-dm-border rounded-2xl flex flex-col h-[560px] lg:h-[620px]">
          {/* Crop context selector */}
          <div className="px-4 py-2.5 border-b border-dm-border flex items-center gap-2 overflow-x-auto">
            <span className="text-xs font-semibold text-dm-muted whitespace-nowrap">Crop:</span>
            {['general', 'rice', 'tomato', 'maize', 'cotton', 'ragi', 'sugarcane'].map((slug) => (
              <button
                key={slug}
                type="button"
                onClick={() => setCropContext(slug)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium capitalize whitespace-nowrap shrink-0 cursor-pointer ${
                  cropContext === slug
                    ? 'bg-dm-primary text-white'
                    : 'bg-dm-bg text-dm-muted hover:text-dm-ink'
                }`}
              >
                {slug}
              </button>
            ))}
          </div>

          <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
            {messages.length === 0 ? (
              <div className="h-full flex flex-col justify-center items-center text-center max-w-lg mx-auto">
                <div className="w-12 h-12 rounded-2xl bg-dm-light text-dm-accent-soft flex items-center justify-center mb-3">
                  <MessageSquare className="w-6 h-6" aria-hidden="true" />
                </div>
                <h2 className="text-base font-bold text-dm-ink">
                  Ask DhartiMitr in English, ಕನ್ನಡ, or हिन्दी
                </h2>
                <p className="text-xs text-dm-muted mt-1 mb-5">
                  Tap a suggested question below or upload a leaf photo with your question.
                </p>
                <div className="grid sm:grid-cols-2 gap-2 w-full">
                  {SUGGESTED.map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => sendMessage(q)}
                      className="p-3 text-left text-xs font-medium bg-dm-bg hover:bg-dm-light border border-dm-border rounded-xl text-dm-ink transition-colors cursor-pointer"
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === 'user'
                        ? 'bg-dm-primary text-white'
                        : 'bg-dm-bg border border-dm-border text-dm-ink'
                    }`}
                  >
                    {m.imageData && (
                      <img
                        src={m.imageData}
                        alt="Uploaded crop query"
                        className="max-h-40 rounded-lg mb-2 object-cover"
                      />
                    )}
                    {m.content}
                  </div>
                </div>
              ))
            )}
            {!sending && followUps.length > 0 && messages[messages.length - 1]?.role === 'assistant' && (
              <div className="flex flex-wrap gap-2 pt-1">
                {followUps.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    disabled={sending}
                    onClick={() => sendMessage(chip)}
                    className="px-3 py-1.5 rounded-full bg-dm-light hover:bg-dm-primary hover:text-white border border-dm-border text-dm-accent text-xs font-medium transition-colors cursor-pointer disabled:opacity-50"
                  >
                    {chip}
                  </button>
                ))}
              </div>
            )}
            {sending && (
              <div className="flex justify-start">
                <div className="px-4 py-3 rounded-2xl bg-dm-light text-dm-accent text-xs font-medium inline-flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-dm-accent-soft animate-pulse" aria-hidden="true" />
                  <span>Thinking…</span>
                </div>
              </div>
            )}
            <div ref={bottomRef} />
          </div>

          {imageData && (
            <div className="px-4 py-2 bg-dm-light border-t border-dm-border flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <img src={imageData} alt="Attachment preview" className="w-9 h-9 rounded object-cover" />
                <span className="text-xs font-medium text-dm-accent">Photo attached</span>
              </div>
              <button
                type="button"
                onClick={() => setImageData('')}
                className="p-1 text-dm-accent cursor-pointer"
                aria-label="Remove attachment"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
            className="p-3 border-t border-dm-border flex items-center gap-2"
          >
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleImage}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="min-w-[44px] min-h-[44px] rounded-xl bg-dm-bg hover:bg-dm-light text-dm-accent flex items-center justify-center border border-dm-border shrink-0 cursor-pointer"
              aria-label="Attach photo"
            >
              <ImagePlus className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleVoice}
              className={`min-w-[44px] min-h-[44px] rounded-xl flex items-center justify-center border shrink-0 cursor-pointer transition-colors ${
                listening
                  ? 'bg-[#DC2626] border-[#DC2626] text-white animate-pulse'
                  : 'bg-dm-bg hover:bg-dm-light text-dm-accent border-dm-border'
              }`}
              aria-label={listening ? t('voiceStop') : t('voiceStart')}
              aria-pressed={listening}
              title={listening ? 'Stop voice capture' : 'Speak your question'}
            >
              {listening ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>
            <input
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={listening ? 'Listening… speak now' : t('askPlaceholder')}
              className="flex-1 min-h-[44px] px-3.5 py-2 rounded-xl border border-dm-border text-sm bg-dm-surface text-dm-ink placeholder:text-dm-muted focus:outline-none focus:ring-2 focus:ring-dm-accent-soft"
            />
            <button
              type="submit"
              disabled={sending || !input.trim()}
              className="min-h-[44px] px-4 bg-dm-primary hover:bg-dm-dark disabled:opacity-50 text-white rounded-xl font-semibold text-sm inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
            >
              <Send className="w-4 h-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t('send')}</span>
            </button>
          </form>
        </section>
      </div>
    </div>
  );
}
