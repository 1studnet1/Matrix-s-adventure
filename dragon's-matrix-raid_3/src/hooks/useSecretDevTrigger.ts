import { useCallback, useEffect, useRef } from 'react';
import { soundFX } from '../utils/sound';

const SHAKE_DELTA_THRESHOLD = 13.5;
const REQUIRED_SHAKE_MS = 10_000;
const GRACE_PAUSE_MS = 850;

export function useSecretDevTrigger(onTrigger: () => void) {
  const shakeAccumMs = useRef(0);
  const lastMotionAt = useRef(0);
  const lastSampleAt = useRef(0);
  const prevAccel = useRef<{ x: number; y: number; z: number } | null>(null);
  const motionAttached = useRef(false);

  const attachMotionListener = useCallback(() => {
    if (motionAttached.current || typeof window === 'undefined') return;
    if (!('DeviceMotionEvent' in window)) return;
    motionAttached.current = true;

    const handleMotion = (event: DeviceMotionEvent) => {
      const acc = event.accelerationIncludingGravity || event.acceleration;
      if (!acc) return;
      const x = acc.x ?? 0;
      const y = acc.y ?? 0;
      const z = acc.z ?? 0;
      const now = Date.now();

      if (prevAccel.current) {
        const dx = Math.abs(x - prevAccel.current.x);
        const dy = Math.abs(y - prevAccel.current.y);
        const dz = Math.abs(z - prevAccel.current.z);
        const delta = dx + dy + dz;

        if (delta >= SHAKE_DELTA_THRESHOLD) {
          if (now - lastMotionAt.current <= GRACE_PAUSE_MS && lastSampleAt.current > 0) {
            shakeAccumMs.current += Math.min(250, now - lastSampleAt.current);
          } else {
            shakeAccumMs.current = 0;
          }
          lastMotionAt.current = now;

          if (shakeAccumMs.current >= REQUIRED_SHAKE_MS) {
            shakeAccumMs.current = 0;
            soundFX.debugUnlock();
            onTrigger();
          }
        } else if (now - lastMotionAt.current > GRACE_PAUSE_MS) {
          shakeAccumMs.current = 0;
        }
      }

      prevAccel.current = { x, y, z };
      lastSampleAt.current = now;
    };

    window.addEventListener('devicemotion', handleMotion);
  }, [onTrigger]);

  // Request iOS motion permission cleanly during a user tap
  const requestMotionPermission = useCallback(async () => {
    try {
      const DME = window.DeviceMotionEvent as unknown as {
        requestPermission?: () => Promise<'granted' | 'denied'>;
      };
      if (DME && typeof DME.requestPermission === 'function') {
        const result = await DME.requestPermission();
        if (result === 'granted') {
          attachMotionListener();
        }
      } else {
        attachMotionListener();
      }
    } catch {
      attachMotionListener();
    }
  }, [attachMotionListener]);

  useEffect(() => {
    // Attach immediately on browsers that don't require explicit permission
    const DME = window.DeviceMotionEvent as unknown as {
      requestPermission?: () => Promise<string>;
    };
    if (!DME || typeof DME.requestPermission !== 'function') {
      attachMotionListener();
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const isShiftAltD = e.shiftKey && e.altKey && key === 'd';
      const isCtrlShiftM = (e.ctrlKey || e.metaKey) && e.shiftKey && key === 'm';
      if (isShiftAltD || isCtrlShiftM) {
        e.preventDefault();
        soundFX.debugUnlock();
        onTrigger();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [attachMotionListener, onTrigger]);

  return { requestMotionPermission };
}
