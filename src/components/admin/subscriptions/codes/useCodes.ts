"use client";

import { useState } from "react";
import { useConfirm } from "@/components/ConfirmDialog";
import { send } from "../shared";
import type { Notify, ReferralCode } from "../types";

const API = "/api/admin/referral-codes";
export type CodePayload = Partial<Omit<ReferralCode, "id" | "owner" | "referral_uses">>;

export function useCodes(initial: ReferralCode[], notify: Notify) {
  const confirm = useConfirm();
  const [codes, setCodes] = useState(initial);
  const replace = (code: ReferralCode) => setCodes((list) => list.map((c) => (c.id === code.id ? code : c)));

  const save = async (editing: ReferralCode | null, payload: CodePayload) => {
    if (editing) replace({ ...editing, ...payload });
    const { data, error } = await send<ReferralCode>(API, editing ? "PUT" : "POST", editing ? { ...payload, id: editing.id } : payload);
    if (error !== null) {
      if (editing) replace(editing);
      notify("error", error);
      return false;
    }
    // La réponse n'a ni propriétaire ni utilisations : on garde ceux connus.
    if (editing) replace({ ...editing, ...data });
    else setCodes((list) => [{ ...data, referral_uses: [] }, ...list]);
    notify("success", editing ? "Code modifié" : "Code créé");
    return true;
  };

  const remove = async (code: ReferralCode) => {
    if (!(await confirm(`Supprimer le code ${code.code} ?`))) return;
    setCodes((list) => list.filter((c) => c.id !== code.id));
    const { error } = await send(`${API}?id=${code.id}`, "DELETE");
    if (error === null) return notify("success", "Code supprimé");
    setCodes((list) => [code, ...list]);
    notify("error", error);
  };

  return { codes, save, remove, toggle: (code: ReferralCode) => save(code, { is_active: !code.is_active }) };
}

export type CodesApi = ReturnType<typeof useCodes>;
