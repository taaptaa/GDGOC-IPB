import React, { useEffect, useRef, useState } from 'react';
import { Loader2, Mic, MicOff, Send, Sparkles, Volume2, VolumeX } from 'lucide-react';
import type { MenuItem } from '../types';
import { parsePosUtteranceSmart } from '../lib/aiClients';
import type { NaturalPosParseResult } from '../lib/posNaturalParser';

interface BrowserSpeechRecognition {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => BrowserSpeechRecognition;

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

export function speakIndonesian(text: string, onEnd?: () => void): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return false;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = 'id-ID';
    utter.rate = 1.02;
    if (onEnd) {
      utter.onend = onEnd;
      utter.onerror = onEnd;
    }
    window.speechSynthesis.speak(utter);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export function stopSpeakingIndonesian(): void {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function VoicePosBar({
  menus,
  onApplyParsed,
  onSpeakTotal,
  preferLocalOnly = false,
  examples = [
    'Kopi susu aren dua sama roti panggang satu, bayar gocap',
    'Americano telu karo cokelat loro, bawa pulang',
    'Roti panggangnya nggak jadi, ganti QRIS',
  ],
}: {
  menus: MenuItem[];
  onApplyParsed: (result: NaturalPosParseResult) => void;
  onSpeakTotal?: () => void;
  preferLocalOnly?: boolean;
  examples?: string[];
}) {
  const [text, setText] = useState('');
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [lastResult, setLastResult] = useState<NaturalPosParseResult | null>(null);
  const [speechError, setSpeechError] = useState('');
  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);

  const speechSupported = Boolean(getSpeechRecognitionCtor());
  const ttsSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      stopSpeakingIndonesian();
    };
  }, []);

  const handleToggleSpeak = () => {
    if (!onSpeakTotal) return;
    if (speaking) {
      stopSpeakingIndonesian();
      setSpeaking(false);
      return;
    }
    if (!ttsSupported) {
      setSpeechError('Browser ini belum mendukung pembaca suara (Text-to-Speech).');
      return;
    }
    setSpeechError('');
    setSpeaking(true);
    onSpeakTotal();
    window.setTimeout(() => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window && !window.speechSynthesis.speaking) {
        setSpeaking(false);
      }
    }, 600);
  };

  const runParse = async (utterance: string) => {
    const trimmed = utterance.trim();
    if (!trimmed || parsing) return;
    setParsing(true);
    setSpeechError('');
    try {
      const parsed = await parsePosUtteranceSmart(trimmed, menus, { preferLocalOnly });
      setLastResult(parsed);
      onApplyParsed(parsed);
      setText('');
    } finally {
      setParsing(false);
    }
  };

  const toggleMic = () => {
    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setSpeechError('Browser ini belum mendukung mikrofon Web Speech API. Silakan ketik pesanan.');
      return;
    }

    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      setSpeechError('Pengenalan suara butuh koneksi internet. Saat offline, ketik pesanan langsung di kolom ini.');
      return;
    }

    setSpeechError('');
    const rec = new Ctor();
    rec.lang = 'id-ID';
    rec.continuous = false;
    rec.interimResults = true;
    rec.onresult = (event) => {
      let transcript = '';
      for (let i = 0; i < event.results.length; i += 1) {
        transcript += event.results[i][0]?.transcript || '';
      }
      setText(transcript);
    };
    rec.onerror = (event) => {
      setListening(false);
      if (event.error !== 'no-speech') {
        setSpeechError(`Mikrofon tidak dapat membaca suara (${event.error}).`);
      }
    };
    rec.onend = () => {
      setListening(false);
    };

    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  return (
    <div className="surface p-4 space-y-3 border border-white/15">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-white/10 text-[#EEF3FA]">
            <Sparkles className="h-4 w-4" />
          </span>
          <div>
            <p className="text-xs font-bold text-white">Kasir Suara &amp; Bahasa Alami</p>
            <p className="text-[11px] text-[var(--ink-muted)]">
              Ucapkan atau ketik pesanan (Indonesia/Jawa/Sunda + revisi &amp; nominal bayar)
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {lastResult && (
            <span className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[10px] font-semibold text-[#BAC4D8]">
              {lastResult.source === 'GEMINI' ? 'AI Gemini' : 'Parser Lokal Deterministik'}
            </span>
          )}
          {onSpeakTotal && (
            <button
              type="button"
              onClick={handleToggleSpeak}
              title={speaking ? 'Hentikan pembacaan suara' : 'Bacakan ringkasan pesanan (id-ID)'}
              className={`btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                speaking ? 'text-[#FBBF24] border-[#FBBF24]/40' : 'text-white'
              }`}
            >
              {speaking ? <VolumeX className="h-3.5 w-3.5" /> : <Volume2 className="h-3.5 w-3.5" />}
              {speaking ? 'Berhenti' : 'Bacakan'}
            </button>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runParse(text);
        }}
        className="flex flex-wrap sm:flex-nowrap items-center gap-2"
      >
        <button
          type="button"
          onClick={toggleMic}
          disabled={!speechSupported && !listening}
          title={speechSupported ? 'Rekam pesanan lewat mikrofon' : 'Mikrofon tidak didukung browser ini'}
          className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
            listening
              ? 'border-[#FB7185]/60 bg-[#FB7185]/20 text-[#FB7185] animate-pulse'
              : 'border-white/15 bg-white/[0.07] text-white hover:bg-white/[0.14]'
          } disabled:opacity-45`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>

        <input
          type="text"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder='Contoh: "Kopi susu aren 2, roti panggang 1, bayar 50rb"'
          className="glass-input min-w-0 flex-1 rounded-xl px-3.5 py-2.5 text-sm outline-none"
        />

        <button
          type="submit"
          disabled={parsing || !text.trim()}
          className="btn-coral inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-4 text-xs font-bold cursor-pointer disabled:opacity-50"
        >
          {parsing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
          Catat
        </button>
      </form>

      <div className="flex flex-wrap gap-1.5">
        {examples.map((ex) => (
          <button
            key={ex}
            type="button"
            onClick={() => void runParse(ex)}
            className="rounded-full border border-white/12 bg-white/[0.04] px-2.5 py-1 text-[11px] text-[#CBD5E7] hover:bg-white/[0.1] hover:text-white transition-colors cursor-pointer text-left"
          >
            “{ex}”
          </button>
        ))}
      </div>

      {speechError && (
        <p className="text-xs text-[#FBBF24]">{speechError}</p>
      )}

      {lastResult && (
        <div className="rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs text-[#CBD5E7] flex flex-wrap items-center justify-between gap-2">
          <span>{lastResult.summary}</span>
          {lastResult.unrecognizedPhrases.length > 0 && (
            <span className="text-[#FBBF24]">
              Diabaikan (di luar menu): {lastResult.unrecognizedPhrases.join(', ')}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
