import React, { useState, useRef, useMemo } from 'react';
import {
  BookOpen,
  Headphones,
  Upload,
  Link as LinkIcon,
  Check,
  Trash2,
  AlertCircle,
  Volume2,
  Sparkles
} from 'lucide-react';
import type { CourseLang } from '../data/languageTemplates.ts';

interface AudioBookManagerProps {
  html: string;
  setHtml: (val: string) => void;
  currentLang: CourseLang;
}

export const AudioBookManager: React.FC<AudioBookManagerProps> = ({
  html,
  setHtml,
}) => {
  const [urlInput, setUrlInput] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const showFeedback = (text: string, type: 'success' | 'error' = 'success') => {
    setFeedback({ type, text });
    setTimeout(() => setFeedback(null), 4500);
  };

  // Estrae i dati attuali della Card 5 (Libro & Audio) dall'HTML
  const bookData = useMemo(() => {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const root = tpl.content;

    const card = root.querySelector('#audioBookCard, .card-audio-book');
    const badge = card?.querySelector('.cab-badge')?.textContent?.trim() || '📖 Libro & Audio';
    const eyebrow = card?.querySelector('.cab-sheet-eyebrow')?.textContent?.trim() || '';
    const title = card?.querySelector('#cabSheetTitle, .cab-sheet-title')?.textContent?.trim() || '';
    const text = card?.querySelector('#cabSheetText, .cab-sheet-text')?.textContent?.trim() || '';
    const translation = card?.querySelector('#cabSheetTrans, .cab-sheet-trans')?.textContent?.trim() || '';
    const audioEl = card?.querySelector('#cabAudioElement') as HTMLAudioElement | null;
    const sourceEl = card?.querySelector('#cabAudioSource') as HTMLSourceElement | null;
    const audioSrc = sourceEl?.getAttribute('src') || audioEl?.getAttribute('src') || '';
    const audioLabel = card?.querySelector('#cabAudioFileName')?.textContent?.trim() || '';

    return {
      exists: Boolean(card),
      badge,
      eyebrow,
      title,
      text,
      translation,
      audioSrc,
      audioLabel,
    };
  }, [html]);

  // Aggiorna uno o più campi dentro l'HTML della Card 5
  const updateBookHtml = (updater: (card: Element) => void, successMsg?: string) => {
    const tpl = document.createElement('template');
    tpl.innerHTML = html;
    const card = tpl.content.querySelector('#audioBookCard, .card-audio-book');
    if (!card) {
      showFeedback('Card Libro & Audio non trovata nell\'HTML attuale. Clicca "Ripristina" per ricaricarla.', 'error');
      return;
    }
    updater(card);
    setHtml(tpl.innerHTML);
    if (successMsg) showFeedback(successMsg);
  };

  const handleFieldChange = (
    field: 'eyebrow' | 'title' | 'text' | 'translation',
    value: string
  ) => {
    updateBookHtml((card) => {
      const selectorMap = {
        eyebrow: '.cab-sheet-eyebrow',
        title: '#cabSheetTitle, .cab-sheet-title',
        text: '#cabSheetText, .cab-sheet-text',
        translation: '#cabSheetTrans, .cab-sheet-trans',
      };
      const el = card.querySelector(selectorMap[field]);
      if (el) el.textContent = value;
    });
  };

  const applyAudioSource = (src: string, fileName?: string) => {
    const trimmed = src.trim();
    updateBookHtml((card) => {
      const audioEl = card.querySelector('#cabAudioElement');
      const sourceEl = card.querySelector('#cabAudioSource');
      const labelEl = card.querySelector('#cabAudioFileName');
      const statusEl = card.querySelector('#cabAudioStatusText');

      if (sourceEl) sourceEl.setAttribute('src', trimmed);
      if (audioEl) {
        if (trimmed) audioEl.setAttribute('src', trimmed);
        else audioEl.removeAttribute('src');
      }
      if (labelEl) {
        labelEl.textContent = trimmed
          ? (fileName || trimmed.split('/').pop()?.split('?')[0] || 'Traccia Audio Incorporata')
          : 'Lettura vocale automatica del testo';
      }
      if (statusEl) {
        statusEl.textContent = trimmed ? 'File Audio Incorporato' : 'Voce Automatica';
      }
    }, trimmed ? `Audio "${fileName || trimmed}" collegato al Libro!` : 'Audio personalizzato rimosso: attiva la lettura vocale automatica.');
  };

  const handleAudioFile = (file: File) => {
    const isAudio =
      file.type.startsWith('audio/') ||
      /\.(mp3|wav|ogg|m4a|aac|flac|webm)$/i.test(file.name);
    if (!isAudio) {
      showFeedback('Seleziona un file audio valido (.mp3, .wav, .ogg, .m4a).', 'error');
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      showFeedback('Il file audio supera 20 MB. Per file molto grandi incolla un URL o un percorso locale (es. audio/lezione.mp3).', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const dataUrl = e.target?.result as string;
      if (dataUrl) {
        applyAudioSource(dataUrl, file.name);
      }
    };
    reader.onerror = () => {
      showFeedback('Errore durante la lettura del file audio.', 'error');
    };
    reader.readAsDataURL(file);
  };

  const isBase64 = bookData.audioSrc.startsWith('data:');
  const sizeKb = isBase64 ? Math.round((bookData.audioSrc.length * 0.75) / 1024) : null;

  return (
    <div className="flex flex-col h-full bg-[#181d28] text-slate-100 p-5 overflow-y-auto select-text">
      {/* BANNER */}
      <div className="bg-gradient-to-r from-violet-950/80 via-slate-900 to-fuchsia-950/70 border border-violet-600/40 rounded-2xl p-4 mb-5 text-xs text-slate-200 shadow-md">
        <div className="flex items-center gap-2 font-bold text-sm text-violet-200 mb-1">
          <BookOpen className="w-4 h-4 text-violet-400 shrink-0" />
          <span>Gestore Card Centrale: Foglio di Lettura &amp; File Audio</span>
        </div>
        <p className="text-slate-300 leading-relaxed">
          Personalizza il testo del foglio di lettura nella colonna centrale e incorpora un <strong>file audio (.mp3, .wav, .m4a)</strong> dal tuo computer o da un link. Se non alleghi un file audio, il lettore legge comunque il testo ad alta voce in automatico nella lingua del corso!
        </p>
      </div>

      {feedback && (
        <div className={`mb-4 p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
          feedback.type === 'error'
            ? 'bg-rose-500/20 border-rose-500 text-rose-200'
            : 'bg-emerald-500/20 border-emerald-500 text-emerald-300'
        }`}>
          {feedback.type === 'error' ? <AlertCircle className="w-4 h-4 shrink-0" /> : <Check className="w-4 h-4 shrink-0" />}
          <span>{feedback.text}</span>
        </div>
      )}

      {!bookData.exists ? (
        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-8 text-center text-slate-400 text-xs">
          La Card 5 (&ldquo;Foglio di Lettura &amp; Audio&rdquo;) non è presente nel codice HTML corrente. Usa il pulsante <strong>Ripristina</strong> in alto per ripristinare il template completo.
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 max-w-6xl">
          {/* COLONNA 1: FILE AUDIO INCORPORATO */}
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 pb-2 border-b border-slate-800">
              <div className="flex items-center gap-2 font-bold text-sm text-white">
                <Headphones className="w-4 h-4 text-violet-400" />
                <span>1. File Audio del Libro</span>
              </div>
              <span className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                bookData.audioSrc
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                  : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
              }`}>
                {bookData.audioSrc ? (isBase64 ? `Incorporato (${sizeKb} KB)` : 'Link / Percorso') : 'Sintesi Vocale Attiva'}
              </span>
            </div>

            {/* STATO AUDIO CORRENTE + ANTEPRIMA */}
            {bookData.audioSrc ? (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-violet-500/40 space-y-2.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <Volume2 className="w-4 h-4 text-violet-400 shrink-0" />
                    <span className="text-xs font-bold text-white truncate">
                      {bookData.audioLabel || 'Audio collegato'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => applyAudioSource('')}
                    className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-500/20 hover:bg-rose-600 text-rose-300 hover:text-white text-[11px] font-bold transition-colors shrink-0"
                    title="Rimuovi file audio e torna alla lettura vocale automatica"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>Rimuovi</span>
                  </button>
                </div>
                <audio controls src={bookData.audioSrc} className="w-full h-9" />
              </div>
            ) : (
              <div className="p-3.5 rounded-xl bg-slate-950 border border-slate-800 text-xs text-slate-400 flex items-center gap-2.5">
                <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                <span>
                  Nessun file MP3 allegato: premendo Play sulla card nell&apos;anteprima, il testo verrà letto ad alta voce automaticamente.
                </span>
              </div>
            )}

            {/* DROPZONE UPLOAD AUDIO */}
            <div
              onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
              onDragLeave={() => setDragOver(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragOver(false);
                if (e.dataTransfer.files?.[0]) handleAudioFile(e.dataTransfer.files[0]);
              }}
              onClick={() => fileInputRef.current?.click()}
              className={`border-2 border-dashed rounded-2xl p-6 text-center cursor-pointer transition-all flex flex-col items-center justify-center gap-2.5 ${
                dragOver
                  ? 'border-violet-400 bg-violet-950/30 scale-[1.01]'
                  : 'border-slate-700 bg-slate-950 hover:border-violet-500'
              }`}
            >
              <div className="w-11 h-11 rounded-xl bg-violet-500/15 border border-violet-500/30 flex items-center justify-center text-violet-300">
                <Upload className="w-5 h-5" />
              </div>
              <div>
                <p className="text-sm font-bold text-white">
                  Trascina qui il tuo file audio (.mp3, .wav, .m4a)
                </p>
                <p className="text-xs text-slate-400 mt-0.5">
                  Verrà incorporato direttamente dentro il file unico HTML
                </p>
              </div>
              <span className="px-3.5 py-1.5 bg-violet-600 hover:bg-violet-500 text-white rounded-xl text-xs font-black transition-colors">
                🎧 Sfoglia File Audio
              </span>
              <input
                ref={fileInputRef}
                type="file"
                accept="audio/*,.mp3,.wav,.ogg,.m4a,.aac"
                className="hidden"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) handleAudioFile(f);
                  e.target.value = '';
                }}
              />
            </div>

            {/* URL / PERCORSO RELATIVO */}
            <div className="pt-2 border-t border-slate-800">
              <label className="block text-xs font-bold text-slate-300 mb-1.5 flex items-center gap-1.5">
                <LinkIcon className="w-3.5 h-3.5 text-blue-400" />
                <span>Oppure collega un percorso cartella (es. <code className="text-amber-300">audio/lettura.mp3</code>) o URL:</span>
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={urlInput}
                  onChange={(e) => setUrlInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && urlInput.trim()) {
                      applyAudioSource(urlInput);
                      setUrlInput('');
                    }
                  }}
                  placeholder="https://... oppure audio/lezione.mp3"
                  className="flex-1 px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-xs text-white outline-none focus:border-violet-500 font-mono"
                />
                <button
                  type="button"
                  onClick={() => {
                    if (urlInput.trim()) {
                      applyAudioSource(urlInput);
                      setUrlInput('');
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shrink-0"
                >
                  Collega
                </button>
              </div>
            </div>
          </div>

          {/* COLONNA 2: TESTO DEL FOGLIO DI LETTURA */}
          <div className="bg-slate-900 border border-slate-700 rounded-2xl p-5 space-y-4">
            <div className="flex items-center gap-2 font-bold text-sm text-white pb-2 border-b border-slate-800">
              <BookOpen className="w-4 h-4 text-fuchsia-400" />
              <span>2. Testo del Foglio di Lettura</span>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-300 mb-1">Occhiello / Sezione:</label>
                <input
                  type="text"
                  value={bookData.eyebrow}
                  onChange={(e) => handleFieldChange('eyebrow', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white outline-none focus:border-fuchsia-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Titolo del Foglio / Capitolo:</label>
                <input
                  type="text"
                  value={bookData.title}
                  onChange={(e) => handleFieldChange('title', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-white font-bold outline-none focus:border-fuchsia-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Testo da leggere e ascoltare:</label>
                <textarea
                  rows={4}
                  value={bookData.text}
                  onChange={(e) => handleFieldChange('text', e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-white text-sm leading-relaxed outline-none focus:border-fuchsia-500 resize-y"
                  placeholder="Inserisci qui il testo in lingua..."
                />
              </div>

              <div>
                <label className="block font-bold text-slate-300 mb-1">Traduzione / Nota a piè di pagina:</label>
                <textarea
                  rows={2}
                  value={bookData.translation}
                  onChange={(e) => handleFieldChange('translation', e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-slate-950 border border-slate-700 text-slate-200 outline-none focus:border-fuchsia-500 resize-y"
                  placeholder="Traduzione o commento..."
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
