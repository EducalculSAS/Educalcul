import { isBanned } from "@/lib/accountBan";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { cache } from "react";
import type { SupabaseClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseClient";

/**
 * Client Supabase pour Server Components / Route Handlers, basé sur les
 * cookies de session (posés par le middleware via updateSession()). Permet à
 * une page serveur de savoir qui est connecté sans appel client préalable.
 *
 * `setAll` peut échouer si appelé depuis un Server Component pur (lecture
 * seule) : sans conséquence, le middleware rafraîchit déjà le cookie de
 * session à chaque navigation.
 */
export async function createSupabaseServerClient(): Promise<SupabaseClient> {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options),
            );
          } catch {
            // Appelé depuis un Server Component : voir le commentaire ci-dessus.
          }
        },
      },
    },
  );
}

export interface ServerUser {
  authId: string;
  id: number;
  role: string;
  parentId: number | null;
}

/**
 * Identité + rôle de l'utilisateur connecté, pour un Server Component (ex:
 * choisir vers quel dashboard rediriger, ou n'afficher un lien qu'à un rôle
 * donné). Volontairement plus léger que getAuthenticatedUser (src/lib/apiAuth.ts) :
 * pas de vérification 2FA ici — la 2FA reste appliquée par le proxy pour les
 * API admin et par chaque route qui manipule des données sensibles. Cette
 * fonction ne sert qu'à décider quoi RENDRE, jamais à autoriser un accès.
 *
 * getClaims() (pas getSession()) : la signature du jeton est vérifiée en local avec les clés publiques du projet, sans appel
 * réseau ; React.cache() fait que le layout et la page d'une même requête partagent UNE seule vérification (avant : un
 * getUser() réseau + une requête users par appelant). Un jeton non expiré reste accepté après une révocation de session
 * jusqu'à son expiration : le statut banni/inactif est relu en base à chaque rendu, et les API sensibles utilisent
 * getAuthenticatedUser (vérification auprès du serveur Auth).
 */
export const getServerUser = cache(async (): Promise<ServerUser | null> => {
  const supabase = await createSupabaseServerClient();
  // getClaims() : jeton vérifié en local (pas d'appel réseau). Le statut banni/inactif est relu en base juste après.
  const { data, error } = await supabase.auth.getClaims();
  const sub = data?.claims?.sub;
  if (error || !sub) return null;
  const authUser = { id: sub };

  const { data: row } = await supabaseAdmin
    .from("users")
    .select("id, role, parent_id, status, ban_reason, ban_until")
    .eq("auth_id", authUser.id)
    .maybeSingle();
  if (!row) return null;
  // Même garde que getAuthenticatedUser : un compte banni garde un JWT
  // Supabase valide jusqu'à expiration.
  if (isBanned(row)) return null;

  return { authId: authUser.id, id: row.id, role: row.role, parentId: row.parent_id };
});
