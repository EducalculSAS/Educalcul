import { Search } from "lucide-react";
import { SCHOOL_CYCLES } from "@/lib/constants";

/** Barre de recherche + filtres d'une page admin de contenu. Ordre des listes :
 * statut, difficulté (si fournie), niveau, cours (si fourni).
 * `searchIconSize` : taille en pixels de la loupe (sinon classes `w-5 h-5`). */
export default function ContentFiltersBar({
  searchPlaceholder,
  searchIconSize,
  search,
  onSearchChange,
  statusFilter,
  onStatusChange,
  cycleFilter,
  onCycleChange,
  difficulty,
  course,
}: {
  searchPlaceholder: string;
  searchIconSize?: number;
  search: string;
  onSearchChange: (value: string) => void;
  statusFilter: string;
  onStatusChange: (value: string) => void;
  cycleFilter: string;
  onCycleChange: (value: string) => void;
  difficulty?: { value: string; onChange: (value: string) => void };
  course?: { value: string; onChange: (value: string) => void; courses: { id: string; title: string }[] };
}) {
  return (
    <div className="bg-white p-4 rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)]">
      <div className="flex flex-col md:flex-row gap-3 md:flex-wrap">
        <div className="flex-1 relative sm:min-w-[200px]">
          {searchIconSize ? (
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={searchIconSize} />
          ) : (
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          )}
          <input
            type="text"
            placeholder={searchPlaceholder}
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full pl-10 pr-4 py-2 bg-gray-50 border-none rounded-xl focus:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2">
          <select value={statusFilter} onChange={(e) => onStatusChange(e.target.value)} className="min-w-0 max-sm:!pl-3 max-sm:!pr-7 text-ellipsis sm:min-w-[160px]">
            <option value="all">Tous les statuts</option>
            <option value="published">Publié</option>
            <option value="draft">Brouillon</option>
            <option value="archived">Archivé</option>
          </select>

          {difficulty && (
            <select value={difficulty.value} onChange={(e) => difficulty.onChange(e.target.value)} className="min-w-0 max-sm:!pl-3 max-sm:!pr-7 text-ellipsis sm:min-w-[160px]">
              <option value="all">Toutes difficultés</option>
              <option value="easy">Facile</option>
              <option value="medium">Moyen</option>
              <option value="hard">Difficile</option>
            </select>
          )}

          <select value={cycleFilter} onChange={(e) => onCycleChange(e.target.value)} className="min-w-0 max-sm:!pl-3 max-sm:!pr-7 text-ellipsis sm:min-w-[160px]">
            <option value="all">Tous les niveaux</option>
            {SCHOOL_CYCLES.map((c) => (<option key={c.value} value={c.value}>{c.label}</option>))}
          </select>

          {course && (
            <select value={course.value} onChange={(e) => course.onChange(e.target.value)} className="min-w-0 sm:w-48">
              <option value="all">Tous les cours</option>
              {course.courses.map((c) => (<option key={c.id} value={c.id}>{c.title}</option>))}
            </select>
          )}
        </div>
      </div>
    </div>
  );
}
