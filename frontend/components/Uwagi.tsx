"use client";

import clsx from "clsx";
import { Crosshair, Loader2, MessageSquarePlus, X } from "lucide-react";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { useQueryClient } from "@tanstack/react-query";
import { api, type UwagaNowa, type UwagaPriorytet, type UwagaStatus, type UwagaTyp } from "@/lib/api";
import { Button } from "./ui";

/** Ekrany panelu, do ktorych mozna przypiac uwage. Kolejnosc jak w menu. */
export const EKRANY: { href: string; label: string }[] = [
  { href: "/", label: "Przegląd" },
  { href: "/portfolios", label: "Portfolia" },
  { href: "/campaigns", label: "Kampanie" },
  { href: "/campaigns/new", label: "Nowa kampania" },
  { href: "/targets", label: "Targetowanie" },
  { href: "/search-terms", label: "Frazy wyszukiwania" },
  { href: "/placements", label: "Placementy" },
  { href: "/negatives", label: "Wykluczenia" },
  { href: "/opportunities", label: "Analiza" },
  { href: "/rules", label: "Reguły" },
  { href: "/approvals", label: "Do zatwierdzenia" },
  { href: "/products", label: "Produkty" },
  { href: "/total-sales", label: "Sprzedaż całkowita" },
  { href: "/changes", label: "Historia zmian" },
  { href: "/suggestions", label: "Sugestie" },
  { href: "/ustawienia", label: "Ustawienia" },
  { href: "/uwagi", label: "Uwagi" },
];

export function nazwaEkranu(href: string | null): string {
  if (!href) return "Cały panel";
  const dokladny = EKRANY.find((e) => e.href === href);
  if (dokladny) return dokladny.label;
  // Podstrony, np. /campaigns/123 -> Kampanie
  const rodzic = [...EKRANY]
    .sort((a, b) => b.href.length - a.href.length)
    .find((e) => e.href !== "/" && href.startsWith(e.href + "/"));
  return rodzic ? `${rodzic.label} (${href})` : href;
}

export const TYPY: { key: UwagaTyp; label: string; tone: "accent" | "good" | "bad" | "neutral" }[] = [
  { key: "ZMIANA", label: "Zmiana", tone: "accent" },
  { key: "NOWA_FUNKCJA", label: "Nowa funkcja", tone: "good" },
  { key: "BLAD", label: "Błąd", tone: "bad" },
  { key: "INNE", label: "Inne", tone: "neutral" },
];

export const PRIORYTETY: { key: UwagaPriorytet; label: string; tone: "neutral" | "warn" | "bad" }[] = [
  { key: "NISKI", label: "Niski", tone: "neutral" },
  { key: "SREDNI", label: "Średni", tone: "warn" },
  { key: "WYSOKI", label: "Wysoki", tone: "bad" },
];

export const STATUSY: { key: UwagaStatus; label: string; tone: "accent" | "warn" | "good" | "neutral" }[] = [
  { key: "NOWA", label: "Nowa", tone: "accent" },
  { key: "W_TOKU", label: "W toku", tone: "warn" },
  { key: "ZROBIONE", label: "Zrobione", tone: "good" },
  { key: "ODRZUCONE", label: "Odrzucone", tone: "neutral" },
];

/**
 * Okno i tryb wskazywania renderujemy bezposrednio w <body>. Przycisk siedzi
 * w gornym pasku, ktory ma rozmycie tla (backdrop-filter) - a takie rodzic
 * zamyka elementy `position: fixed` w swoim prostokacie. Okno bylo przez to
 * uciete do wysokosci paska.
 */
function DoBody({ children }: { children: ReactNode }) {
  const [gotowe, setGotowe] = useState(false);
  useEffect(() => setGotowe(true), []);
  return gotowe ? createPortal(children, document.body) : null;
}

const AUTOR_KLUCZ = "adspanel.uwagi.autor";

function czytajAutora(): string {
  try {
    return localStorage.getItem(AUTOR_KLUCZ) ?? "";
  } catch {
    return "";
  }
}

function zapiszAutora(v: string) {
  try {
    localStorage.setItem(AUTOR_KLUCZ, v);
  } catch {
    /* prywatne okno - po prostu nie pamietamy */
  }
}

function czysc(t: string | null | undefined, max = 80): string {
  const s = (t ?? "").replace(/\s+/g, " ").trim();
  return s.length > max ? s.slice(0, max - 1) + "…" : s;
}

/**
 * Opis wskazanego miejsca w slowach, ktore zrozumie czlowiek: sekcja (tytul
 * karty), kolumna tabeli i tekst samego elementu. Bez selektorow CSS - to ma
 * przeczytac osoba, ktora bedzie poprawiac panel, a nie przegladarka.
 */
function opiszElement(el: HTMLElement): string {
  const czesci: string[] = [];

  // Najblizsza karta albo sekcja z naglowkiem
  let w: HTMLElement | null = el;
  while (w && w !== document.body) {
    const naglowek = w.matches("section, [role=dialog]")
      ? w.querySelector<HTMLElement>(":scope > header h2, :scope > header h3, h1, h2, h3")
      : null;
    if (naglowek && !naglowek.contains(el)) {
      czesci.push(czysc(naglowek.innerText, 60));
      break;
    }
    w = w.parentElement;
  }

  // Kolumna tabeli
  const komorka = el.closest("td, th");
  const tabela = komorka?.closest("table");
  if (komorka && tabela) {
    const idx = Array.from(komorka.parentElement?.children ?? []).indexOf(komorka);
    const th = tabela.querySelectorAll("thead tr:last-child th")[idx] as HTMLElement | undefined;
    const kol = czysc(th?.innerText, 40);
    if (kol) czesci.push(`kolumna „${kol}”`);
  }

  const tekst = czysc(
    el.getAttribute("aria-label") || el.getAttribute("title") || el.innerText || el.getAttribute("placeholder"),
  );
  if (tekst) czesci.push(`„${tekst}”`);
  else czesci.push(`element <${el.tagName.toLowerCase()}>`);

  return czesci.join(" › ");
}

/** Tryb wskazywania: podswietla element pod kursorem, klik go wybiera. */
function Wskazywanie({ onWybor, onAnuluj }: { onWybor: (opis: string) => void; onAnuluj: () => void }) {
  const [ramka, setRamka] = useState<DOMRect | null>(null);
  const wybor = useRef(onWybor);
  const anuluj = useRef(onAnuluj);
  wybor.current = onWybor;
  anuluj.current = onAnuluj;

  useEffect(() => {
    const nasz = (t: EventTarget | null) =>
      t instanceof HTMLElement && !!t.closest("[data-uwagi-ui]");

    function ruch(e: MouseEvent) {
      if (nasz(e.target) || !(e.target instanceof HTMLElement)) {
        setRamka(null);
        return;
      }
      setRamka(e.target.getBoundingClientRect());
    }
    function klik(e: MouseEvent) {
      if (nasz(e.target)) return;
      e.preventDefault();
      e.stopPropagation();
      if (e.target instanceof HTMLElement) wybor.current(opiszElement(e.target));
    }
    // Klik ma nie uruchomic przycisku ani linku pod spodem - przechwytujemy
    // tez mousedown/mouseup, bo czesc kontrolek reaguje juz na nie.
    function blokuj(e: MouseEvent) {
      if (!nasz(e.target)) {
        e.preventDefault();
        e.stopPropagation();
      }
    }
    function klawisz(e: KeyboardEvent) {
      if (e.key === "Escape") anuluj.current();
    }
    document.addEventListener("mousemove", ruch, true);
    document.addEventListener("click", klik, true);
    document.addEventListener("mousedown", blokuj, true);
    document.addEventListener("mouseup", blokuj, true);
    document.addEventListener("keydown", klawisz, true);
    document.body.style.cursor = "crosshair";
    return () => {
      document.removeEventListener("mousemove", ruch, true);
      document.removeEventListener("click", klik, true);
      document.removeEventListener("mousedown", blokuj, true);
      document.removeEventListener("mouseup", blokuj, true);
      document.removeEventListener("keydown", klawisz, true);
      document.body.style.cursor = "";
    };
  }, []);

  return (
    <DoBody>
      {ramka && (
        <div
          className="pointer-events-none fixed z-[60] rounded border-2 border-accent bg-accent/10"
          style={{ left: ramka.left - 2, top: ramka.top - 2, width: ramka.width + 4, height: ramka.height + 4 }}
        />
      )}
      <div
        data-uwagi-ui
        className="fixed bottom-4 left-1/2 z-[61] flex -translate-x-1/2 items-center gap-3 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm shadow-lg"
      >
        <Crosshair className="size-4 text-accent" />
        <span>Kliknij miejsce na ekranie, którego dotyczy uwaga</span>
        <Button size="sm" variant="ghost" onClick={onAnuluj}>
          Anuluj (Esc)
        </Button>
      </div>
    </DoBody>
  );
}

function pusta(ekran: string | null): UwagaNowa {
  return {
    typ: "ZMIANA",
    ekran,
    element: null,
    tytul: "",
    opis: null,
    priorytet: "SREDNI",
    autor: czytajAutora() || null,
  };
}

const pole =
  "w-full rounded-lg border border-border bg-bg px-2.5 py-1.5 text-sm outline-none focus:border-accent";

function Segmenty<K extends string>({
  opcje,
  wartosc,
  onZmiana,
}: {
  opcje: { key: K; label: string }[];
  wartosc: K;
  onZmiana: (k: K) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-border bg-bg p-0.5">
      {opcje.map((o) => (
        <button
          key={o.key}
          type="button"
          onClick={() => onZmiana(o.key)}
          className={clsx(
            "rounded-md px-2.5 py-1 text-xs font-medium transition-colors",
            wartosc === o.key ? "bg-accent text-white" : "text-muted hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Formularz nowej uwagi z trybem "Wskaz na ekranie". Formularz chowa sie na
 * czas wskazywania, a stan zostaje - po kliknieciu wraca z opisanym miejscem.
 */
export function UwagaFormularz({
  ekranStartowy,
  onZamknij,
  onZapisano,
}: {
  ekranStartowy: string | null;
  onZamknij: () => void;
  onZapisano?: () => void;
}) {
  const [u, setU] = useState<UwagaNowa>(() => pusta(ekranStartowy));
  const [wskazuje, setWskazuje] = useState(false);
  const [busy, setBusy] = useState(false);
  const [blad, setBlad] = useState<string | null>(null);
  const queryClient = useQueryClient();

  function ustaw<K extends keyof UwagaNowa>(k: K, v: UwagaNowa[K]) {
    setU((s) => ({ ...s, [k]: v }));
  }

  async function zapisz() {
    if (!u.tytul.trim()) {
      setBlad("Wpisz krótko, czego dotyczy uwaga.");
      return;
    }
    setBusy(true);
    setBlad(null);
    try {
      if (u.autor) zapiszAutora(u.autor);
      await api.dodajUwage(u);
      await queryClient.invalidateQueries({ queryKey: ["adspanel", "uwagi"] });
      onZapisano?.();
      onZamknij();
    } catch (err) {
      setBlad((err as Error).message.slice(0, 200));
    } finally {
      setBusy(false);
    }
  }

  if (wskazuje) {
    return (
      <Wskazywanie
        onWybor={(opis) => {
          ustaw("element", opis);
          setWskazuje(false);
        }}
        onAnuluj={() => setWskazuje(false)}
      />
    );
  }

  return (
    <DoBody>
    <div data-uwagi-ui className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-16">
      <div className="w-full max-w-xl rounded-xl border border-border bg-surface shadow-xl" role="dialog" aria-label="Nowa uwaga">
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <h2 className="text-sm font-semibold">Nowa uwaga do panelu</h2>
          <button onClick={onZamknij} className="text-muted hover:text-text" aria-label="Zamknij">
            <X className="size-4" />
          </button>
        </div>

        <div className="space-y-3 p-4">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Rodzaj</span>
            <Segmenty opcje={TYPY} wartosc={u.typ} onZmiana={(k) => ustaw("typ", k)} />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Tytuł</span>
            <input
              autoFocus
              value={u.tytul}
              maxLength={200}
              onChange={(e) => ustaw("tytul", e.target.value)}
              placeholder="np. Eksport listy sugestii do Excela"
              className={pole}
            />
          </label>

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Ekran</span>
              <select
                value={u.ekran ?? ""}
                onChange={(e) => ustaw("ekran", e.target.value || null)}
                className={pole}
              >
                <option value="">Cały panel</option>
                {EKRANY.map((e) => (
                  <option key={e.href} value={e.href}>
                    {e.label}
                  </option>
                ))}
                {u.ekran && !EKRANY.some((e) => e.href === u.ekran) && (
                  <option value={u.ekran}>{nazwaEkranu(u.ekran)}</option>
                )}
              </select>
            </label>
            <label className="block">
              <span className="mb-1 block text-xs font-medium text-muted">Priorytet</span>
              <Segmenty opcje={PRIORYTETY} wartosc={u.priorytet} onZmiana={(k) => ustaw("priorytet", k)} />
            </label>
          </div>

          <div>
            <span className="mb-1 block text-xs font-medium text-muted">Miejsce na ekranie</span>
            <div className="flex gap-2">
              <input
                value={u.element ?? ""}
                onChange={(e) => ustaw("element", e.target.value || null)}
                placeholder="np. tabela, przycisk, kafelek — albo wskaż myszką"
                className={pole}
              />
              <Button
                onClick={() => setWskazuje(true)}
                title="Formularz schowa się, a Ty klikniesz miejsce na ekranie"
              >
                <Crosshair className="size-3.5" />
                Wskaż
              </Button>
            </div>
          </div>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Opis</span>
            <textarea
              value={u.opis ?? ""}
              onChange={(e) => ustaw("opis", e.target.value || null)}
              rows={5}
              placeholder="Co chcesz zmienić albo dodać i dlaczego? Jak to ma działać?"
              className={clsx(pole, "resize-y")}
            />
          </label>

          <label className="block">
            <span className="mb-1 block text-xs font-medium text-muted">Twoje imię</span>
            <input
              value={u.autor ?? ""}
              maxLength={80}
              onChange={(e) => ustaw("autor", e.target.value || null)}
              placeholder="żeby było wiadomo, kogo dopytać"
              className={pole}
            />
          </label>

          {blad && <p className="text-xs text-bad">{blad}</p>}
        </div>

        <div className="flex justify-end gap-2 border-t border-border px-4 py-3">
          <Button variant="ghost" onClick={onZamknij}>
            Anuluj
          </Button>
          <Button variant="primary" onClick={zapisz} disabled={busy}>
            {busy && <Loader2 className="size-3.5 animate-spin" />}
            Dodaj uwagę
          </Button>
        </div>
      </div>
    </div>
    </DoBody>
  );
}

/** Przycisk w gornym pasku: uwaga do ekranu, na ktorym akurat jestes. */
export function ZglosUwage() {
  const pathname = usePathname();
  const [otwarty, setOtwarty] = useState(false);
  const [info, setInfo] = useState<string | null>(null);

  return (
    <>
      {info && <span className="text-xs text-good">{info}</span>}
      <Button size="sm" onClick={() => setOtwarty(true)} title="Zgłoś uwagę do tego ekranu: co zmienić, co dodać, co nie działa">
        <MessageSquarePlus className="size-3.5" />
        Zgłoś uwagę
      </Button>
      {otwarty && (
        <UwagaFormularz
          ekranStartowy={pathname}
          onZamknij={() => setOtwarty(false)}
          onZapisano={() => {
            setInfo("Dziękujemy, uwaga zapisana");
            setTimeout(() => setInfo(null), 4000);
          }}
        />
      )}
    </>
  );
}
