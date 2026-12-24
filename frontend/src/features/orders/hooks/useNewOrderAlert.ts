"use client";

import { useCallback, useEffect, useRef, useState } from "react";

const REPEAT_MS = 5_000;

function chime(context: AudioContext) {
  [880, 1175].forEach((frequency, index) => {
    const start = context.currentTime + index * 0.22;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.4, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + 0.2);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + 0.2);
  });
}

/**
 * Chimes until no order is waiting, and shows the count in the tab title.
 * Browsers allow sound only after a click, so staff turn it on per visit.
 */
export function useNewOrderAlert(waiting: number) {
  const [enabled, setEnabled] = useState(false);
  const context = useRef<AudioContext | null>(null);

  const toggle = useCallback(() => {
    if (!enabled) {
      context.current ??= new AudioContext();
      void context.current.resume();
      chime(context.current); // Lets staff check the volume.
    }
    setEnabled(!enabled);
  }, [enabled]);

  useEffect(() => () => void context.current?.close(), []);

  const ringing = enabled && waiting > 0;
  useEffect(() => {
    if (!ringing) return;
    const ring = () => context.current && chime(context.current);
    ring();
    const timer = setInterval(ring, REPEAT_MS);
    return () => clearInterval(timer);
  }, [ringing]);

  useEffect(() => {
    if (waiting === 0) return;
    const title = document.title;
    document.title = `(${waiting}) New order`;
    return () => {
      document.title = title;
    };
  }, [waiting]);

  return { enabled, toggle };
}
