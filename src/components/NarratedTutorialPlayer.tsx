import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  RotateCcw,
  Subtitles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react';
import type { ProductTutorial, TutorialAccent } from '../data/productTutorials';

interface NarratedTutorialPlayerProps {
  tutorial: ProductTutorial;
  autoPlay?: boolean;
  compact?: boolean;
  ctaLabel?: string;
  onCtaClick?: () => void;
  onPlayStart?: () => void;
}

const ACCENT_STYLES: Record<
  TutorialAccent,
  { glow: string; kicker: string; bulletDot: string; progressFill: string }
> = {
  indigo: {
    glow: 'from-indigo-500/20 via-slate-900/10 to-transparent',
    kicker: 'border-indigo-400/30 bg-indigo-500/15 text-indigo-200',
    bulletDot: 'text-indigo-400',
    progressFill: 'bg-indigo-400',
  },
  emerald: {
    glow: 'from-emerald-500/20 via-slate-900/10 to-transparent',
    kicker: 'border-emerald-400/30 bg-emerald-500/15 text-emerald-200',
    bulletDot: 'text-emerald-400',
    progressFill: 'bg-emerald-400',
  },
  amber: {
    glow: 'from-amber-500/20 via-slate-900/10 to-transparent',
    kicker: 'border-amber-400/30 bg-amber-500/15 text-amber-200',
    bulletDot: 'text-amber-400',
    progressFill: 'bg-amber-400',
  },
  rose: {
    glow: 'from-rose-500/20 via-slate-900/10 to-transparent',
    kicker: 'border-rose-400/30 bg-rose-500/15 text-rose-200',
    bulletDot: 'text-rose-400',
    progressFill: 'bg-rose-400',
  },
  slate: {
    glow: 'from-slate-400/20 via-slate-900/10 to-transparent',
    kicker: 'border-slate-400/30 bg-slate-500/20 text-slate-200',
    bulletDot: 'text-slate-300',
    progressFill: 'bg-slate-300',
  },
};

const FALLBACK_SLIDE_MS = 7500;

export function NarratedTutorialPlayer({
  tutorial,
  autoPlay = false,
  compact = false,
  ctaLabel,
  onCtaClick,
  onPlayStart,
}: NarratedTutorialPlayerProps) {
  const [slideIndex, setSlideIndex] = useState(0);
  const [isPlaying, setIsPlaying] = useState(autoPlay);
  const [hasStarted, setHasStarted] = useState(autoPlay);
  const [isFinished, setIsFinished] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [showCaptions, setShowCaptions] = useState(true);
  const [playbackRate, setPlaybackRate] = useState<1 | 1.25 | 1.5>(1);
  const [slideProgress, setSlideProgress] = useState(0);
  const [audioFailed, setAudioFailed] = useState(false);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const fallbackTimerRef = useRef<number | null>(null);
  const firedStartRef = useRef(false);

  const slides = tutorial.slides;
  const currentSlide = slides[slideIndex] || slides[0];
  const accent = ACCENT_STYLES[currentSlide?.accent || 'indigo'];

  const clearFallbackTimer = useCallback(() => {
    if (fallbackTimerRef.current !== null) {
      window.clearInterval(fallbackTimerRef.current);
      fallbackTimerRef.current = null;
    }
  }, []);

  // Reset when tutorial changes
  useEffect(() => {
    clearFallbackTimer();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setSlideIndex(0);
    setSlideProgress(0);
    setIsFinished(false);
    setAudioFailed(false);
    setIsPlaying(autoPlay);
    setHasStarted(autoPlay);
    firedStartRef.current = false;
  }, [tutorial.id, autoPlay, clearFallbackTimer]);

  const advanceSlide = useCallback(() => {
    clearFallbackTimer();
    setSlideIndex((prev) => {
      if (prev < slides.length - 1) {
        setSlideProgress(0);
        return prev + 1;
      }
      setIsPlaying(false);
      setIsFinished(true);
      setSlideProgress(1);
      return prev;
    });
  }, [clearFallbackTimer, slides.length]);

  // Synchronize HTML5 audio playback with current slide & play state
  useEffect(() => {
    const audio = audioRef.current;
    clearFallbackTimer();

    if (!isPlaying) {
      if (audio) audio.pause();
      return;
    }

    if (!firedStartRef.current) {
      firedStartRef.current = true;
      onPlayStart?.();
    }

    if (audio && currentSlide?.audioUrl && !audioFailed) {
      const targetSrc = currentSlide.audioUrl;
      if (!audio.src.endsWith(targetSrc)) {
        audio.src = targetSrc;
        audio.load();
      }
      audio.muted = isMuted;
      audio.playbackRate = playbackRate;
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch(() => {
          // Autoplay or audio load blocked -> fall back to timed captions mode
          setAudioFailed(true);
        });
      }
      return;
    }

    // Fallback timed progression if audio is unavailable
    const startedAt = Date.now();
    const durationMs = FALLBACK_SLIDE_MS / playbackRate;
    fallbackTimerRef.current = window.setInterval(() => {
      const elapsed = Date.now() - startedAt;
      const pct = Math.min(1, elapsed / durationMs);
      setSlideProgress(pct);
      if (pct >= 1) {
        advanceSlide();
      }
    }, 80);

    return () => clearFallbackTimer();
  }, [isPlaying, slideIndex, currentSlide?.audioUrl, audioFailed, isMuted, playbackRate, advanceSlide, clearFallbackTimer, onPlayStart]);

  // Keep mute & speed in sync even while playing
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
      audioRef.current.playbackRate = playbackRate;
    }
  }, [isMuted, playbackRate]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearFallbackTimer();
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, [clearFallbackTimer]);

  const handleTogglePlay = () => {
    if (isFinished) {
      setSlideIndex(0);
      setSlideProgress(0);
      setIsFinished(false);
      setAudioFailed(false);
      setHasStarted(true);
      setIsPlaying(true);
      return;
    }
    setHasStarted(true);
    setAudioFailed(false);
    setIsPlaying((prev) => !prev);
  };

  const goToSlide = (idx: number) => {
    const clamped = Math.max(0, Math.min(slides.length - 1, idx));
    clearFallbackTimer();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setSlideIndex(clamped);
    setSlideProgress(0);
    setIsFinished(false);
    setAudioFailed(false);
    if (!hasStarted) {
      setHasStarted(true);
      setIsPlaying(true);
    }
  };

  const cycleSpeed = () => {
    setPlaybackRate((prev) => (prev === 1 ? 1.25 : prev === 1.25 ? 1.5 : 1));
  };

  return (
    <div className="overflow-hidden rounded-xl border border-[#27272A] bg-[#0B0F17] text-white shadow-sm">
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={(e) => {
          const el = e.currentTarget;
          if (el.duration && Number.isFinite(el.duration) && el.duration > 0) {
            setSlideProgress(Math.min(1, el.currentTime / el.duration));
          }
        }}
        onEnded={() => advanceSlide()}
        onError={() => setAudioFailed(true)}
      />

      {/* Top segmented chapter progress bar */}
      <div className="flex gap-1.5 px-4 pt-3.5">
        {slides.map((s, idx) => {
          const fillPct =
            idx < slideIndex ? 100 : idx === slideIndex ? Math.round(slideProgress * 100) : 0;
          return (
            <button
              key={s.id}
              type="button"
              onClick={() => goToSlide(idx)}
              aria-label={`Jump to slide ${idx + 1}: ${s.headline}`}
              className="group relative h-1.5 flex-1 overflow-hidden rounded-full bg-white/15 transition-colors hover:bg-white/25"
            >
              <div
                className={`h-full rounded-full transition-[width] duration-100 ${accent.progressFill}`}
                style={{ width: `${fillPct}%` }}
              />
            </button>
          );
        })}
      </div>

      {/* Main animated slideshow canvas */}
      <div
        className={`relative overflow-hidden px-5 sm:px-7 ${
          compact ? 'min-h-[250px] py-5' : 'min-h-[300px] sm:min-h-[340px] py-6 sm:py-8'
        }`}
      >
        <div
          className={`pointer-events-none absolute inset-0 bg-gradient-to-br ${accent.glow} transition-opacity duration-500`}
        />

        <div className="relative z-10 grid items-center gap-6 md:grid-cols-12">
          <div className={tutorial.coverImage ? 'md:col-span-7' : 'md:col-span-12'}>
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium tracking-wide ${accent.kicker}`}
              >
                {currentSlide.kicker}
              </span>
              <span className="font-mono text-[11px] text-white/50">
                {tutorial.durationLabel} · Narrated Guide
              </span>
            </div>

            <h3
              key={currentSlide.id}
              className={`mt-3 font-semibold tracking-tight text-white ${
                compact ? 'text-[20px] sm:text-[22px] leading-snug' : 'text-[22px] sm:text-[28px] leading-[1.18]'
              }`}
            >
              {currentSlide.headline}
            </h3>

            <p className="mt-2.5 max-w-[58ch] text-[14px] leading-relaxed text-white/75">
              {currentSlide.body}
            </p>

            {currentSlide.bullets && currentSlide.bullets.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {currentSlide.bullets.map((item) => (
                  <span
                    key={item}
                    className="inline-flex items-center gap-1.5 rounded-md border border-white/10 bg-white/[0.06] px-2.5 py-1 text-[12px] font-medium text-white/90"
                  >
                    <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${accent.bulletDot}`} />
                    {item}
                  </span>
                ))}
              </div>
            )}
          </div>

          {tutorial.coverImage && (
            <div className="hidden md:col-span-5 md:block">
              <div className="overflow-hidden rounded-lg border border-white/15 bg-white/5 shadow-lg">
                <img
                  src={tutorial.coverImage}
                  alt={tutorial.title}
                  className={`aspect-[4/3] w-full object-cover transition-transform duration-[7000ms] ease-out ${
                    isPlaying ? 'scale-105' : 'scale-100'
                  }`}
                />
              </div>
            </div>
          )}
        </div>

        {/* Click-to-start overlay before first play */}
        {!hasStarted && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#0B0F17]/60 backdrop-blur-[2px]">
            <button
              type="button"
              onClick={handleTogglePlay}
              className="group inline-flex items-center gap-3 rounded-full bg-white px-5 py-3 text-[14px] font-semibold text-[#0B0F17] shadow-xl transition-transform hover:scale-[1.03] active:scale-[0.98]"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#0B0F17] text-white">
                <Play className="ml-0.5 h-4 w-4 fill-current" />
              </span>
              <span>Play Narrated Walkthrough ({tutorial.durationLabel})</span>
            </button>
            <p className="mt-2.5 text-[12px] text-white/70">
              English voiceover · Subtitles included
            </p>
          </div>
        )}

        {/* Completion overlay */}
        {isFinished && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0B0F17]/80 px-5 text-center backdrop-blur-[3px]">
            <p className="font-mono text-[11px] uppercase tracking-widest text-white/60">
              Walkthrough Complete
            </p>
            <h4 className="text-[20px] font-semibold text-white">{tutorial.title}</h4>
            <div className="mt-1 flex flex-wrap items-center justify-center gap-2.5">
              {ctaLabel && onCtaClick && (
                <button
                  type="button"
                  onClick={onCtaClick}
                  className="inline-flex h-10 items-center gap-2 rounded-md bg-white px-4 text-[13px] font-semibold text-[#0B0F17] hover:bg-white/90"
                >
                  {ctaLabel}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
              <button
                type="button"
                onClick={handleTogglePlay}
                className="inline-flex h-10 items-center gap-2 rounded-md border border-white/20 bg-white/10 px-4 text-[13px] font-medium text-white hover:bg-white/15"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Replay
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Live narration captions bar */}
      {showCaptions && (
        <div className="border-t border-white/10 bg-black/45 px-5 py-2.5 text-[12.5px] leading-relaxed text-white/85">
          <span className="mr-2 rounded bg-white/15 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white/75">
            CC
          </span>
          {currentSlide.narration}
        </div>
      )}

      {/* Video transport controls */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-white/10 bg-[#111622] px-4 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleTogglePlay}
            aria-label={isPlaying ? 'Pause walkthrough' : 'Play walkthrough'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white text-[#0B0F17] hover:bg-white/90"
          >
            {isFinished ? (
              <RotateCcw className="h-4 w-4" />
            ) : isPlaying ? (
              <Pause className="h-4 w-4 fill-current" />
            ) : (
              <Play className="ml-0.5 h-4 w-4 fill-current" />
            )}
          </button>

          <button
            type="button"
            onClick={() => goToSlide(slideIndex - 1)}
            disabled={slideIndex === 0}
            aria-label="Previous slide"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/75 hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={() => goToSlide(slideIndex + 1)}
            disabled={slideIndex >= slides.length - 1}
            aria-label="Next slide"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-white/75 hover:bg-white/10 hover:text-white disabled:opacity-30"
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          <span className="ml-1 font-mono text-[11px] text-white/60 tabular-nums">
            Slide {slideIndex + 1} / {slides.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setIsMuted((m) => !m)}
            aria-label={isMuted ? 'Unmute narration' : 'Mute narration'}
            className="inline-flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium text-white/75 hover:bg-white/10 hover:text-white"
          >
            {isMuted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
            <span className="hidden sm:inline">{isMuted ? 'Muted' : 'Voice'}</span>
          </button>

          <button
            type="button"
            onClick={cycleSpeed}
            aria-label="Change narration speed"
            className="inline-flex h-8 items-center rounded-md px-2 font-mono text-[11px] text-white/75 hover:bg-white/10 hover:text-white"
          >
            {playbackRate}×
          </button>

          <button
            type="button"
            onClick={() => setShowCaptions((c) => !c)}
            aria-label={showCaptions ? 'Hide captions' : 'Show captions'}
            className={`inline-flex h-8 items-center gap-1 rounded-md px-2 text-[11px] font-medium transition-colors ${
              showCaptions
                ? 'bg-white/15 text-white'
                : 'text-white/60 hover:bg-white/10 hover:text-white'
            }`}
          >
            <Subtitles className="h-4 w-4" />
            <span className="hidden sm:inline">CC</span>
          </button>

          {ctaLabel && onCtaClick && (
            <button
              type="button"
              onClick={onCtaClick}
              className="ml-1 inline-flex h-8 items-center gap-1.5 rounded-md bg-white/15 px-3 text-[12px] font-semibold text-white hover:bg-white/25"
            >
              {ctaLabel}
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

interface TutorialVideoModalProps {
  tutorial: ProductTutorial | null;
  onClose: () => void;
  ctaLabel?: string;
  onCtaClick?: () => void;
}

export function TutorialVideoModal({
  tutorial,
  onClose,
  ctaLabel,
  onCtaClick,
}: TutorialVideoModalProps) {
  useEffect(() => {
    if (!tutorial) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tutorial, onClose]);

  if (!tutorial) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-3xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-2.5 flex items-center justify-between text-white">
          <div>
            <h3 className="text-[15px] font-semibold">{tutorial.title}</h3>
            <p className="text-[12px] text-white/70">{tutorial.subtitle}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close tutorial"
            className="inline-flex h-8 w-8 items-center justify-center rounded-md bg-white/10 text-white hover:bg-white/20"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <NarratedTutorialPlayer
          tutorial={tutorial}
          autoPlay
          ctaLabel={ctaLabel}
          onCtaClick={onCtaClick}
        />
      </div>
    </div>
  );
}
