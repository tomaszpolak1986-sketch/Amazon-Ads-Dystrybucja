"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { objasnienie } from "@/lib/slownik";

/**
 * Jedna podpowiedz na caly panel: po najechaniu na naglowek kolumny (<th>)
 * albo na element z `data-objasnij` pokazuje objasnienie ze slownika.
 * Dziala we wszystkich tabelach naraz, bez dopisywania czegokolwiek do
 * kazdej z osobna. Okienko jest rysowane w <body>, wiec nie ucina go ani
 * przewijana tabela, ani przyklejony naglowek.
 */
export function Objasnienia() {
  const [stan, setStan] = useState<{ tekst: string; tytul: string; x: number; y: number; gora: boolean } | null>(null);

  useEffect(() => {
    let aktywny: HTMLElement | null = null;

    function nad(e: MouseEvent) {
      const t = e.target instanceof HTMLElement ? e.target : null;
      const el = t?.closest<HTMLElement>("[data-objasnij], th") ?? null;
      if (el === aktywny) return;
      aktywny = el;
      if (!el) {
        setStan(null);
        return;
      }
      const tytul = (el.dataset.objasnij || el.innerText || "").replace(/\s+/g, " ").trim();
      const tekst = objasnienie(tytul);
      if (!tekst) {
        setStan(null);
        return;
      }
      const r = el.getBoundingClientRect();
      const szer = 288; // w-72
      const x = Math.max(8, Math.min(r.left + r.width / 2 - szer / 2, window.innerWidth - szer - 8));
      // Pod elementem, chyba ze blisko dolu okna - wtedy nad nim.
      const gora = r.bottom + 140 > window.innerHeight;
      setStan({ tekst, tytul, x, y: gora ? r.top - 6 : r.bottom + 6, gora });
    }

    function znika() {
      aktywny = null;
      setStan(null);
    }

    document.addEventListener("mouseover", nad);
    window.addEventListener("scroll", znika, true);
    document.addEventListener("mousedown", znika);
    return () => {
      document.removeEventListener("mouseover", nad);
      window.removeEventListener("scroll", znika, true);
      document.removeEventListener("mousedown", znika);
    };
  }, []);

  if (!stan) return null;
  return createPortal(
    <div
      role="tooltip"
      className="pointer-events-none fixed z-[70] w-72 rounded-lg border border-border bg-surface px-3 py-2 text-xs leading-relaxed text-text shadow-lg"
      style={{
        left: stan.x,
        top: stan.y,
        transform: stan.gora ? "translateY(-100%)" : undefined,
      }}
    >
      <div className="mb-0.5 font-semibold">{stan.tytul}</div>
      <div className="text-muted">{stan.tekst}</div>
    </div>,
    document.body,
  );
}
