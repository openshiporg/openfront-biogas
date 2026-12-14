import { CircleGauge, Cylinder, Droplets, Fan, Flame, Funnel, Heater, Lamp, Package, Wrench } from 'lucide-react'

export const partImage = (p: { imageUrl: string | null; slug: string }) =>
  p.imageUrl || (p.slug === 'double-burner-biogas-stove' ? '/storefront/parts.jpg' : null)

function drawing(path: string) {
  return function PartSymbol({ strokeWidth }: { strokeWidth: number }) {
    return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round">
      <path d={path} />
    </svg>
  }
}

const Pipe = drawing('M3 8h10a5 5 0 0 1 5 5v8h-5v-8H3z M3 7v7 M6 8v5 M12 21h7 M13 18h5')
const Tape = drawing('M12 20a8 8 0 1 1 8-8v3h2v5z M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0z M12 20a8 8 0 0 0 7.4-5')
const Hose = drawing('M2 4h12a7 7 0 0 1 0 14H8a2 2 0 0 0-2 2v2H3v-2a5 5 0 0 1 5-5h6a4 4 0 0 0 0-8H2z M5 4v3 M3 20h3')
const Valve = drawing('M2 12h5l5 3 5-3h5v6h-5l-5-3-5 3H2z M7 12v6 M17 12v6 M12 15V6 M7 6h10 M7 5v2 M17 5v2')

// Catalogue symbols, not photographs of a specific model.
const symbols = [
  [/hose/, Hose], [/valve/, Valve], [/tape/, Tape], [/pipe|tee|elbow/, Pipe],
  [/gauge|meter/, CircleGauge], [/pump/, Fan], [/lamp/, Lamp], [/heater/, Heater],
  [/funnel/, Funnel], [/filter/, Cylinder], [/water|slurry/, Droplets], [/burner|stove/, Flame],
  [/repair/, Wrench],
] as const

export function PartArt({ name, sku }: { name: string; sku?: string }) {
  const Symbol = symbols.find(([pattern]) => pattern.test(name.toLowerCase()))?.[1] ?? Package
  return <div className="sf-symbol" aria-hidden="true">
    <Symbol strokeWidth={1.15} />
    {sku && <span>{sku}</span>}
  </div>
}
