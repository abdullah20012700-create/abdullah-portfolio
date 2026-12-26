"use client";

import { useEffect, useRef, useState } from "react";
import brandMark from "@/assets/brand-mark.png";

interface BrandLogoProps {
  className?: string;
}

/**
 * Renders the frosted-glass mask emblem inside a protected canvas with a
 * transparent anti-drag / anti-context-menu overlay (no exposed <img> tag).
 */
export function BrandLogo({ className = "h-10 w-10 sm:h-11 sm:w-11" }: BrandLogoProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let ctx: CanvasRenderingContext2D | null = null;
    try {
      ctx = canvas.getContext("2d");
    } catch {
      return;
    }
    if (!ctx) return;

    let active = true;
    const img = new Image();
    img.decoding = "async";
    img.onload = () => {
      if (!active || !ctx || !canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 3);
      const size = 96;
      canvas.width = size * dpr;
      canvas.height = size * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      ctx.clearRect(0, 0, size, size);
      ctx.drawImage(img, 0, 0, size, size);
      setLoaded(true);
    };
    img.src = brandMark.src;

    return () => {
      active = false;
    };
  }, []);

  return (
    <span
      data-protected-asset="true"
      onContextMenu={(e) => e.preventDefault()}
      onDragStart={(e) => e.preventDefault()}
      className={`protected-asset relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-xl border border-sand-300/45 bg-gradient-to-br from-tealglass-700 to-charcoal-900 shadow-glass-btn ring-1 ring-white/25 ${className}`}
    >
      {/* Subtle non-interactive fallback while canvas paints */}
      {!loaded ? (
        <span
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-br from-tealglass-600 via-charcoal-800 to-espresso-900"
        />
      ) : null}

      <canvas
        ref={canvasRef}
        role="img"
        aria-label="Abdullah Brand Logo"
        draggable={false}
        className={`protected-media h-full w-full select-none object-cover transition-opacity duration-200 ${
          loaded ? "opacity-100" : "opacity-0"
        }`}
      />

      {/* Transparent protective shield layer blocking save/drag/inspect gestures */}
      <span
        aria-hidden="true"
        onContextMenu={(e) => e.preventDefault()}
        onDragStart={(e) => e.preventDefault()}
        className="absolute inset-0 z-10 cursor-pointer bg-transparent"
      />
    </span>
  );
}
