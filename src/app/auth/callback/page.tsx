import type { Metadata } from "next";
import CallbackClient from "./CallbackClient";

export const metadata: Metadata = { title: "Connexion en cours", robots: { index: false, follow: true } };

export default function AuthCallbackPage() {
  return <CallbackClient />;
}
