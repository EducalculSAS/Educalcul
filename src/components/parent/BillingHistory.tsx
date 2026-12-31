import { Download } from "lucide-react";
import SectionTitle from "@/components/SectionTitle";
import GlassButton from "@/components/ui/GlassButton";
import { formatEuros } from "@/lib/seo/pricing";
import { formatDateFr } from "@/lib/formatDate";
import type { BillingInvoice } from "@/lib/parentSubscriptionDetails";

export default function BillingHistory({ billingHistory }: { billingHistory: BillingInvoice[] }) {
  return (
    <div className="bg-white rounded-2xl border border-[rgba(197,161,72,0.25)] shadow-sm p-6">
      <SectionTitle emblem="clock">Historique de facturation</SectionTitle>
      {billingHistory.length > 0 ? (
        <div className="overflow-x-auto overflow-y-hidden">
          <table className="w-full">
            <thead>
              <tr className="border-b border-[rgba(197,161,72,0.25)]">
                <th className="text-left py-3 text-gray-500 font-medium">Date</th>
                <th className="text-left py-3 text-gray-500 font-medium">Montant</th>
                <th className="text-left py-3 text-gray-500 font-medium">Statut</th>
                <th className="text-right py-3 text-gray-500 font-medium">Facture</th>
              </tr>
            </thead>
            <tbody>
              {billingHistory.map((bill) => (
                <tr key={bill.id} className="border-b border-[rgba(197,161,72,0.25)]">
                  <td className="py-4 text-gray-800">{formatDateFr(bill.date)}</td>
                  <td className="py-4 text-gray-800 font-medium">{formatEuros(bill.amount)} €</td>
                  <td className="py-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold ${bill.status === "paid" ? "bg-green-100 text-green-700" : "bg-yellow-100 text-yellow-700"}`}>
                      {bill.status === "paid" ? "Payé" : bill.status}
                    </span>
                  </td>
                  <td className="py-4 text-right">
                    {bill.pdf_url ? (
                      <div className="flex justify-end">
                        <GlassButton href={bill.pdf_url} variant="outline" size="sm">
                          <Download className="w-4 h-4" /> PDF
                        </GlassButton>
                      </div>
                    ) : (
                      <span className="text-gray-400 text-sm">Indisponible</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="text-gray-500 italic">Aucune facture disponible.</p>
      )}
    </div>
  );
}
