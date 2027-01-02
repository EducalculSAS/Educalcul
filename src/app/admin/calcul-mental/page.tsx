import AdminMentalMathClient from "@/components/admin/mentalMath/AdminMentalMathClient";
import { loadMentalMathSettings } from "@/lib/mentalMath/settingsStore";

export default async function AdminMentalMathPage() {
  return <AdminMentalMathClient initialSettings={await loadMentalMathSettings()} />;
}
