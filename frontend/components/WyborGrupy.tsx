"use client";

import clsx from "clsx";
import { Search, Star, X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { api, type HarvestGroup } from "@/lib/api";
import { useData } from "@/lib/useData";

/**
 * Wybor kampanii i grupy, do ktorej trafi przejmowany keyword.
 *
 * Na gorze grupy sugerowane - te, ktore reklamuja te same produkty co zrodlo
 * frazy, najlepsza pierwsza. Pod spodem wszystkie pozostale grupy manualne SP
 * z keywordami, z wyszukiwarka - gdy uzytkownik wie lepiej, gdzie fraza
 * powinna trafic.
 */
export function WyborGrupy({
  profileId,
  fraza,
  zrodlo,
  sugerowane,
  wybrana,
  onWybor,
  onZamknij,
}: {
  profileId: number;
  fraza: string;
  zrodlo: string;
  sugerowane: HarvestGroup[];
  wybrana: string;
  onWybor: (g: HarvestGroup) => void;
  onZamknij: () => void;
}) {
  const [szukaj, setSzukaj] = useState("");
  const [gotowe, setGotowe] = useState(false);
  useEffect(() => setGotowe(true), []);
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onZamknij();
    document.addEventListener("keydown", k);
    return () => document.removeEventListener("keydown", k);
  }, [onZamknij]);

  const wszystkie = useData(["harvest-groups", profileId], () => api.harvestGroups(profileId));

  const idSug = useMemo(() => new Set(sugerowane.map((g) => g.ad_group_id)), [sugerowane]);
  const pozostale = useMemo(() => {
    const q = szukaj.trim().toLowerCase();
    return (wszystkie.data ?? []).filter(
      (g) =>
        !idSug.has(g.ad_group_id) &&
        (!q || `${g.campaign_name} ${g.ad_group_name}`.toLowerCase().includes(q)),
    );
  }, [wszystkie.data, szukaj, idSug]);

  const wiersz = (g: HarvestGroup, i: number | null) => (
    <button
      key={g.ad_group_id}
      type="button"
      onClick={() => onWybor(g)}
      className={clsx(
        "flex w-full items-start gap-2 rounded-lg px-3 py-2 text-left hover:bg-surface-2",
        g.ad_group_id === wybrana && "bg-accent-soft",
      )}
    >
      <span className="mt-0.5 w-4 shrink-0">
        {i === 0 && <Star className="size-3.5 fill-current text-good" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{g.campaign_name}</span>
        <span className="block truncate text-xs text-muted">
          grupa: {g.ad_group_name}
          {g.keywords ? ` · ${g.keywords} keywordów` : ""}
        </span>
      </span>
      {g.wspolne_sku != null && (
        <span className="shrink-0 text-right text-[11px] text-muted">
          {g.wspolne_sku} wspólnych produktów
          <br />
          {g.pokrycie_celu}% asortymentu grupy
        </span>
      )}
    </button>
  );

  if (!gotowe) return null;
  return createPortal(
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16"
      onMouseDown={(e) => e.target === e.currentTarget && onZamknij()}
    >
      <div className="w-full max-w-2xl rounded-xl border border-border bg-surface shadow-xl" role="dialog">
        <div className="flex items-start justify-between gap-3 border-b border-border px-4 py-3">
          <div className="min-w-0">
            <h2 className="text-sm font-semibold">Do której kampanii dodać keyword „{fraza}”?</h2>
            <p className="mt-0.5 truncate text-xs text-muted">Fraza sprzedaje dziś w: {zrodlo}</p>
          </div>
          <button onClick={onZamknij} className="text-muted hover:text-text" aria-label="Zamknij">
            <X className="size-4" />
          </button>
        </div>

        <div className="max-h-[65vh] overflow-y-auto p-2">
          <div className="px-3 pb-1 pt-2 text-[11px] font-semibold uppercase tracking-wide text-muted">
            Sugerowane — reklamują te same produkty
          </div>
          {sugerowane.map((g, i) => wiersz(g, i))}

          <div className="mt-3 flex items-center gap-2 px-3 pb-1 pt-2">
            <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">Inne kampanie</span>
            <div className="relative ml-auto w-64">
              <Search className="absolute left-2 top-1/2 size-3.5 -translate-y-1/2 text-muted" />
              <input
                value={szukaj}
                onChange={(e) => setSzukaj(e.target.value)}
                placeholder="Szukaj kampanii lub grupy"
                className="w-full rounded-lg border border-border bg-bg py-1 pl-7 pr-2 text-xs outline-none focus:border-accent"
              />
            </div>
          </div>
          {wszystkie.loading && !wszystkie.data ? (
            <p className="px-3 py-2 text-xs text-muted">Wczytuję…</p>
          ) : pozostale.length === 0 ? (
            <p className="px-3 py-2 text-xs text-muted">Brak innych grup pasujących do wyszukiwania.</p>
          ) : (
            <>
              <p className="px-3 pb-1 text-[11px] text-warn">
                Te grupy reklamują inne produkty — keyword poprowadzi klienta do innych ofert niż te, które dziś
                sprzedają na tę frazę.
              </p>
              {pozostale.slice(0, 200).map((g) => wiersz(g, null))}
              {pozostale.length > 200 && (
                <p className="px-3 py-2 text-xs text-muted">…i {pozostale.length - 200} więcej — zawęź wyszukiwanie.</p>
              )}
            </>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}
