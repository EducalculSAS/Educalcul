import Emblem3D from "@/components/Emblem3D";
import PageHero from "@/components/PageHero";
import { redirect } from "next/navigation";
import { PlusCircle } from "lucide-react";
import { getServerUser } from "@/lib/supabase/server";
import ChildFamilyCard from "@/components/parent/ChildFamilyCard";
import { loadFamily } from "@/lib/familyOverview";
import GlassButton from "@/components/ui/GlassButton";
import { getChildLimit } from "@/lib/childLimit";
import { getDisabledFeatures } from "@/lib/featureFlags";

export default async function ManageChildrenPage() {
  const authUser = await getServerUser();
  if (!authUser) redirect("/auth/connexion");
  if (authUser.role !== "parent") redirect("/dashboard");

  const [children, limit, disabled] = await Promise.all([loadFamily(authUser.id), getChildLimit(authUser), getDisabledFeatures()]);
  const canAddChild = !disabled.has("add_child");

  return (
    <div className="min-h-screen bg-[var(--greek-cream)]">
      {/* Hero Header */}
      <PageHero
        emblem="family"
        title="Mes enfants"
        badge="Gestion"
        subtitle="Gérez les profils et les accès de vos enfants."
        actions={
          !canAddChild ? undefined : limit.canAdd ? (
            <GlassButton href="/parent/add-child" variant="gold">
              <PlusCircle className="w-5 h-5" />
              Ajouter un enfant
            </GlassButton>
          ) : (
            <GlassButton href="/parent/subscription" variant="gold">
              Plus d&apos;enfants ? Voir les formules
            </GlassButton>
          )
        }
      />
      <div className="container mx-auto px-4 pb-12 max-w-6xl" data-tour="children-list">
        {children.length === 0 ? (
          <div className="bg-white rounded-[20px] shadow-sm border border-[rgba(197,161,72,0.25)] p-12 text-center max-w-2xl mx-auto">
            <div className="flex justify-center mb-6">
              <Emblem3D kind="family" size={104} />
            </div>
            <h2 className="text-2xl font-bold text-[var(--greek-blue)] mb-4 font-[family-name:var(--font-display)]">
              Aucun enfant ajouté
            </h2>
            <p className="text-gray-600 mb-8 max-w-md mx-auto">
              Commencez par ajouter un profil pour votre enfant afin de suivre ses
              progrès et lui donner accès aux cours.
            </p>
            {canAddChild && (
              <GlassButton href="/parent/add-child" variant="navy">
                <PlusCircle className="w-4 h-4" /> Ajouter mon premier enfant
              </GlassButton>
            )}
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {children.map((entry) => (
              <ChildFamilyCard key={entry.child.id} entry={entry} variant="manage" />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
