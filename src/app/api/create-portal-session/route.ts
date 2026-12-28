import { NextResponse } from 'next/server';
import { stripe } from '@/lib/stripe';
import { supabaseAdmin } from '@/lib/supabaseClient';
import { getAuthenticatedUser } from '@/lib/apiAuth';
import { getRequestSiteUrl } from '@/lib/siteUrl';
import { findStripeCustomer } from '@/lib/stripeCustomer';
import { sanitizeErrorMessage, errMessage } from "@/lib/safeError";

export async function POST(req: Request) {
  try {
    // The billing portal must only ever be opened for the caller's own account.
    const me = await getAuthenticatedUser(req);
    if (!me) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    const userId = me.authId;

    const { data: row } = await supabaseAdmin.from('subscriptions').select('stripe_customer_id').eq('user_id', userId).maybeSingle();
    // Jamais de recherche par e-mail (deux clients peuvent porter la même adresse), ni de création pour le portail.
    const { customer } = await findStripeCustomer(userId, row?.stripe_customer_id);
    if (!customer) {
      return NextResponse.json(
        { error: "Aucune fiche de paiement chez Stripe pour ce compte. Elle sera recréée à votre prochain abonnement." },
        { status: 404 }
      );
    }

    // Create Customer Portal Session
    const session = await stripe.billingPortal.sessions.create({
      customer: customer.id,
      return_url: `${getRequestSiteUrl(req)}/parent/subscription`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: unknown) {
    console.error('Stripe Portal error:', error);
    return NextResponse.json(
      { error: sanitizeErrorMessage(errMessage(error) || String(error)) },
      { status: 500 }
    );
  }
}
