"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Header } from "@/components/header";
import { Footer } from "@/components/footer";
import { PageShell } from "@/components/page-shell";
import { FieldError } from "@/components/primitives/field";
import { Button } from "@/components/primitives/button";
import { DecimalInput } from "@/components/primitives/decimal-input";
import { Input } from "@/components/primitives/input";
import { TableCellInput, TableEmpty } from "@/components/primitives/table";
import type { getDictionary } from "@/lib/i18n";
import type { Locale } from "@/lib/locales";
import {
  calculatePortfolio,
  calculateTransfers,
  SAMPLE_FUNDS,
  formatCentsForInput,
  loadPortfolioState,
  parseMoneyToCents,
  parseTargetToBps,
  PORTFOLIO_STORAGE_KEY,
  LEGACY_PORTFOLIO_STORAGE_KEY,
  type PortfolioFund,
  type PortfolioMode,
  type PortfolioRow,
} from "../lib/portfolio";
import { createPortfolioFormat } from "./portfolio-format";
import { CapasPanel } from "./capas-panel";
import { DeleteFundDialog } from "./delete-fund-dialog";
import { FundDeck } from "./fund-deck";
import { FundsTable, type EditableField, type EditableLayout } from "./funds-table";
import { RebalancePlan } from "./rebalance-plan";
import { ValueSheet } from "./value-sheet";
import { WealthHeader } from "./wealth-header";

type Copy = ReturnType<typeof getDictionary>["portfolio"];

type Draft = { value: string; error?: string };
type AddDraft = { code: string; name: string; invested: string; current: string; target: string };
const emptyAdd: AddDraft = { code: "", name: "", invested: "", current: "", target: "" };

function newId() {
  return globalThis.crypto?.randomUUID?.() ?? `fund-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

export function PortfolioTracker({ locale, copy, languageLabel, themeLabel, footerLabel }: { locale: Locale; copy: Copy; languageLabel: string; themeLabel: string; footerLabel: string }) {
  const [funds, setFunds] = useState<PortfolioFund[]>(SAMPLE_FUNDS);
  const [mode, setMode] = useState<PortfolioMode>("sample");
  const [loaded, setLoaded] = useState(false);
  const [storageUnavailable, setStorageUnavailable] = useState(false);
  const [invalidStorage, setInvalidStorage] = useState(false);
  const storageBlocked = useRef(false);
  const unreadableStorage = useRef<string | null>(null);
  const [drafts, setDrafts] = useState<Record<string, Draft>>({});
  const [addDraft, setAddDraft] = useState<AddDraft>(emptyAdd);
  const [addErrors, setAddErrors] = useState<Partial<Record<keyof AddDraft, string>>>({});
  const [addErrorAnnouncement, setAddErrorAnnouncement] = useState("");
  const addTriggerRef = useRef<HTMLButtonElement>(null);
  const addInputRefs = useRef<Partial<Record<keyof AddDraft, HTMLInputElement | null>>>({});
  const [showAdd, setShowAdd] = useState(false);
  const undoDeleteRef = useRef<HTMLButtonElement>(null);
  const [deleted, setDeleted] = useState<PortfolioFund | null>(null);
  const fmt = useMemo(() => createPortfolioFormat(locale, copy), [locale, copy]);
  const computed = useMemo(() => calculatePortfolio(funds), [funds]);
  const transfers = useMemo(() => calculateTransfers(computed.rows), [computed.rows]);
  const editing = mode === "custom";
  // Codes are optional; the code input only appears once at least one fund has one.
  const hasCodes = funds.some((fund) => fund.code.trim() !== "");
  const allocationComplete = computed.totals.targetBps === 10_000;
  const remainder = Math.abs(computed.targetDifferenceBps / 100);
  const differenceDirection = computed.targetDifferenceBps > 0 ? copy.below : copy.above;

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      try {
        const raw = window.localStorage.getItem(PORTFOLIO_STORAGE_KEY);
        const current = loadPortfolioState(raw);
        const legacyRaw = raw === null ? window.localStorage.getItem(LEGACY_PORTFOLIO_STORAGE_KEY) : null;
        const legacy = loadPortfolioState(legacyRaw);
        if ((raw !== null && current === null) || (legacyRaw !== null && legacy === null)) {
          storageBlocked.current = true;
          unreadableStorage.current = raw ?? legacyRaw;
          setInvalidStorage(true);
          setStorageUnavailable(true);
        }
        const stored = current ?? legacy;
        if (stored !== null) {
          setMode(stored.mode);
          setFunds(stored.mode === "sample" && stored.funds.length === 0 ? SAMPLE_FUNDS : stored.funds);
        }
      } catch {
        setStorageUnavailable(true);
      }
      setLoaded(true);
    });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!loaded || storageBlocked.current) return;
    try {
      window.localStorage.setItem(PORTFOLIO_STORAGE_KEY, JSON.stringify({ version: 2, mode, funds }));
    } catch {
      queueMicrotask(() => setStorageUnavailable(true));
    }
  }, [funds, loaded, mode]);

  useEffect(() => {
    if (deleted) undoDeleteRef.current?.focus({ preventScroll: true });
  }, [deleted]);

  function fundLabel(fund: PortfolioFund) {
    return fund.code || fund.name;
  }

  function editValue(fund: PortfolioFund, field: EditableField) {
    const key = `${fund.id}:${field}`;
    const draft = drafts[key];
    if (draft) return draft.value;
    if (field === "investedCents" || field === "currentCents") return formatCentsForInput(fund[field], locale);
    if (field === "targetBps") return (fund.targetBps / 100).toFixed(2).replace(".", locale === "es" ? "," : ".");
    return fund[field];
  }

  function startDraft(fund: PortfolioFund, field: EditableField) {
    const key = `${fund.id}:${field}`;
    setDrafts((current) => current[key] ? current : { ...current, [key]: { value: editValue(fund, field) } });
  }

  function commitDraft(fund: PortfolioFund, field: EditableField) {
    const key = `${fund.id}:${field}`;
    const draft = drafts[key];
    if (!draft) return;
    let value: string | number = draft.value.trim();
    let error = "";
    if (field === "code") {
      if (value && funds.some((other) => other.id !== fund.id && other.code.trim().toUpperCase() === String(value).toUpperCase())) error = copy.duplicate;
    } else if (field === "name") {
      if (!value) error = copy.nameRequired;
    } else if (field === "investedCents" || field === "currentCents") {
      const cents = parseMoneyToCents(value);
      if (cents === null) error = copy.moneyRequired;
      else value = cents;
    } else {
      const bps = parseTargetToBps(value);
      if (bps === null) error = copy.targetRequired;
      else value = bps;
    }
    if (error) {
      setDrafts((current) => ({ ...current, [key]: { ...draft, error } }));
      return;
    }
    const committedValue = field === "code" ? String(value).toUpperCase() : value;
    if (field === "code" && committedValue && deleted?.code.trim().toUpperCase() === committedValue) setDeleted(null);
    setFunds((current) => current.map((item) => item.id === fund.id ? { ...item, [field]: committedValue } : item));
    setDrafts((current) => { const next = { ...current }; delete next[key]; return next; });
  }

  function cancelDraft(fund: PortfolioFund, field: string) {
    const key = `${fund.id}:${field}`;
    setDrafts((current) => { const next = { ...current }; delete next[key]; return next; });
  }

  /** Inline edit for one field of a row. Only custom portfolios are editable; the code field appears once any fund has a code. */
  function renderInput(row: PortfolioRow, field: EditableField, layout: EditableLayout) {
    if (field === "code" && !hasCodes) return null;
    const key = `${row.id}:${field}`;
    // The table and the deck both render editors, so each error id carries its layout to stay unique in the DOM.
    const errorId = `${key}-${layout}-error`;
    const draft = drafts[key];
    const textField = field === "code" || field === "name";
    const labels: Record<EditableField, string> = { code: copy.code, name: copy.fund, investedCents: copy.invested, currentCents: copy.current, targetBps: copy.targetWeight };
    return <>
      <TableCellInput
        aria-label={`${labels[field]}, ${fundLabel(row)}`}
        aria-invalid={draft?.error ? true : undefined}
        aria-describedby={draft?.error ? errorId : undefined}
        // Long fund names scroll inside the narrow column; the title shows the whole name on hover.
        title={field === "name" ? editValue(row, field) : undefined}
        align={textField ? "start" : "end"}
        numeric={!textField}
        typeface={field === "name" ? "strong" : field === "code" ? "code" : "default"}
        value={editValue(row, field)}
        onFocus={() => startDraft(row, field)}
        onChange={(event) => { const value = event.currentTarget.value; setDrafts((current) => ({ ...current, [key]: { value } })); }}
        onBlur={(event) => { if (event.currentTarget.dataset.skipCommit) { delete event.currentTarget.dataset.skipCommit; return; } commitDraft(row, field); }}
        onKeyDown={(event) => { if (event.key === "Enter") { event.preventDefault(); commitDraft(row, field); event.currentTarget.dataset.skipCommit = "true"; event.currentTarget.blur(); } if (event.key === "Escape") { event.preventDefault(); cancelDraft(row, field); event.currentTarget.dataset.skipCommit = "true"; event.currentTarget.blur(); } }}
      />
      {draft?.error ? <FieldError id={errorId} variant="compact" className="mt-1 max-w-48 text-start whitespace-normal">{draft.error}</FieldError> : null}
    </>;
  }

  function renderDelete(row: PortfolioRow) {
    return (
      <DeleteFundDialog
        fundLabel={fundLabel(row)}
        copy={copy}
        onConfirm={() => {
          setDeleted(row);
          setFunds((current) => current.filter((fund) => fund.id !== row.id));
        }}
        trigger={
          <Button aria-label={`${copy.delete} ${fundLabel(row)}`} size="icon-sm" variant="ghost-danger" className="relative before:absolute before:-inset-1.75 before:content-[''] lg:before:-inset-1.25">
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="size-4"><path d="M2.5 4.5h11M6.5 4.5V3a1 1 0 0 1 1-1h1a1 1 0 0 1 1 1v1.5m-6 0 .6 8.6a1 1 0 0 0 1 .9h4.8a1 1 0 0 0 1-.9l.6-8.6" /></svg>
          </Button>
        }
      />
    );
  }

  // Editing the sample turns it into your own portfolio, so the sample notice goes away.
  function commitCurrent(id: string, currentCents: number) {
    setMode("custom");
    setFunds((current) => current.map((item) => item.id === id ? { ...item, currentCents } : item));
  }

  function commitTarget(row: PortfolioRow, targetBps: number) {
    setMode("custom");
    setFunds((current) => current.map((item) => item.id === row.id ? { ...item, targetBps } : item));
  }

  function updateAddField(field: keyof AddDraft, value: string) {
    setAddErrorAnnouncement("");
    setAddDraft((current) => ({ ...current, [field]: value }));
    setAddErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function closeAddForm() {
    setShowAdd(false);
    setAddErrorAnnouncement("");
    addTriggerRef.current?.focus();
  }

  function addFund(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const code = addDraft.code.trim().toUpperCase();
    const name = addDraft.name.trim();
    const investedCents = parseMoneyToCents(addDraft.invested);
    const currentCents = parseMoneyToCents(addDraft.current);
    const targetBps = parseTargetToBps(addDraft.target);
    const errors: Partial<Record<keyof AddDraft, string>> = {};
    if (!name) errors.name = copy.nameRequired;
    if (investedCents === null) errors.invested = copy.moneyRequired;
    if (currentCents === null) errors.current = copy.moneyRequired;
    if (targetBps === null) errors.target = copy.targetRequired;
    if (code && mode !== "sample" && funds.some((fund) => fund.code.trim().toUpperCase() === code)) errors.code = copy.duplicate;
    if (!name || investedCents === null || currentCents === null || targetBps === null || errors.code) {
      setAddErrors(errors);
      const firstInvalid = (["code", "name", "invested", "current", "target"] as const).find((field) => errors[field]);
      if (firstInvalid) {
        const input = addInputRefs.current[firstInvalid];
        if (input === document.activeElement) {
          const label = { code: copy.addCode, name: copy.addName, invested: copy.addInvested, current: copy.addCurrent, target: copy.addTarget }[firstInvalid];
          setAddErrorAnnouncement(`${label}: ${errors[firstInvalid]}`);
        } else {
          setAddErrorAnnouncement("");
          input?.focus();
        }
      }
      return;
    }
    const newFund = { id: newId(), code, name, investedCents, currentCents, targetBps };
    if (code && deleted?.code.trim().toUpperCase() === code) setDeleted(null);
    if (mode === "sample") setFunds([newFund]);
    else setFunds((current) => [...current, newFund]);
    setMode("custom");
    setAddDraft(emptyAdd);
    setAddErrors({});
    closeAddForm();
  }

  function downloadPortfolioBackup() {
    const blob = new Blob([unreadableStorage.current ?? JSON.stringify({ version: 2, mode, funds }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = unreadableStorage.current !== null ? "portfolio-original-backup.json" : "portfolio-backup.json";
    document.body.append(anchor);
    anchor.click();
    anchor.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
  }

  const { totals } = computed;

  return <PageShell>
    <Header locale={locale} languageLabel={languageLabel} themeLabel={themeLabel} />
    <main id="main-content" tabIndex={-1} className="@container/portfolio flex w-full min-w-0 page-frame flex-1 flex-col gap-6 py-8 focus-visible:outline-none md:gap-12 md:py-12">
      <h1 className="sr-only">{copy.title}</h1>

      <div className="flex flex-wrap items-center gap-2">
        <Button ref={addTriggerRef} aria-expanded={showAdd} aria-controls={showAdd ? "portfolio-add-form" : undefined} onClick={() => { setShowAdd((value) => !value); setAddErrors({}); setAddErrorAnnouncement(""); }} variant="outline">{copy.addFund}</Button>
        {mode === "custom" && funds.length === 0 ? <Button onClick={() => { setFunds(SAMPLE_FUNDS); setMode("sample"); setDeleted(null); }} variant="secondary">{copy.loadDemo}</Button> : null}
        <span role="status" aria-live="polite" className="text-sm text-danger-foreground empty:hidden">{storageUnavailable ? invalidStorage ? (locale === "es" ? "No se pudo leer la cartera guardada; los cambios no se guardarán. Descarga el archivo original antes de salir." : "The saved portfolio could not be read; changes will not be saved. Download the original file before leaving.") : copy.storageUnavailable : ""}</span>
        {storageUnavailable ? <Button onClick={downloadPortfolioBackup} size="xs" variant="outline" className="relative before:absolute before:-inset-2.25 before:content-[''] lg:before:-inset-1.75">{copy.downloadBackup}</Button> : null}
      </div>

      {loaded && mode === "sample" ? <p className="text-sm text-secondary-foreground" role="note">{copy.sampleNotice}</p> : null}

      {showAdd ? <form id="portfolio-add-form" onSubmit={addFund} className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,14rem),1fr))] gap-x-4 gap-y-1 rounded-lg bg-sunken p-4" noValidate>
        {([ ["code", copy.addCode], ["name", copy.addName], ["invested", copy.addInvested], ["current", copy.addCurrent], ["target", copy.addTarget] ] as const).map(([key, label]) => <label key={key} className="row-span-3 mb-3 grid min-w-0 grid-rows-subgrid text-sm font-medium">
          <span>{label}</span>{key === "code" || key === "name" ? <Input ref={(node) => { addInputRefs.current[key] = node; }} aria-label={label} aria-invalid={addErrors[key] ? true : undefined} aria-describedby={addErrors[key] ? `add-${key}-error` : undefined} className="min-h-10" value={addDraft[key]} onChange={(event) => updateAddField(key, event.currentTarget.value)} /> : <DecimalInput ref={(node) => { addInputRefs.current[key] = node; }} aria-label={label} aria-invalid={addErrors[key] ? true : undefined} aria-describedby={addErrors[key] ? `add-${key}-error` : undefined} className="min-h-10" value={addDraft[key]} onChange={(event) => updateAddField(key, event.currentTarget.value)} />}{addErrors[key] ? <span id={`add-${key}-error`} className="text-xs text-danger-foreground">{addErrors[key]}</span> : null}
        </label>)}
        <span role="status" aria-live="polite" className="sr-only">{addErrorAnnouncement}</span>
        <div className="col-span-full flex flex-wrap items-end gap-3"><Button type="submit">{copy.addFund}</Button><Button onClick={() => { setAddErrors({}); closeAddForm(); }} variant="ghost">{copy.cancel}</Button></div>
      </form> : null}

      {/* Until storage is read, show a neutral block of the same height instead of the sample figures, so a saved portfolio never flashes over them. */}
      {!loaded ? <div aria-hidden="true" className="flex flex-col gap-6 md:gap-12">
        <div className="h-84 rounded-card bg-sunken" />
        <div className="hidden h-140 rounded-card bg-sunken lg:block" />
      </div> : funds.length === 0 ? <TableEmpty>{copy.empty}</TableEmpty> : <>
        <div className="order-1">
          <WealthHeader copy={copy} fmt={fmt} currentCents={totals.currentCents} investedCents={totals.investedCents} growthCents={totals.growthCents} fundCount={funds.length} />
        </div>

        <ValueSheet
          className="order-2"
          funds={funds}
          copy={copy}
          fmt={fmt}
          onCommit={commitCurrent}
        />

        <div className="order-2 hidden lg:block">
          <FundsTable
            rows={computed.rows}
            totals={totals}
            transferCount={transfers.length}
            copy={copy}
            fmt={fmt}
            label={copy.tableLabel}
            caption={copy.tableCaption}
            editing={editing}
            renderInput={renderInput}
            renderDelete={renderDelete}
            deviationHelp={copy.ppHelp}
          />
        </div>

        <div className="order-3">
          <CapasPanel rows={computed.rows} currentCents={totals.currentCents} transferCount={transfers.length} copy={copy} fmt={fmt} />
        </div>

        <div className="order-4 lg:hidden">
          <FundDeck
            rows={computed.rows}
            copy={copy}
            fmt={fmt}
            editing={editing}
            renderDelete={renderDelete}
            renderInput={renderInput}
            onTargetChange={(row, bps) => commitTarget(row, bps)}
          />
        </div>

        <section aria-label={copy.totals} className="order-5 grid grid-cols-3 gap-3 rounded-card bg-sunken p-4 lg:hidden">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs text-secondary-foreground">{copy.investedShort}</span>
            <span className="text-sm font-semibold tabular-nums">{fmt.money(totals.investedCents)}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs text-secondary-foreground">{copy.valueNow}</span>
            <span className="text-sm font-semibold tabular-nums">{fmt.money(totals.currentCents)}</span>
          </div>
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="text-xs text-secondary-foreground">{copy.returnLabel}</span>
            <span className="text-sm font-semibold tabular-nums">{fmt.signedMoney(totals.growthCents)}</span>
            <span className="text-xs tabular-nums text-secondary-foreground">{totals.growthPercent === null ? "—" : fmt.percent(totals.growthPercent, true)}</span>
          </div>
        </section>

        <div className="order-6 lg:order-4">
          <RebalancePlan rows={computed.rows} transfers={transfers} copy={copy} fmt={fmt} />
        </div>

        {!allocationComplete ? <p className="order-7 text-sm tabular-nums text-warning-foreground">{fmt.fill(copy.allocationIncomplete, { amount: fmt.exact(remainder), direction: differenceDirection })}</p> : null}
      </>}

      {deleted ? <p role="status" className="flex items-center gap-2 text-sm">{fundLabel(deleted)} <Button ref={undoDeleteRef} onClick={() => { setFunds((current) => current.some((fund) => fund.id === deleted.id || (deleted.code.trim() && fund.code.trim().toUpperCase() === deleted.code.trim().toUpperCase())) ? current : [...current, deleted]); setDeleted(null); }} size="xs" variant="outline" className="relative before:absolute before:-inset-2.25 before:content-[''] lg:before:-inset-1.75">{copy.undo}</Button></p> : null}
    </main>
    <Footer label={footerLabel} />
  </PageShell>;
}
