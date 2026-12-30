/** Lève l'erreur d'une requête Supabase, qui sinon passe inaperçue (au webhook, Stripe doit réessayer). */
export async function mustSucceed<T extends { error: { message: string } | null }>(query: PromiseLike<T>): Promise<T> {
  const res = await query;
  if (res.error) throw new Error(res.error.message);
  return res;
}
