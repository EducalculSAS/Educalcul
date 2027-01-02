import { primesUpTo, range, superscript } from "@/lib/mentalMath/numbers";
import Tex from "./Tex";

/** Liste des carrés (power 2) ou des cubes (power 3) de 1 à `max`. */
export function PowersList({ power, max }: { power: 2 | 3; max: number }) {
  return (
    <ul className="print-sheet grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 tabular-nums">
      {range(1, max).map((n) => (
        <li key={n} className="rounded-xl border border-[rgba(197,161,72,0.35)] bg-white px-3 py-2 text-center text-gray-700">
          <Tex>{`${n}${superscript(power)} = ${n ** power}`}</Tex>
        </li>
      ))}
    </ul>
  );
}

/** Les nombres de 1 à `max`, les premiers mis en évidence. */
export function PrimeGrid({ max = 200 }: { max?: number }) {
  const primes = new Set(primesUpTo(max));
  return (
    <ol className="print-sheet grid grid-cols-10 gap-1 text-xs sm:text-sm text-center [font-family:KaTeX_Main,serif]">
      {range(1, max).map((n) => (
        <li key={n} className={`rounded-md py-1.5 border ${primes.has(n) ? "bg-[var(--greek-blue)] text-white font-bold border-[var(--greek-gold)]" : "border-[rgba(197,161,72,0.2)] text-gray-500"}`}>
          {n}
        </li>
      ))}
    </ol>
  );
}
