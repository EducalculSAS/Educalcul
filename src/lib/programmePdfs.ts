import { supabaseAdmin } from "@/lib/supabaseClient";

export interface DbProgrammePdf {
  file_url: string;
  file_name: string;
}

/** PDF des programmes, chargés par le serveur pour la page /programmes. */
export async function fetchProgrammePdfs(): Promise<Record<string, DbProgrammePdf>> {
  const { data, error } = await supabaseAdmin
    .from("programme_pdfs")
    .select("level, file_url, file_name")
    .order("level");
  if (error || !data) return {};

  const map: Record<string, DbProgrammePdf> = {};
  for (const row of data) {
    if (row?.level) {
      map[row.level] = { file_url: row.file_url, file_name: row.file_name };
    }
  }
  return map;
}
