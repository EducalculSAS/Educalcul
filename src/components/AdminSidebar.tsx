"use client";

import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Calculator,
  Trophy,
  FileText,
  LogOut,
  Menu,
  X,
  LifeBuoy,
  CreditCard,
  MessageSquare,
  User,
  Mail,
  Scale,
  GraduationCap,
  Calendar,
  History,
  Star,
  ScanSearch,
  ShieldCheck,
  Flag,
  Gamepad2,
  Keyboard,
  Trash2,
} from "lucide-react";
import { useCallback, useState } from "react";
import { Bug } from "lucide-react";
import { useVisiblePolling } from "@/lib/useVisiblePolling";
import { supabase } from "@/lib/supabaseClient";
import { trackLogout } from "@/lib/trackLogout";
import { useRouter } from "next/navigation";
import GlassIconButton from "@/components/ui/GlassIconButton";
import { LiquidSleep } from "@/components/ui/LiquidGlass";
import GlassButton from "@/components/ui/GlassButton";

// Un admin "support" (accès restreint) ne voit que ce qui touche à son
// travail quotidien — tickets, forum, son propre profil. Tout le reste
// (utilisateurs, contenu, argent, sécurité...) reste réservé au super admin,
// et est de toute façon rejeté côté serveur si jamais accédé directement.
const SUPPORT_VISIBLE = new Set(["/admin/dashboard", "/admin/support", "/admin/forum", "/admin/profile"]);

export default function AdminSidebar({ adminLevel = "super" }: { adminLevel?: string }) {
  const pathname = usePathname();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  // Pastilles rouges : ce qui attend un traitement (tickets, signalements du
  // forum, erreurs du site, paiements en retard). Voir /api/admin/badge-counts.
  const [badges, setBadges] = useState<Record<string, number>>({});
  const refreshBadges = useCallback(async () => {
    try {
      const res = await fetch("/api/admin/badge-counts");
      if (res.ok) setBadges(await res.json());
    } catch {
      /* pastilles facultatives */
    }
  }, []);
  useVisiblePolling(refreshBadges, 60000, { immediate: true });
  const badgeFor: Record<string, { count: number; label: string }> = {
    "/admin/support": { count: badges.tickets ?? 0, label: "tickets ouverts" },
    "/admin/forum": { count: badges.reports ?? 0, label: "signalements à traiter" },
    "/admin/erreurs": { count: badges.errors ?? 0, label: "erreurs à traiter" },
    "/admin/subscriptions": { count: badges.pastDue ?? 0, label: "paiements en retard" },
  };

  const allMenuItems = [
    {
      name: "Tableau de bord",
      href: "/admin/dashboard",
      icon: LayoutDashboard,
    },
    { name: "Utilisateurs", href: "/admin/users", icon: Users },
    { name: "Cours", href: "/admin/courses", icon: BookOpen },
    { name: "Exercices", href: "/admin/exercises", icon: Calculator },
    { name: "Quiz", href: "/admin/quizzes", icon: Trophy },
    { name: "Corbeille", href: "/admin/trash", icon: Trash2 },
    { name: "Clavier", href: "/admin/clavier", icon: Keyboard },
    { name: "Mini-jeux", href: "/admin/minigames", icon: Gamepad2 },
    { name: "Rapports", href: "/admin/reports", icon: FileText },
    { name: "Forum", href: "/admin/forum", icon: MessageSquare },
    { name: "Emails", href: "/admin/emails", icon: Mail },
    { name: "Support", href: "/admin/support", icon: LifeBuoy },
    { name: "Abonnements", href: "/admin/subscriptions", icon: CreditCard },
    { name: "Juridique", href: "/admin/juridique", icon: Scale },
    { name: "Programmes", href: "/admin/programmes", icon: GraduationCap },
    { name: "Calendrier", href: "/admin/calendar", icon: Calendar },
    { name: "Avis clients", href: "/admin/reviews", icon: Star },
    { name: "Journal d'audit", href: "/admin/audit-log", icon: History },
    { name: "Erreurs", href: "/admin/erreurs", icon: Bug },
    { name: "Scanner IA", href: "/admin/scanner", icon: ScanSearch },
    { name: "Sécurité", href: "/admin/security", icon: ShieldCheck },
    { name: "Fonctionnalités", href: "/admin/feature-flags", icon: Flag },
    { name: "Profil", href: "/admin/profile", icon: User },
  ];

  const menuItems = adminLevel === "support"
    ? allMenuItems.filter((item) => SUPPORT_VISIBLE.has(item.href))
    : allMenuItems;

  const handleLogout = async () => {
    try { await trackLogout(); await supabase.auth.signOut(); } catch (e) { console.error(e); }
    localStorage.clear();
    router.push("/auth/connexion");
  };

  return (
    <>
      {/* Mobile Menu Button — même bouton pour ouvrir (survole le contenu,
          repli navy) et fermer (survole le bandeau "Admin Panel" du même
          bleu : sans le variant blanc ici, la croix devenait illisible
          navy-sur-navy). Décalé à droite du titre en position ouverte pour
          ne plus le recouvrir (sidebar toujours w-64, décalage fixe). */}
      <GlassIconButton
        icon={isOpen ? X : Menu}
        onClick={() => setIsOpen(!isOpen)}
        color={isOpen ? "white" : "navy"}
        aria-label={isOpen ? "Fermer le menu" : "Ouvrir le menu"}
        className={`lg:hidden fixed z-[1050] top-3 ${isOpen ? "left-[204px]" : "left-4"}`}
      />

      {/* Sidebar Overlay for Mobile */}
      {isOpen && (
        <div
          className="lg:hidden fixed inset-x-0 -inset-y-32 bg-black/50 z-[1040]"
          onClick={() => setIsOpen(false)}
        />
      )}

      {/* Sidebar Container — commence sous la navbar. `data-glass-bounds` borne
          l'effet magnétique des GlassButton internes à ce rectangle : sans ça,
          clampGlassTranslate retombe sur le viewport entier et un bouton
          fullWidth collé au bord (ex. Déconnexion) déborde visuellement dans
          le contenu principal dès que le survol l'étire. */}
      {/* Fond plein : verre teinté, sans rien à déformer derrière (voir LiquidSleep). Jamais en veille : toujours visible sur ordinateur. */}
      <LiquidSleep asleep={false}>
      <div
        data-glass-bounds
        // Un menu : ses boutons empilés ne fusionnent jamais entre eux.
        data-glass-alone
        className={`fixed left-0 w-64 bg-[var(--greek-blue)] text-white z-[1040] transform transition-transform duration-300 ease-in-out lg:translate-x-0 flex flex-col ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
        // Dépasse de l'écran en haut et en bas (mêmes marges intérieures) : sur iPhone, la page se voyait derrière l'heure et sous la barre du bas.
        style={{ top: "-8rem", bottom: "-8rem", paddingTop: "8rem", paddingBottom: "8rem" }}
      >
        {/* Header sidebar */}
        <div className="px-6 py-4 border-b border-[rgba(197,161,72,0.25)] flex-shrink-0">
          <h1 className="text-xl font-bold font-[family-name:var(--font-display)] text-[var(--greek-gold)]">
            Administration
          </h1>
        </div>

        {/* Nav items — scroll indépendant */}
        <nav className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden overscroll-contain touch-pan-y p-3 space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              pathname === item.href || pathname?.startsWith(item.href + "/");

            return (
              <GlassButton
                key={item.href}
                href={item.href}
                onClick={() => setIsOpen(false)}
                variant={isActive ? "gold" : "light"}
                size="sm"
                fullWidth
                className={`text-sm ${isActive ? "font-bold shadow-md" : ""}`}
                style={
                  isActive
                    ? { background: "var(--greek-gold)", color: "var(--greek-blue)", borderColor: "rgba(197,161,72,0.5)", position: "relative" }
                    : { background: "rgba(255,255,255,0.05)", borderColor: "rgba(255,255,255,0.08)", position: "relative" }
                }
              >
                <Icon size={18} className="flex-shrink-0" />
                <span className="truncate">{item.name}</span>
                {(badgeFor[item.href]?.count ?? 0) > 0 && (
                  // Posée à droite sans pousser le libellé : il reste centré comme les autres.
                  <span
                    className="absolute right-3 top-1/2 -translate-y-1/2 min-w-5 h-5 px-1.5 rounded-full bg-red-500 text-white text-[11px] font-bold flex items-center justify-center"
                    aria-label={`${badgeFor[item.href].count} ${badgeFor[item.href].label}`}
                  >
                    {badgeFor[item.href].count > 99 ? "99+" : badgeFor[item.href].count}
                  </span>
                )}
              </GlassButton>
            );
          })}
        </nav>

        {/* Déconnexion — collé en bas. Le variant "danger" par défaut est
            calibré pour un fond clair (opacité 0.12) : sur le navy foncé de
            la sidebar, le survol reste quasi invisible alors que les items
            du dessus (variant light/gold, opacité 0.14-0.32) pulsent bien.
            Même override manuel que fait déjà l'item actif, juste teinté
            rouge à une opacité comparable pour un vrai retour au survol. */}
        <div className="flex-shrink-0 p-3 border-t border-[rgba(197,161,72,0.25)]">
          <GlassButton
            onClick={handleLogout}
            variant="danger"
            size="sm"
            fullWidth
            style={{ background: "rgba(220,38,38,0.22)", borderColor: "rgba(220,38,38,0.4)", color: "#ff8080" }}
          >
            <LogOut size={18} className="flex-shrink-0" />
            <span>Déconnexion</span>
          </GlassButton>
        </div>
      </div>
      </LiquidSleep>
    </>
  );
}
