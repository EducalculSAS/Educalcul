import type { Metadata } from "next";
import TwoFactorVerifyClient from "./TwoFactorVerifyClient";

export const metadata: Metadata = { title: "Vérification en deux étapes", robots: { index: false, follow: true } };

export default function TwoFactorVerifyPage() {
  return <TwoFactorVerifyClient />;
}
