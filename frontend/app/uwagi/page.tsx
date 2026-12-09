"use client";

import clsx from "clsx";
import { MapPin, MessageSquarePlus, ThumbsUp, Trash2 } from "lucide-react";
import { useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Badge, Button, Card, EmptyState, ErrorState, Skeleton } from "@/components/ui";
import { PRIORYTETY, STATUSY, TYPY, UwagaFormularz, nazwaEkranu } from "@/components/Uwagi";
import { api, type Uwaga, type UwagaStatus, type UwagaTyp } from "@/lib/api";
import { count, dateTime } from "@/lib/format";
import { useData } from "@/lib/useData";

const WAGA_PRIORYTETU = { WYSOKI: 0, SREDNI: 1, NISKI: 2 } as const;

function UwagaKarta({ u, onZmiana }: { u: Uwaga; onZmiana: () => void }) {
  const typ = TYPY.find((t) => t.key === u.typ);
  const prio = PRIORYTETY.find((p) => p.key === u.priorytet);
  const [odpowiedz, setOdpowiedz] = useState(u.odpowiedz ?? "");
  const [edycja, setEdycja] = useState(false);
  const [busy, setBusy] = useState(false);

  async function wykonaj(fn: () => Promise<unknown>) {
    setBusy(true);
    try {
      await fn();
      onZmiana();
    } finally {
      setBusy(false);
    }
  }

  const zamknieta = u.status === "ZROBIONE" || u.status === "ODRZUCONE";

  return (
    <div className={clsx("rounded-xl border border-border bg-surface p-4", zamknieta && "opacity-70")}>
      <div className="flex flex-wrap items-start gap-3">
        {/* Glosy: co jest wazne dla wielu osob, widac od razu */}
        <button
          onClick={() => wykonaj(() => api.glosujUwage(u.id))}
          disabled={busy}
          title="Też tego chcę"
          className="flex w-14 shrink-0 flex-col items-center rounded-lg border border-border py-1.5 text-muted transition-colors hover:border-accent hover:text-accent disabled:opacity-50"
        >
          <ThumbsUp className="size-4" />
          <span className="tnum text-sm font-semibold text-text">{u.glosy}</span>
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            {typ && <Badge tone={typ.tone}>{typ.label}</Badge>}
            {prio && <Badge tone={prio.tone}>Priorytet: {prio.label.toLowerCase()}</Badge>}
            <h3 className="ml-1 text-sm font-semibold">{u.tytul}</h3>
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-muted">
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {nazwaEkranu(u.ekran)}
            </span>
            {u.element && <span className="truncate">· {u.element}</span>}
          </div>

          {u.opis && <p className="mt-2 whitespace-pre-wrap text-sm text-text">{u.opis}</p>}

          {(u.odpowiedz || edycja) && (
            <div className="mt-3 rounded-lg bg-surface-2 p-2.5">
              <div className="mb-1 text-[11px] font-semibold text-muted">Odpowiedź</div>
              {edycja ? (
                <div className="space-y-2">
                  <textarea
                    value={odpowiedz}
                    onChange={(e) => setOdpowiedz(e.target.value)}
                    rows={3}
                    className="w-full resize-y rounded-lg border border-border bg-bg px-2.5 py-1.5 text-sm outline-none focus:border-accent"
                    placeholder="np. zrobione w wersji 1.7.4 / zaplanowane / dlaczego nie"
                  />
                  <div className="flex justify-end gap-2">
                    <Button size="sm" variant="ghost" onClick={() => setEdycja(false)}>
                      Anuluj
                    </Button>
                    <Button
                      size="sm"
                      variant="primary"
                      disabled={busy}
                      onClick={() =>
                        wykonaj(async () => {
                          await api.zmienUwage(u.id, { odpowiedz: odpowiedz || null });
                          setEdycja(false);
                        })
                      }
                    >
                      Zapisz
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="whitespace-pre-wrap text-sm">{u.odpowiedz}</p>
              )}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-muted">
            <span>
              {u.autor ? `${u.autor} · ` : ""}
              {dateTime(u.created_at)}
            </span>
            <span className="ml-auto" />
            {!edycja && (
              <Button size="sm" variant="ghost" onClick={() => setEdycja(true)}>
                {u.odpowiedz ? "Zmień odpowiedź" : "Odpowiedz"}
              </Button>
            )}
            <select
              value={u.status}
              disabled={busy}
              onChange={(e) =>
                wykonaj(() => api.zmienUwage(u.id, { status: e.target.value as UwagaStatus }))
              }
              className="rounded-lg border border-border bg-bg px-2 py-1 text-xs outline-none focus:border-accent"
              title="Status uwagi"
            >
              {STATUSY.map((s) => (
                <option key={s.key} value={s.key}>
                  {s.label}
                </option>
              ))}
            </select>
            <Button
              size="sm"
              variant="ghost"
              disabled={busy}
              title="Usuń uwagę"
              onClick={() => {
                if (window.confirm(`Usunąć uwagę „${u.tytul}”? Tego nie da się cofnąć.`))
                  wykonaj(() => api.usunUwage(u.id));
              }}
            >
              <Trash2 className="size-3.5" />
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function UwagiPage() {
  const queryClient = useQueryClient();
  const { data, loading, error } = useData(["uwagi"], () => api.uwagi());
  const [status, setStatus] = useState<UwagaStatus | "OTWARTE" | "">("OTWARTE");
  const [typ, setTyp] = useState<UwagaTyp | "">("");
  const [sort, setSort] = useState<"glosy" | "nowe" | "priorytet">("glosy");
  const [nowa, setNowa] = useState(false);

  const odswiez = () => queryClient.invalidateQueries({ queryKey: ["adspanel", "uwagi"] });

  const wszystkie = useMemo(() => data ?? [], [data]);
  const pasujeStatus = (u: Uwaga, s: typeof status) =>
    !s || (s === "OTWARTE" ? u.status === "NOWA" || u.status === "W_TOKU" : u.status === s);

  const lista = useMemo(() => {
    const l = wszystkie.filter((u) => pasujeStatus(u, status) && (!typ || u.typ === typ));
    return [...l].sort((a, b) => {
      if (sort === "glosy") return b.glosy - a.glosy || b.created_at.localeCompare(a.created_at);
      if (sort === "priorytet")
        return WAGA_PRIORYTETU[a.priorytet] - WAGA_PRIORYTETU[b.priorytet] || b.glosy - a.glosy;
      return b.created_at.localeCompare(a.created_at);
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [wszystkie, status, typ, sort]);

  if (error) return <ErrorState message={error} />;

  const zakladki: { key: typeof status; label: string }[] = [
    { key: "OTWARTE", label: "Otwarte" },
    ...STATUSY.map((s) => ({ key: s.key as typeof status, label: s.label })),
    { key: "", label: "Wszystkie" },
  ];

  return (
    <div className="space-y-4">
      <Card
        title="Uwagi do panelu"
        subtitle="Co zmienić, jaką funkcję dodać, co nie działa. Uwagę do konkretnego ekranu najłatwiej zgłosić przyciskiem „Zgłoś uwagę” u góry — można w nim wskazać miejsce myszką."
        action={
          <Button variant="primary" onClick={() => setNowa(true)}>
            <MessageSquarePlus className="size-3.5" />
            Dodaj uwagę
          </Button>
        }
      >
        <div className="flex flex-wrap items-center gap-3 px-4 py-3">
          <div className="flex flex-wrap gap-1">
            {zakladki.map((z) => (
              <button
                key={z.key || "all"}
                onClick={() => setStatus(z.key)}
                className={clsx(
                  "rounded-lg px-2.5 py-1 text-sm font-medium transition-colors",
                  status === z.key ? "bg-accent-soft text-accent" : "text-muted hover:bg-surface-2 hover:text-text",
                )}
              >
                {z.label} ({wszystkie.filter((u) => pasujeStatus(u, z.key)).length})
              </button>
            ))}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <select
              value={typ}
              onChange={(e) => setTyp(e.target.value as UwagaTyp | "")}
              className="rounded-lg border border-border bg-bg px-2 py-1 text-sm outline-none focus:border-accent"
            >
              <option value="">Każdy rodzaj</option>
              {TYPY.map((t) => (
                <option key={t.key} value={t.key}>
                  {t.label}
                </option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as typeof sort)}
              className="rounded-lg border border-border bg-bg px-2 py-1 text-sm outline-none focus:border-accent"
            >
              <option value="glosy">Najwięcej głosów</option>
              <option value="priorytet">Najwyższy priorytet</option>
              <option value="nowe">Najnowsze</option>
            </select>
          </div>
        </div>
      </Card>

      {loading && !data ? (
        <Skeleton rows={6} />
      ) : lista.length === 0 ? (
        <EmptyState
          title={wszystkie.length ? "Brak uwag w tym widoku" : "Nie ma jeszcze żadnych uwag"}
          hint={wszystkie.length ? "Zmień filtr powyżej." : "Dodaj pierwszą — co warto zmienić albo dodać w panelu?"}
        />
      ) : (
        <div className="space-y-3">
          <p className="text-xs text-muted">{count(lista.length, "uwaga", "uwagi", "uwag")}</p>
          {lista.map((u) => (
            <UwagaKarta key={`${u.id}-${u.updated_at}`} u={u} onZmiana={odswiez} />
          ))}
        </div>
      )}

      {nowa && <UwagaFormularz ekranStartowy={null} onZamknij={() => setNowa(false)} />}
    </div>
  );
}
