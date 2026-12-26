'use client';

import * as React from 'react';
import Link from 'next/link';
import { CommandForm } from '../../components/CommandForm';

const dayName = (day: string) => new Intl.DateTimeFormat('en-US', { timeZone: 'UTC', weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }).format(new Date(`${day}T00:00:00Z`));

/**
 * Adds a technician's day off. The schedule lists only the days off from `from` to `to`, so one saved for any other day is
 * confirmed here with a link to that day, where it can be checked or removed. `dayHref` is the schedule address up to the date.
 */
export function AddDayOff({ from, to, techs, dayHref, path }: { from: string; to: string; techs: { id: string; name: string }[]; dayHref: string; path: string }) {
  const [saved, setSaved] = React.useState<{ day: string; name: string; from: string } | null>(null);
  // Only for the days on screen when it was saved: it may be removed once another day is opened.
  if (saved && saved.from !== from) setSaved(null);
  return (
    <>
      <CommandForm op="addTechnicianTimeOff" submit="Add day off" paths={[path]}
        onDone={data => {
          const row = data as { date?: string; technicianId?: string } | null;
          const day = String(row?.date ?? '').slice(0, 10);
          setSaved(day && (day < from || day > to) ? { day, name: techs.find(t => t.id === row?.technicianId)?.name ?? 'Technician', from } : null);
        }}
        fields={[
          { name: 'technicianId', label: 'Technician', kind: 'select', required: true, width: 'md', options: techs.map(t => ({ value: t.id, label: t.name })) },
          { name: 'date', label: 'Date', kind: 'date', required: true, width: 'md', defaultValue: from },
          { name: 'reason', label: 'Reason', width: 'md' },
        ]} />
      {saved ? (
        <p role="status" className="text-xs text-muted-foreground">
          {saved.name} is off on {dayName(saved.day)}, which is not in the days listed here. <Link href={`${dayHref}${saved.day}`} className="underline">Open that day</Link>
        </p>
      ) : null}
    </>
  );
}
