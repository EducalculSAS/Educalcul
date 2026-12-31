import type { User } from "./types";

const ROLE_FR: Record<string, string> = { parent: "Parent", child: "Élève", admin: "Admin" };
const STATUS_FR: Record<string, string> = { active: "Actif", inactive: "Inactif", pending: "En attente" };
const roleFr = (r: string) => ROLE_FR[r] ?? r;
const statusFr = (s: string) => STATUS_FR[s] ?? s;

export interface LoginEvent {
  id: number;
  logged_at: string;
  ip?: string;
  city?: string;
  country?: string;
  device_type?: string;
  user_agent?: string;
  latitude?: number;
  longitude?: number;
  logged_out_at?: string;
  logout_ip?: string;
  logout_city?: string;
  logout_country?: string;
}

export async function fetchLoginHistory(userId: string): Promise<LoginEvent[]> {
  try {
    const r = await fetch(`/api/admin/user-login-history?user_id=${userId}`);
    if (!r.ok) return [];
    return await r.json();
  } catch { return []; }
}

function buildCSV(users: User[], loginHistory?: LoginEvent[]): string {
  const q = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const d = (v: string | null | undefined) => v ? new Date(v).toLocaleString("fr-FR", { timeZone: "Europe/Paris" }) : "";

  if (users.length === 1 && loginHistory) {
    // Fiche détaillée d'un seul utilisateur avec historique complet
    const u = users[0];
    const summaryHeaders = ["ID", "Prénom", "Nom", "Email", "Rôle", "Statut", "Niveau", "Dernière activité", "Inscription", "Connexions totales"];
    const summaryRow = [u.id, u.first_name, u.last_name, u.email, roleFr(u.role), statusFr(u.status), u.grade_level || "", d(u.last_active_at), d(u.created_at), loginHistory.length];

    const separator = [""];
    const historyTitle = ["=== HISTORIQUE DES CONNEXIONS ==="];
    const histHeaders = ["N°", "Date & heure", "IP", "Ville", "Pays", "Type d'appareil", "User Agent", "Latitude", "Longitude"];
    const histRows = loginHistory.map((h, i) => [
      i + 1, d(h.logged_at), h.ip || "", h.city || "", h.country || "",
      h.device_type || "", h.user_agent || "",
      h.latitude?.toFixed(5) || "", h.longitude?.toFixed(5) || "",
    ]);

    return "﻿" + [summaryHeaders, summaryRow, separator, historyTitle, histHeaders, ...histRows]
      .map(r => r.map(q).join(";")).join("\r\n");
  }

  // Export liste multi-users
  const headers = ["ID", "Prénom", "Nom", "Email", "Rôle", "Statut", "Niveau", "Ville", "Pays", "IP", "IP déconnexion", "Dernière activité", "Inscription", "Localisation (IP)"];
  const rows = users.map(u => [
    u.id, u.first_name, u.last_name, u.email, roleFr(u.role), statusFr(u.status),
    u.grade_level || "", u.last_login_city || "", u.last_login_country || "",
    u.last_login_ip || "", u.last_logout_ip || "", d(u.last_active_at), d(u.created_at),
    u.latitude && u.longitude ? `${u.latitude?.toFixed(5)}, ${u.longitude?.toFixed(5)}` : "",
  ]);
  return "﻿" + [headers, ...rows].map(r => r.map(q).join(";")).join("\r\n");
}

export function downloadCSV(users: User[], filename: string, loginHistory?: LoginEvent[]) {
  const blob = new Blob([buildCSV(users, loginHistory)], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = filename; a.click();
  URL.revokeObjectURL(url);
}

// Échappe toute valeur avant interpolation HTML : ces données (nom, ville,
// pays...) sont saisies par des utilisateurs non-admin et sont injectées via
// document.write dans une fenêtre de même origine que l'admin — sans
// échappement, un utilisateur pourrait exécuter du script dans ce contexte.
function esc(v: unknown): string {
  if (v === null || v === undefined) return "";
  return String(v).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[c] as string));
}

function buildPDF(users: User[], title: string, loginHistory?: LoginEvent[]): string {
  const NAVY = "#1a3a5c", GOLD = "#c5a148";
  const d = (v: string | null | undefined) => v ? esc(new Date(v).toLocaleString("fr-FR", { timeZone: "Europe/Paris" })) : "-";
  const single = users.length === 1;
  const u = users[0];

  const historySection = single && loginHistory && loginHistory.length > 0 ? `
    <div class="bar"></div>
    <h2 class="section-title">Historique des connexions (${loginHistory.length})</h2>
    <table class="main-table">
      <thead><tr>
        <th>#</th><th>Date & heure</th><th>IP</th><th>Ville</th><th>Pays</th><th>Appareil</th><th>GPS</th>
      </tr></thead>
      <tbody>
        ${loginHistory.map((h, i) => `<tr>
          <td style="color:#888">${loginHistory.length - i}</td>
          <td>${d(h.logged_at)}</td>
          <td style="font-family:monospace;font-size:10px">${esc(h.ip) || "-"}</td>
          <td>${esc(h.city) || "-"}</td>
          <td>${esc(h.country) || "-"}</td>
          <td>${esc(h.device_type) || "-"}</td>
          <td style="font-size:10px">${h.latitude ? `${h.latitude.toFixed(4)}, ${h.longitude?.toFixed(4)}` : "-"}</td>
        </tr>`).join("")}
      </tbody>
    </table>` : single && loginHistory?.length === 0 ? `
    <div class="bar"></div>
    <p style="color:#aaa;font-size:11px;text-align:center;padding:12px">Aucun historique de connexion enregistré</p>` : "";

  const tableRows = single ? `
    <table class="info-table">
      ${[
        ["ID interne", u.id],
        ["Email", u.email],
        ["Rôle", roleFr(u.role)],
        ["Statut", statusFr(u.status)],
        ["Niveau", u.grade_level || "-"],
        ["Dernière ville connue", u.last_login_city || "-"],
        ["Dernier pays connu", u.last_login_country || "-"],
        ["Dernière IP connue", u.last_login_ip || "-"],
        ["IP déconnexion", u.last_logout_ip || "-"],
        ["Dernière activité", d(u.last_active_at)],
        ["Inscription", d(u.created_at)],
        ["Total connexions", loginHistory ? String(loginHistory.length) : "-"],
        ["Localisation (IP)", u.latitude && u.longitude ? `${u.latitude?.toFixed(5)}, ${u.longitude?.toFixed(5)}` : "-"],
      ].map(([k, v]) => `<tr><td class="label">${esc(k)}</td><td class="value">${esc(v) || "-"}</td></tr>`).join("")}
    </table>
    ${historySection}` : `
    <table class="main-table">
      <thead><tr>
        <th>Nom</th><th>Email</th><th>Rôle</th><th>Statut</th><th>Ville</th><th>Inscription</th>
      </tr></thead>
      <tbody>
        ${users.map(u => `<tr>
          <td>${esc(u.first_name)} ${esc(u.last_name)}</td>
          <td>${esc(u.email)}</td>
          <td>${esc(roleFr(u.role))}</td>
          <td>${esc(statusFr(u.status))}</td>
          <td>${esc(u.last_login_city) || "-"}</td>
          <td>${d(u.created_at)}</td>
        </tr>`).join("")}
      </tbody>
    </table>`;

  return `<!DOCTYPE html><html lang="fr"><head><meta charset="UTF-8"/>
  <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Inter:wght@300;400;500;600&display=swap" rel="stylesheet"/>
  <style>
    *{margin:0;padding:0;box-sizing:border-box}
    body{font-family:'Inter',sans-serif;font-size:12px;color:#222;background:#fff}
    .page{max-width:900px;margin:0 auto;padding:24px}
    .header{background:${NAVY};color:#fff;padding:24px 32px;border-radius:10px;margin-bottom:20px;display:flex;align-items:center;gap:16px}
    .header img{height:40px;width:auto;flex-shrink:0}
    .brand{font-family:'Cinzel',serif;font-size:10px;color:${GOLD};letter-spacing:5px;text-transform:uppercase;margin-bottom:4px}
    .header-title{font-family:'Cinzel',serif;font-size:20px;font-weight:700}
    .header-sub{color:rgba(255,255,255,0.6);font-size:11px;margin-top:3px}
    .section-title{font-family:'Cinzel',serif;font-size:13px;font-weight:600;color:${NAVY};margin-bottom:10px;letter-spacing:.05em}
    .info-table{width:100%;border-collapse:collapse;background:#fafaf8;border:1px solid rgba(197,161,72,0.2);border-radius:8px;overflow:hidden;margin-bottom:6px}
    .info-table tr:not(:last-child) td{border-bottom:1px solid rgba(197,161,72,0.1)}
    .info-table td{padding:7px 14px;vertical-align:top}
    .info-table td.label{color:#888;width:38%;font-weight:500}
    .info-table td.value{font-weight:500;color:#222}
    .main-table{width:100%;border-collapse:collapse;font-size:11px}
    .main-table thead tr{background:${NAVY};color:#fff}
    .main-table th{padding:8px 10px;text-align:left;font-family:'Cinzel',serif;font-size:9px;letter-spacing:.08em;font-weight:600}
    .main-table tbody tr:nth-child(even){background:#f8f6f0}
    .main-table td{padding:6px 10px;border-bottom:1px solid rgba(197,161,72,0.08)}
    .bar{height:2px;background:linear-gradient(90deg,${NAVY},${GOLD},${NAVY});margin:16px 0}
    .footer{text-align:center;color:#aaa;font-size:10px;margin-top:20px;padding-top:14px;border-top:1px solid rgba(197,161,72,0.2)}
    .footer strong{font-family:'Cinzel',serif;color:${GOLD};font-size:12px;display:block;margin-bottom:3px}
    @media print{body{-webkit-print-color-adjust:exact;print-color-adjust:exact}.main-table{page-break-inside:auto}tr{page-break-inside:avoid}}
  </style></head><body>
  <div class="page">
    <div class="header">
      <img src="/logo.png" alt="Educalcul"/>
      <div>
        <div class="brand">EDUCALCUL</div>
        <div class="header-title">${esc(title)}</div>
        <div class="header-sub">${single ? `${esc(u.first_name)} ${esc(u.last_name)} : ${esc(u.email)}` : `${users.length} utilisateurs : ${new Date().toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}`}</div>
      </div>
    </div>
    <div class="bar"></div>
    ${tableRows}
    <div class="footer">
      <strong>EDUCALCUL</strong>
      Généré le ${new Date().toLocaleString("fr-FR", { timeZone: "Europe/Paris" })} : Usage interne confidentiel
    </div>
  </div>
</body></html>`;
}

export function openPDF(users: User[], title: string, loginHistory?: LoginEvent[]) {
  const win = window.open("", "_blank");
  if (!win) return;
  win.document.write(buildPDF(users, title, loginHistory));
  win.document.close();
  win.onload = () => { win.focus(); win.print(); };
}
