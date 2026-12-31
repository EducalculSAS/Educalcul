/** Message si le mot de passe figure dans une fuite connue, sinon null. Service injoignable : on laisse passer. */
export async function passwordRefusal(password: string): Promise<string | null> {
  try {
    const res = await fetch("/api/auth/check-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password }),
    });
    return (await res.json()).error ?? null;
  } catch {
    return null;
  }
}
