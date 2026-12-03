import { useEffect, useRef, useState } from 'react';
import { formatMoney } from '../lib/format';

interface AnimatedNumberProps {
  value: number;
  signed?: boolean;
  className?: string;
}

export function AnimatedNumber({ value, signed = false, className = '' }: AnimatedNumberProps) {
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const start = prevRef.current;
    const end = value;
    if (start === end) return;

    const duration = 380;
    const startTime = performance.now();
    let rafId = 0;

    const step = (now: number) => {
      const t = Math.min(1, (now - startTime) / duration);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(start + (end - start) * eased));
      if (t < 1) {
        rafId = requestAnimationFrame(step);
      } else {
        prevRef.current = end;
      }
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      prevRef.current = end;
    };
  }, [value]);

  return <span className={`tabular-nums ${className}`}>{formatMoney(display, signed)}</span>;
}
