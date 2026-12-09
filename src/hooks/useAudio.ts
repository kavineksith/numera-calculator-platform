// src/hooks/useAudio.ts
// Web-Audio-API click/error sounds + speechSynthesis TTS. No external audio
// files are loaded — all sounds are synthesised on the fly.
//
// UI-03 fix: AudioSettings now matches the persisted settings schema exactly
// ({clickSounds, errorSounds, resultSounds, ttsVoice, ttsVolume, ttsLanguage}
// added; the old interface had ttsLang, which was undefined at runtime and
// crashed speak() with a TypeError whenever TTS was enabled). All nine audio
// settings are now honored.

"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { AudioSettings as AudioSettingsSchema } from "@/lib/validation/settings";

export type AudioSettings = AudioSettingsSchema;

export function useAudio(settings: AudioSettings | null) {
  const ctxRef = useRef<AudioContext | null>(null);
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    if (typeof window === "undefined" || !window.speechSynthesis) return;
    const load = () => setVoices(window.speechSynthesis.getVoices());
    load();
    window.speechSynthesis.onvoiceschanged = load;
    return () => {
      window.speechSynthesis.onvoiceschanged = null;
    };
  }, []);

  const ctx = useCallback(() => {
    if (typeof window === "undefined") return null;
    if (!ctxRef.current) {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext })
          .webkitAudioContext;
      if (AC) ctxRef.current = new AC();
    }
    return ctxRef.current;
  }, []);

  const beep = useCallback(
    (freq: number, duration = 0.08, type: OscillatorType = "sine") => {
      if (!settings?.enabled) return;
      const ac = ctx();
      if (!ac) return;
      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = settings.volume * 0.3;
      osc.connect(gain);
      gain.connect(ac.destination);
      const now = ac.currentTime;
      osc.start(now);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.stop(now + duration);
    },
    [settings, ctx],
  );

  const click = useCallback(
    () => {
      // UI-03: clickSounds is honored (previously always played when enabled)
      if (settings?.clickSounds === false) return;
      beep(880, 0.04, "square");
    },
    [beep, settings],
  );
  const operatorSound = useCallback(() => {
    if (settings?.clickSounds === false) return;
    beep(660, 0.05, "triangle");
  }, [beep, settings]);
  const errorSound = useCallback(() => {
    if (!settings?.errorSounds) return;
    beep(180, 0.18, "sawtooth");
  }, [beep, settings]);
  const resultSound = useCallback(() => {
    // UI-03: resultSounds is honored (previously ignored)
    if (!settings?.resultSounds) return;
    beep(523, 0.06, "sine");
  }, [beep, settings]);

  const speak = useCallback(
    (text: string) => {
      if (!settings?.ttsEnabled) return;
      if (typeof window === "undefined" || !window.speechSynthesis) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = settings.ttsRate;
      u.volume = settings.ttsVolume; // UI-03: dedicated TTS volume (was click volume)
      u.lang = settings.ttsLanguage;
      // Prefer the configured voice (exact name match), fall back to language.
      if (settings.ttsVoice) {
        const exact = voices.find((x) => x.name === settings.ttsVoice);
        if (exact) u.voice = exact;
      }
      if (!u.voice) {
        const v = voices.find((x) =>
          x.lang.toLowerCase().startsWith(settings.ttsLanguage.toLowerCase().slice(0, 2)),
        );
        if (v) u.voice = v;
      }
      window.speechSynthesis.speak(u);
    },
    [settings, voices],
  );

  return { click, operatorSound, errorSound, resultSound, speak, voices };
}
