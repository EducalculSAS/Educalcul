import type { Metadata } from "next";
import UpdatePasswordClient from "./UpdatePasswordClient";

export const metadata: Metadata = { title: "Nouveau mot de passe", robots: { index: false, follow: true } };

export default function UpdatePasswordPage() {
  return <UpdatePasswordClient />;
}
