import React, { useEffect, useRef, useState } from 'react';
import { getContentBaseUrl } from '../../contentStore';

export function artAssetUrl(relPathWithoutExt: string): string {
  const clean = relPathWithoutExt.replace(/^\//, '').replace(/\.webp$/i, '');
  const rel = `${getContentBaseUrl()}data/art/${clean}.webp`;
  try {
    if (typeof window !== 'undefined' && window.location?.href && !rel.startsWith('http')) {
      return new URL(rel, window.location.href).href;
    }
  } catch {}
  return rel;
}

function withRetryParam(url: string, attempt: number): string {
  if (attempt <= 0) return url;
  return `${url}${url.includes('?') ? '&' : '?'}r=${attempt}`;
}

interface ArtSvgImageProps extends Omit<React.SVGProps<SVGImageElement>, 'href'> {
  href: string;
  onFail?: () => void;
}

/**
 * Resilient SVG <image> for Canva art pieces:
 * - On first load error (e.g. HTTP/2 burst throttling or transient network blip),
 *   retries once with a cache-busting parameter after a short jittered delay.
 * - If the retry also fails (e.g. offline & uncached), invokes `onFail` so the
 *   parent scene/thumb cleanly falls back to the code-drawn SVG illustration
 *   instead of displaying a broken-image icon.
 */
export const ArtSvgImage: React.FC<ArtSvgImageProps> = ({ href, onFail, onError, ...rest }) => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setAttempt(0);
    setFailed(false);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [href]);

  if (failed) return null;

  const effectiveHref = withRetryParam(href, attempt);

  const handleError = (e: React.SyntheticEvent<SVGImageElement, Event>) => {
    onError?.(e);
    if (attempt < 1) {
      const delay = 180 + Math.floor(Math.random() * 240);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setAttempt((a) => a + 1);
      }, delay);
    } else {
      setFailed(true);
      onFail?.();
    }
  };

  return <image {...rest} href={effectiveHref} onError={handleError} />;
};

interface ResilientImgProps extends React.ImgHTMLAttributes<HTMLImageElement> {
  src: string;
  onFail?: () => void;
}

/**
 * Resilient HTML <img> for Canva card & dictionary illustrations:
 * - Retries once with a cache-busting parameter after a short jittered delay.
 * - If the retry also fails, hides itself and invokes `onFail` so the parent
 *   cleanly falls back to <CardScene>, <ArtThumb>, or <LexThumb>.
 */
export const ResilientImg: React.FC<ResilientImgProps> = ({ src, onFail, onError, ...rest }) => {
  const [attempt, setAttempt] = useState(0);
  const [failed, setFailed] = useState(false);
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    setAttempt(0);
    setFailed(false);
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
        timerRef.current = null;
      }
    };
  }, [src]);

  if (failed) return null;

  const effectiveSrc = withRetryParam(src, attempt);

  const handleError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    onError?.(e);
    if (attempt < 1) {
      const delay = 180 + Math.floor(Math.random() * 240);
      if (timerRef.current !== null) window.clearTimeout(timerRef.current);
      timerRef.current = window.setTimeout(() => {
        timerRef.current = null;
        setAttempt((a) => a + 1);
      }, delay);
    } else {
      setFailed(true);
      onFail?.();
    }
  };

  return <img {...rest} src={effectiveSrc} onError={handleError} />;
};
