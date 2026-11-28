"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export interface Recording {
  blob: Blob;
  ext: "webm" | "mp4";
  duration: number; // seconds
  avgRms: number;
}

export type RecorderError = "denied" | "unsupported" | "failed";

function pickMime(): { mime: string; ext: "webm" | "mp4" } | null {
  if (typeof MediaRecorder === "undefined") return null;
  if (MediaRecorder.isTypeSupported("audio/webm")) return { mime: "audio/webm", ext: "webm" };
  if (MediaRecorder.isTypeSupported("audio/mp4")) return { mime: "audio/mp4", ext: "mp4" };
  return { mime: "", ext: "webm" };
}

export function useRecorder() {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);

  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const ctxRef = useRef<AudioContext | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const startRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const rmsRef = useRef<{ sum: number; n: number }>({ sum: 0, n: 0 });
  const rafRef = useRef<number | null>(null);
  const cancelledRef = useRef(false);
  const resolveRef = useRef<((r: Recording | null) => void) | null>(null);
  const extRef = useRef<"webm" | "mp4">("webm");

  const cleanup = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (rafRef.current) cancelAnimationFrame(rafRef.current);
    timerRef.current = null;
    rafRef.current = null;
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    ctxRef.current?.close().catch(() => {});
    ctxRef.current = null;
    recRef.current = null;
    setRecording(false);
    setElapsed(0);
  }, []);

  useEffect(() => cleanup, [cleanup]);

  /** Starts recording. Returns null on success, or an error code. */
  const start = useCallback(async (): Promise<RecorderError | null> => {
    const fmt = pickMime();
    if (!fmt || !navigator.mediaDevices?.getUserMedia) return "unsupported";
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch (e) {
      const name = (e as DOMException)?.name;
      return name === "NotAllowedError" || name === "SecurityError" ? "denied" : "failed";
    }
    try {
      streamRef.current = stream;
      extRef.current = fmt.ext;
      const rec = fmt.mime ? new MediaRecorder(stream, { mimeType: fmt.mime }) : new MediaRecorder(stream);
      recRef.current = rec;
      chunksRef.current = [];
      cancelledRef.current = false;
      rmsRef.current = { sum: 0, n: 0 };

      // Volume metering for the noise check
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      const ctx = new Ctx();
      ctxRef.current = ctx;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 2048;
      ctx.createMediaStreamSource(stream).connect(analyser);
      const buf = new Float32Array(analyser.fftSize);
      const tick = () => {
        analyser.getFloatTimeDomainData(buf);
        let s = 0;
        for (let i = 0; i < buf.length; i++) s += buf[i] * buf[i];
        rmsRef.current.sum += Math.sqrt(s / buf.length);
        rmsRef.current.n += 1;
        rafRef.current = requestAnimationFrame(tick);
      };
      tick();

      rec.ondataavailable = (e) => {
        if (e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        const duration = (performance.now() - startRef.current) / 1000;
        const { sum, n } = rmsRef.current;
        const type = rec.mimeType || (extRef.current === "mp4" ? "audio/mp4" : "audio/webm");
        const result: Recording | null = cancelledRef.current
          ? null
          : {
              blob: new Blob(chunksRef.current, { type }),
              ext: type.includes("mp4") ? "mp4" : extRef.current,
              duration,
              avgRms: n ? sum / n : 0,
            };
        cleanup();
        resolveRef.current?.(result);
        resolveRef.current = null;
      };

      startRef.current = performance.now();
      rec.start(250);
      setRecording(true);
      setElapsed(0);
      timerRef.current = window.setInterval(() => {
        setElapsed(Math.floor((performance.now() - startRef.current) / 1000));
      }, 250);
      return null;
    } catch {
      cleanup();
      return "failed";
    }
  }, [cleanup]);

  /** Stops and resolves with the recording (null if cancelled/not recording). */
  const stop = useCallback((): Promise<Recording | null> => {
    const rec = recRef.current;
    if (!rec || rec.state === "inactive") return Promise.resolve(null);
    return new Promise((resolve) => {
      resolveRef.current = resolve;
      rec.stop();
    });
  }, []);

  const cancel = useCallback(() => {
    cancelledRef.current = true;
    const rec = recRef.current;
    if (rec && rec.state !== "inactive") rec.stop();
    else cleanup();
  }, [cleanup]);

  return { recording, elapsed, start, stop, cancel };
}

/**
 * Same interface as useRecorder, but records nothing: for pages where the mic is blocked
 * (e.g. a sandboxed artifact). Produces a silent placeholder clip that passes the size and
 * volume checks, so only the duration (< 2 s = Noise) and the mock scenario decide the result.
 */
export function useSimulatedRecorder() {
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const startRef = useRef(0);
  const timerRef = useRef<number | null>(null);

  const reset = useCallback(() => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    timerRef.current = null;
    setRecording(false);
    setElapsed(0);
  }, []);

  useEffect(() => reset, [reset]);

  const start = useCallback(async (): Promise<RecorderError | null> => {
    startRef.current = performance.now();
    setRecording(true);
    setElapsed(0);
    timerRef.current = window.setInterval(() => {
      setElapsed(Math.floor((performance.now() - startRef.current) / 1000));
    }, 250);
    return null;
  }, []);

  const stop = useCallback(async (): Promise<Recording | null> => {
    if (!timerRef.current) return null;
    const duration = (performance.now() - startRef.current) / 1000;
    reset();
    return { blob: new Blob([new Uint8Array(4096)], { type: "audio/webm" }), ext: "webm", duration, avgRms: 0.05 };
  }, [reset]);

  return { recording, elapsed, start, stop, cancel: reset };
}
