"use client";

import { useEffect, useRef, type ReactNode } from "react";

type RevealProps = {
  children: ReactNode;
  className?: string;
};

/**
 * Envuelve una sección y la anima al entrar en pantalla.
 *
 * El HTML del servidor llega visible (sin `.reveal`). Solo en el cliente se
 * añade `.reveal` (oculta) y, al intersectar, `.in` (muestra). Así, si falla
 * el JS o el observer, el contenido nunca queda invisible. Con
 * `prefers-reduced-motion` el CSS de `.reveal` ya lo deja visible.
 */
export function Reveal({ children, className }: RevealProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    // Si ya está en pantalla al montar, no se oculta para evitar un parpadeo.
    const rect = el.getBoundingClientRect();
    if (rect.top < window.innerHeight && rect.bottom > 0) return;

    if (typeof IntersectionObserver === "undefined") return;

    el.classList.add("reveal");
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("in");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(el);

    return () => observer.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
