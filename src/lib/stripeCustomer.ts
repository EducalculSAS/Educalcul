import "server-only";
import { createHash } from "crypto";
import type Stripe from "stripe";
import { stripe } from "@/lib/stripe";
import { supabaseAdmin } from "@/lib/supabaseClient";

/** Le client s'il existe vraiment : ni supprimé, ni absent de ce mode Stripe. */
async function liveCustomer(id?: string | null): Promise<Stripe.Customer | null> {
  if (!id) return null;
  try {
    const c = await stripe.customers.retrieve(id);
    return c.deleted ? null : c;
  } catch (e) {
    if ((e as { code?: string }).code === "resource_missing") return null;
    throw e;
  }
}

/**
 * Le client d'un compte, sans rien créer : l'identifiant connu, sinon la métadonnée `user_id`. La recherche Stripe a du
 * retard et peut encore rendre un client supprimé : chacun est relu. `goneId` : le dernier client disparu rencontré.
 */
export async function findStripeCustomer(authId: string, knownId?: string | null) {
  const known = await liveCustomer(knownId);
  if (known) return { customer: known, goneId: null };
  let goneId = knownId ?? null;
  let found: { id: string }[] = [];
  try {
    found = (await stripe.customers.search({ query: `metadata['user_id']:'${authId}'`, limit: 10 })).data;
  } catch {
    /* recherche indisponible */
  }
  for (const { id } of found) {
    const customer = await liveCustomer(id);
    if (customer) return { customer, goneId };
    goneId = id;
  }
  return { customer: null, goneId };
}

/**
 * Le client Stripe d'un compte Educalcul, réutilisé d'un paiement à l'autre
 * (jamais de doublon, même si le paiement est retenté à quelques secondes d'intervalle).
 * Avant, chaque paiement passait `customer_email` : Stripe créait un NOUVEAU
 * client anonyme à chaque fois (doublons, aucun lien avec le compte). Ici :
 * 1. le client déjà enregistré pour ce compte (subscriptions.stripe_customer_id),
 *    s'il existe encore dans ce mode Stripe (les identifiants de test et de
 *    production diffèrent) ;
 * 2. sinon un client retrouvé par sa métadonnée `user_id` ;
 * 3. sinon un nouveau client, créé avec nom, e-mail et `user_id` (l'identifiant
 *    du compte Educalcul) pour retrouver la personne depuis le tableau de bord Stripe.
 */
export async function getOrCreateStripeCustomer(opts: { authId: string; email: string; name?: string }): Promise<string> {
  const { authId, email, name } = opts;

  const { data: row } = await supabaseAdmin
    .from("subscriptions")
    .select("stripe_customer_id")
    .eq("user_id", authId)
    .maybeSingle();

  const { customer, goneId } = await findStripeCustomer(authId, row?.stripe_customer_id);
  const params = { email, ...(name ? { name } : {}), metadata: { user_id: authId } };
  if (customer) {
    if (customer.email !== email || customer.metadata?.user_id !== authId || (name && customer.name !== name)) {
      await stripe.customers.update(customer.id, params);
    }
    return customer.id;
  }

  // Clé d'idempotence (24 h côté Stripe) : deux créations quasi simultanées (double clic) rendent LE MÊME client. Elle
  // comprend le client disparu, sinon Stripe rejouerait la première création et rendrait un identifiant supprimé.
  let gone = goneId;
  for (let attempt = 0; attempt < 3; attempt++) {
    const hash = createHash("sha1").update(`${email}|${name ?? ""}|${gone ?? ""}`).digest("hex").slice(0, 12);
    const created = await stripe.customers.create(params, { idempotencyKey: `educalcul_customer_${authId}_${hash}` });
    if (await liveCustomer(created.id)) return created.id;
    gone = created.id;
  }
  throw new Error("Impossible de créer le client de paiement");
}
