import { range } from "@/lib/mentalMath/numbers";

/** Une table écrite ligne par ligne, de n × 1 à n × `max`. */
export default function TableColumn({ n, max }: { n: number; max: number }) {
  return (
    <div className="print-sheet max-w-xs mx-auto">
      <h3 className="text-lg font-bold text-[var(--greek-blue)] text-center mb-2">Table de {n}</h3>
      <ul className="grid grid-rows-10 grid-flow-col gap-x-6 justify-center tabular-nums">
        {range(1, max).map((k) => (
          <li key={k} className="py-0.5 whitespace-nowrap text-gray-700">{n} × {k} = <strong className="text-[var(--greek-blue)]">{n * k}</strong></li>
        ))}
      </ul>
    </div>
  );
}
