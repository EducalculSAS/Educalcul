import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { sanitizeErrorMessage } from "@/lib/safeError";
import { UNPROVEN_ACCOUNT } from "@/lib/emailVerification";

/**
 * Crée le compte d'authentification d'un nouvel inscrit, ou reprend celui d'une inscription abandonnée (même mot de
 * passe). Aucune ligne public.users ici : la route gratuite l'ajoute ensuite, le webhook Stripe pour un abonnement.
 */
export async function createOrResumePendingSignup(params: {
  email: string; firstName: string; lastName: string; password: string;
}): Promise<{ authId: string } | { error: string }> {
  const { email, firstName, lastName, password } = params;

  const { data: existingProfile } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('email', email)
    .maybeSingle();
  if (existingProfile) {
    return { error: 'Cet email est déjà utilisé. Connectez-vous ou utilisez un autre email.' };
  }

  const { data: created, error: createError } = await supabaseAdmin.auth.admin.createUser({
    email,
    password,
    ...UNPROVEN_ACCOUNT,
    user_metadata: { first_name: firstName, last_name: lastName, role: 'parent' },
  });

  if (!createError && created.user) {
    return { authId: created.user.id };
  }

  // Email déjà présent côté Auth mais sans profil = inscription abandonnée
  // avant paiement (ex: fermeture de l'onglet sur la page Stripe). On reprend
  // ce compte au lieu de bloquer l'utilisateur qui retente son inscription.
  const isDuplicate = /already.*registered|already.*exists/i.test(createError?.message || '');
  if (!isDuplicate) {
    return { error: sanitizeErrorMessage(createError?.message || 'La création du compte a échoué.') };
  }

  const { data: existingAuthId } = await supabaseAdmin.rpc("find_auth_id_by_email", { p_email: email });
  if (!existingAuthId) {
    return { error: 'Cet email est déjà utilisé. Connectez-vous ou utilisez un autre email.' };
  }

  // Vérifie encore une fois qu'il n'a réellement aucun profil (paranoïa anti-race).
  const { data: recheckProfile } = await supabaseAdmin
    .from('users')
    .select('id')
    .eq('auth_id', existingAuthId)
    .maybeSingle();
  if (recheckProfile) {
    return { error: 'Cet email est déjà utilisé. Connectez-vous ou utilisez un autre email.' };
  }

  // SÉCURITÉ : on ne remplace JAMAIS le mot de passe d'un compte existant sur simple présentation de son e-mail.
  // Avant, n'importe qui pouvait relancer une inscription avec l'e-mail d'une personne dont le compte attendait son
  // paiement (ou créé via Google) et lui imposer un mot de passe de son choix : une fois le compte payé par sa vraie
  // propriétaire, il pouvait s'y connecter. La reprise n'est acceptée que si le mot de passe saisi est déjà le sien.
  const anon = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data: signIn, error: signInError } = await anon.auth.signInWithPassword({ email, password });
  // « e-mail non confirmé » n'est répondu qu'une fois le mot de passe vérifié : c'est bien le sien.
  if (signInError?.code !== 'email_not_confirmed' && signIn.user?.id !== existingAuthId) {
    return { error: 'Une inscription est déjà en cours avec cet e-mail. Reprenez-la avec le même mot de passe, ou utilisez « Mot de passe oublié » sur la page de connexion.' };
  }
  const { error: updateError } = await supabaseAdmin.auth.admin.updateUserById(existingAuthId, {
    user_metadata: { first_name: firstName, last_name: lastName, role: 'parent' },
  });
  if (updateError) return { error: sanitizeErrorMessage(updateError.message) };

  return { authId: existingAuthId };
}
