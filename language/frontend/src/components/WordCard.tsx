import { useRef, useState, type MouseEvent } from 'react';
import { NavLink } from 'react-router-dom';
import type { WordModel } from '../types/models';

interface WordCardProps {
  word: WordModel;
}

export function WordCard({ word }: WordCardProps) {
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const [playing, setPlaying] = useState(false);

  const posLabel =
    word.partOfSpeech?.shortTitle ??
    word.partOfSpeech?.title ??
    `POS #${word.partOfSpeechId}`;
  const firstMeaning = word.meanings?.[0];
  const firstPronunciation = word.pronunciations?.[0];
  const cefr = firstMeaning?.cefrLevel?.toUpperCase();

  function handlePlayAudio(e: MouseEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();

    const audioSrc = firstPronunciation?.audio;
    if (!audioSrc) return;

    if (!audioRef.current) {
      audioRef.current = new Audio(audioSrc);
      audioRef.current.onended = () => setPlaying(false);
      audioRef.current.onerror = () => setPlaying(false);
    } else if (audioRef.current.src !== audioSrc) {
      audioRef.current.src = audioSrc;
    }

    if (playing) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      setPlaying(false);
    } else {
      audioRef.current
        .play()
        .then(() => setPlaying(true))
        .catch(() => setPlaying(false));
    }
  }

  return (
    <NavLink
      to={`/words/${word.id}`}
      className={({ isActive }) =>
        `block rounded-2xl border p-5 transition ${
          isActive
            ? 'border-blue-600 bg-blue-50/30'
            : 'border-slate-200/90 bg-white hover:border-blue-400 hover:shadow-xs'
        }`
      }
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <h3 className="text-xl font-bold tracking-tight text-slate-900">
            {word.value}
          </h3>
          {firstPronunciation?.value && (
            <span className="text-sm text-slate-400">
              {firstPronunciation.value}
            </span>
          )}
          {firstPronunciation?.audio && (
            <button
              type="button"
              onClick={handlePlayAudio}
              aria-label="Play pronunciation"
              className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-blue-50 hover:text-blue-600"
            >
              <svg
                className="h-3.5 w-3.5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5" />
                {playing ? (
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07" />
                ) : (
                  <path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14" />
                )}
              </svg>
            </button>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="rounded-md bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
            {posLabel}
          </span>
          {cefr && (
            <span className="rounded-md bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-600">
              {cefr}
            </span>
          )}
        </div>
      </div>

      {firstMeaning && (
        <div className="mt-2.5 space-y-1">
          <p className="text-sm text-slate-600">{firstMeaning.value}</p>
          {firstMeaning.shortValue && (
            <p className="text-sm font-semibold text-slate-900">
              {firstMeaning.shortValue}
            </p>
          )}
        </div>
      )}
    </NavLink>
  );
}
