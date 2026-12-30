"use client";

import { useCallback, useRef, useState } from "react";
import { AlertTriangle } from "lucide-react";
import CheckMark from "@/components/ui/CheckMark";
import type { Notify } from "./types";

export function useToast() {
  const [toast, setToast] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const notify = useCallback<Notify>((type, text) => {
    clearTimeout(timer.current);
    setToast({ type, text });
    timer.current = setTimeout(() => setToast(null), 5000);
  }, []);
  const node = toast && (
    <div role="status" className={`fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-[2100] flex items-center gap-3 px-5 py-3 rounded-2xl shadow-xl text-sm font-semibold text-white ${toast.type === "success" ? "bg-green-600" : "bg-red-600"}`}>
      {toast.type === "success" ? <CheckMark size={18} /> : <AlertTriangle size={18} />}
      {toast.text}
    </div>
  );
  return { notify, node };
}
