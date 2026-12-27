'use client';

import * as React from 'react';

type Notice = { show: (text: string) => void; clear: () => void; focus: () => void };
const Context = React.createContext<Notice | null>(null);
/** The board's booking message, or null on pages without one. */
export const useBookingNotice = () => React.useContext(Context);

/**
 * Says which visit was booked, above the board. A booked visit can leave the list it was booked from, taking its own message with it.
 * `view` is the open day: the message goes when another day is opened.
 */
export function BookingNotice({ view, children }: { view: string; children: React.ReactNode }) {
  const [saved, setSaved] = React.useState({ text: '', view });
  const line = React.useRef<HTMLDivElement>(null);
  const open = React.useRef(view);
  React.useEffect(() => { open.current = view; }, [view]);
  // Dropped, not just hidden: by the time that day is opened again the visit may have changed.
  if (saved.view !== view) setSaved({ text: '', view });
  const notice = React.useMemo<Notice>(() => ({
    show: text => setSaved({ text, view: open.current }),
    clear: () => setSaved({ text: '', view: open.current }),
    focus: () => line.current?.focus({ preventScroll: true }),
  }), []);
  const { text } = saved;
  return (
    <Context.Provider value={notice}>
      {/* Always on the page, so screen readers announce the text when it arrives. */}
      <div ref={line} role="status" tabIndex={-1} className={text ? 'sticky top-2 z-10 flex items-start justify-between gap-3 rounded-md border bg-background px-3 py-2 text-sm shadow-sm' : 'sr-only'}>
        {text ? (
          <>
            <span className="min-w-0 break-words">{text}</span>
            <button type="button" onClick={() => { notice.clear(); notice.focus(); }} className="shrink-0 text-muted-foreground hover:underline">Dismiss</button>
          </>
        ) : null}
      </div>
      {children}
    </Context.Provider>
  );
}
