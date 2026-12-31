import "server-only";
import { supabaseAdmin } from "@/lib/supabaseClient";
import { mustSucceed } from "@/lib/mustSucceed";
import { getPayerPlan } from "@/lib/access/plan";
import { computeSeats, seatChoiceError, type SeatInput, type Seats } from "@/lib/access/childSeats";

export interface SeatChild { id: number; firstName: string }
export interface FamilySeats extends Seats { max: number; paid: boolean; planName: string; children: SeatChild[]; kept: number[] }

/** null : au plus un enfant, donc rien à bloquer (toute formule en comprend au moins un). */
async function load(parentId: number): Promise<{ input: SeatInput; planName: string; children: SeatChild[] } | null> {
  const { data: children } = await mustSucceed(
    supabaseAdmin.from("users").select("id, first_name").eq("parent_id", parentId).eq("role", "child").order("id"),
  );
  if (!children || children.length <= 1) return null;
  const { data: parent } = await mustSucceed(
    supabaseAdmin.from("users").select("auth_id, kept_child_ids, kept_children_locked").eq("id", parentId).maybeSingle(),
  );
  if (!parent?.auth_id) return null;
  const plan = await getPayerPlan(parent.auth_id);
  const input: SeatInput = {
    childIds: children.map((c) => c.id),
    max: plan.rules.max_children,
    paid: plan.isPaid,
    kept: parent.kept_child_ids ?? [],
    locked: parent.kept_children_locked,
  };
  // La formule comprend de nouveau tout le monde (retour au Family) : un prochain passage redemandera le choix.
  if (parent.kept_child_ids && (input.max < 0 || input.childIds.length <= input.max)) {
    await mustSucceed(supabaseAdmin.from("users").update({ kept_child_ids: null, kept_children_locked: false }).eq("id", parentId));
  }
  return { input, planName: plan.planName, children: children.map((c) => ({ id: c.id, firstName: c.first_name ?? "" })) };
}

export async function getFamilySeats(parentId: number): Promise<FamilySeats | null> {
  const family = await load(parentId);
  if (!family) return null;
  const { input, planName, children } = family;
  return { ...computeSeats(input), max: input.max, paid: input.paid, planName, children, kept: input.kept };
}

export async function isChildBlocked(childId: number, parentId: number): Promise<boolean> {
  const family = await load(parentId);
  return !!family && computeSeats(family.input).blocked.includes(childId);
}

export async function saveSeatChoice(parentId: number, choice: number[]): Promise<string | null> {
  const family = await load(parentId);
  if (!family) return "Aucun choix à faire.";
  const error = seatChoiceError(family.input, choice);
  if (error) return error;
  await mustSucceed(
    supabaseAdmin.from("users").update({ kept_child_ids: choice, kept_children_locked: family.input.paid || family.input.locked }).eq("id", parentId),
  );
  return null;
}
