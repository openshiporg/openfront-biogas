'use client';

import * as React from 'react';
import { useRouter } from 'next/navigation';
import { cn } from '@/lib/utils';
import { PUBLIC_REQUEST_ERROR } from '@/features/dashboard/lib/security';
import { runCommand, runQuery } from '../../actions/commands';
import { inputClass } from '../../components/CommandForm';
import { pillClass } from '../../components/ActionButton';
import { useBookingNotice } from './BookingNotice';

type Slot = { date: string; slotIndex: number; windowStart: string; windowEnd: string; technicianIds: string[] };
type Tech = { id: string; name: string };
/** Refusals that mean this page shows an old copy of the visit; sending the same booking again is refused again. */
const OUTDATED = /Reload and try again|can no longer be moved/;
/** Nothing came back that says whether the booking was saved. The server keeps each request's key, so sending the same request again cannot book twice. */
const UNCONFIRMED = 'No confirmation came back, so this booking may already be saved. Check it before choosing anything else.';
/** Refusals about the slot or technicians that were sent. They say nothing about a different choice; every other refusal still applies to it. */
const ABOUT_CHOICE = 'Only active field staff can be assigned to a visit.';
/** Days of free slots shown at a time. */
const WINDOW = 14;
const plusDays = (date: string, days: number) => new Date(Date.parse(`${date}T00:00:00Z`) + days * 86_400_000).toISOString().slice(0, 10);

/**
 * Book or move a visit into a free slot. Free slots come from staffVisitSlots (a slot is free for a technician when
 * they have no visit in it and are not off that day); booking takes the slot under a unique key, so two dispatchers
 * cannot give one technician the same slot. Slots show two weeks at a time, never before `from`; a visit already
 * booked (`near`) beyond the first two weeks opens around its own date.
 */
export function SlotPicker({ visitId, visit, expectedVersion, create, from, near, techs, timezone, branchId, submit = 'Book', paths }: {
  visitId?: string;
  /** Names the visit in each button for screen readers, where a page lists several visits. */
  visit?: string; expectedVersion?: number; create?: Record<string, unknown>; from: string; near?: string | null; techs: Tech[]; timezone: string; branchId?: string | null; submit?: string; paths: string[];
}) {
  const router = useRouter();
  const notice = useBookingNotice();
  const [slots, setSlots] = React.useState<Slot[] | null>(null);
  const [choice, setChoice] = React.useState('');
  const [techChoice, setTech] = React.useState('');
  const [secondChoice, setSecond] = React.useState('');
  // Who the dispatcher last picked as second, or the main technician that second replaced. Nobody is added back; this only lets the picker say who was left off.
  const [pickedSecond, setPickedSecond] = React.useState('');
  const [error, setError] = React.useState('');
  // The part of the message that is only about the slot and technicians chosen when it appeared.
  const [refusal, setRefusal] = React.useState('');
  const message = [refusal, error].filter(Boolean).join(' ');
  const [done, setDone] = React.useState('');
  const [pending, start] = React.useTransition();
  const opening = near && near >= plusDays(from, WINDOW) ? plusDays(near, -WINDOW / 2) : from;
  const [first, setFirst] = React.useState(opening);
  const key = React.useRef<{ key: string; body: string } | null>(null);
  // Until it is known whether a booking was saved, only the same request can be sent: another slot would be a second booking.
  const [unconfirmed, setUnconfirmed] = React.useState(false);
  const locked = pending || unconfirmed;
  const about = visit ? <span className="sr-only">: {visit}</span> : null;
  const root = React.useRef<HTMLDivElement>(null);
  const openButton = React.useRef<HTMLButtonElement>(null);
  const slotField = React.useRef<HTMLSelectElement>(null);
  const techField = React.useRef<HTMLSelectElement>(null);
  const held = React.useRef<HTMLElement | null>(null);
  const isOpen = slots !== null;
  /** Remembers the picker's focused control before its buttons are switched off or replaced. */
  const holdFocus = () => { const active = document.activeElement as HTMLElement | null; held.current = root.current?.contains(active) ? active : null; };
  // Browsers drop focus from a control that is disabled or removed. Once the picker is ready, focus goes back to that control or,
  // if it is gone, to the start of what replaced it, unless the dispatcher has moved on. Focusing a missing or disabled control does nothing.
  React.useEffect(() => {
    if (!pending) {
      if (held.current) for (const next of [held.current, slotField.current, openButton.current]) if (document.activeElement === document.body) next?.focus({ preventScroll: true });
      held.current = null;
      return;
    }
    const movedOn = () => { held.current = null; };
    document.addEventListener('focusin', movedOn);
    document.addEventListener('pointerdown', movedOn);
    return () => { document.removeEventListener('focusin', movedOn); document.removeEventListener('pointerdown', movedOn); };
  }, [pending, isOpen]);
  // The refresh after a booking can take this picker off the board. If focus was still being held for it, it goes to the message instead.
  const booked = React.useRef(false);
  React.useEffect(() => () => { if (booked.current && held.current && document.activeElement === document.body) notice?.focus(); }, [notice]);
  const names = new Map(techs.map(t => [t.id, t.name]));
  const order = (id: string) => { const i = techs.findIndex(t => t.id === id); return i < 0 ? techs.length : i; };
  const fmt = (iso: string) => new Intl.DateTimeFormat('en-US', { timeZone: timezone, hour: 'numeric', minute: '2-digit' }).format(new Date(iso));
  const day = (d: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric' }).format(new Date(`${d}T00:00:00Z`));

  function load(reason = '', next = first) {
    setRefusal(reason); setError('');
    start(async () => {
      let r: Awaited<ReturnType<typeof runQuery>>;
      try { r = await runQuery('staffVisitSlots', { from: next, days: WINDOW, ...(branchId ? { branchId } : {}) }); }
      catch { r = { ok: false, error: 'Free slots could not be loaded. Try again.' }; }
      if (!r.ok) { setError(reason ? `Free slots could not be refreshed: ${r.error}` : r.error); return; }
      setSlots(((r.data as Slot[]) ?? []).filter(s => s.technicianIds.length));
      if (next !== first) { setFirst(next); setChoice(''); setTech(''); setSecond(''); }
    });
  }

  const slot = slots?.find(s => `${s.date}|${s.slotIndex}` === choice);
  // A refresh can drop a chosen technician from the slot; never submit one the selects no longer offer.
  const tech = slot?.technicianIds.includes(techChoice) ? techChoice : '';
  const second = secondChoice !== tech && slot?.technicianIds.includes(secondChoice) ? secondChoice : '';
  const leftOff = slot && pickedSecond && pickedSecond !== second && pickedSecond !== tech ? pickedSecond : '';
  function chooseTech(id: string) {
    setRefusal(''); setTech(id);
    // The second technician becoming the main one leaves the old main one off; otherwise the second choice stands, or comes back.
    if (id && id === second) { if (tech) setPickedSecond(tech); } else if (secondChoice && secondChoice !== id) setPickedSecond(secondChoice);
  }
  function book() {
    // Pressing again changes no text on screen, so each press also goes to the empty field.
    if (!slot || !tech) { setRefusal(slot ? 'Pick a technician.' : 'Pick a slot and a technician.'); (slot ? techField : slotField).current?.focus(); return; }
    const input = { ...(visitId ? { visitId, expectedVersion } : create), date: slot.date, slotIndex: slot.slotIndex, technicianIds: [tech, ...(second && second !== tech ? [second] : [])] };
    const body = JSON.stringify(input);
    // The page changed under an unconfirmed booking, so this would no longer be the same request.
    if (unconfirmed && key.current?.body !== body) { reload(); return; }
    if (key.current?.body !== body) key.current = { key: `scheduleVisit:${crypto.randomUUID()}`, body };
    const k = key.current.key;
    setRefusal(''); setError(''); setDone(''); notice?.clear();
    booked.current = false;
    holdFocus();
    start(async () => {
      let r: Awaited<ReturnType<typeof runCommand>>;
      try { r = await runCommand('scheduleVisit', { input }, k, paths); }
      catch { r = { ok: false, error: PUBLIC_REQUEST_ERROR }; }
      // The general error carries no refusal from the server, so it does not say the booking failed.
      const unknown = !r.ok && r.error === PUBLIC_REQUEST_ERROR;
      setUnconfirmed(unknown);
      if (unknown) { setError(UNCONFIRMED); return; }
      // Refusals arrive as text without their code. Both a taken slot and a day off mean the free list on screen is out of date.
      if (!r.ok) { if (/slot|CAPACITY/i.test(r.error) || r.error === 'That technician is off that day.') load(`${r.error} Check the slot and technicians before trying again.`); else if (r.error === ABOUT_CHOICE) setRefusal(r.error); else setError(r.error); return; }
      booked.current = true;
      notice?.show(`${visit ?? 'Visit'} booked for ${day(slot.date)}, ${fmt(slot.windowStart)} with ${input.technicianIds.map(id => names.get(id) ?? id).join(', ')}.`);
      key.current = null; setDone('Booked'); setSlots(null); setChoice(''); setPickedSecond(''); router.refresh();
    });
  }

  /** Shows the visit as it is now. The picker closes, so choices made against the old copy are never sent with the new version. */
  function reload() {
    holdFocus();
    setRefusal(''); setError(''); setSlots(null); setChoice(''); setPickedSecond(''); setUnconfirmed(false);
    start(() => router.refresh());
  }

  if (!slots) return (
    <div ref={root} className="flex flex-wrap items-center gap-2">
      <button ref={openButton} type="button" onClick={() => { holdFocus(); setDone(''); load('', opening); }} disabled={pending} className={cn(pillClass, 'border')}>{pending ? 'Working' : `${submit}…`}{about}</button>
      {message ? <span role="alert" className="text-xs text-red-600">{message}</span> : null}
      {done ? <span className="text-xs text-emerald-600">{done}</span> : null}
    </div>
  );
  return (
    <div ref={root} className="flex flex-wrap items-end gap-2">
      <label className="flex w-full flex-col gap-1 text-xs text-muted-foreground sm:w-72">Free slot
        <select ref={slotField} value={choice} disabled={locked} onChange={e => { setRefusal(''); setChoice(e.target.value); setTech(''); setSecond(''); }} className={inputClass}>
          <option value="">Pick…</option>
          {slots.map(s => <option key={`${s.date}|${s.slotIndex}`} value={`${s.date}|${s.slotIndex}`}>{day(s.date)} {fmt(s.windowStart)}–{fmt(s.windowEnd)} · {s.technicianIds.length} free</option>)}
        </select>
      </label>
      {slot ? (
        <>
          <label className="flex w-full flex-col gap-1 text-xs text-muted-foreground sm:w-48">Technician
            <select ref={techField} value={tech} disabled={locked} onChange={e => chooseTech(e.target.value)} className={inputClass}>
              <option value="">Pick…</option>
              {[...slot.technicianIds].sort((a, b) => order(a) - order(b)).map(id => <option key={id} value={id}>{names.get(id) ?? id}</option>)}
            </select>
          </label>
          <label className="flex w-full flex-col gap-1 text-xs text-muted-foreground sm:w-48">Second (optional)
            <select value={second} disabled={locked} onChange={e => { setRefusal(''); setSecond(e.target.value); setPickedSecond(e.target.value); }} className={inputClass}>
              <option value="">None</option>
              {slot.technicianIds.filter(id => id !== tech).map(id => <option key={id} value={id}>{names.get(id) ?? id}</option>)}
            </select>
          </label>
          {leftOff ? <span role="status" className="w-full break-words text-xs text-amber-700 dark:text-amber-400">{names.get(leftOff) ?? leftOff} is not on this booking{slot.technicianIds.includes(leftOff) ? '. Choose the second technician again if needed.' : ': not free in this slot.'}</span> : null}
        </>
      ) : null}
      <button type="button" onClick={book} disabled={pending} className={cn(pillClass, 'border')}>{pending ? 'Working' : submit}{about}</button>
      {first > from ? <button type="button" onClick={() => { holdFocus(); load('', [plusDays(first, -WINDOW), from].sort()[1]); }} disabled={locked} className={cn(pillClass, 'border')}>Earlier dates{about}</button> : null}
      <button type="button" onClick={() => { holdFocus(); load('', plusDays(first, WINDOW)); }} disabled={locked} className={cn(pillClass, 'border')}>Later dates{about}</button>
      {/* Closing cannot stop a request already sent, and its reply could open the picker again. */}
      <button type="button" onClick={() => { holdFocus(); setSlots(null); }} disabled={locked} className="h-8 px-2 text-sm text-muted-foreground hover:underline disabled:opacity-50 disabled:hover:no-underline">Close{about}</button>
      {!slots.length ? <span className="text-xs text-muted-foreground">{first === from ? `No free slots in the next ${WINDOW} days.` : `No free slots from ${day(first)} to ${day(plusDays(first, WINDOW - 1))}.`}</span> : null}
      {message ? <span role="alert" className="w-full break-words text-xs text-red-600">{message}</span> : null}
      {unconfirmed || OUTDATED.test(error) ? <button type="button" onClick={reload} disabled={pending} className={cn(pillClass, 'border')}>{unconfirmed ? 'Check booking' : 'Reload visit'}{about}</button> : null}
    </div>
  );
}
