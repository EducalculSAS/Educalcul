"use client";

import { useState } from "react";
import { factorizationText, isPrime, PRIME_TEST_MAX } from "@/lib/mentalMath/numbers";
import Tex, { TexText } from "./Tex";

/** « Ce nombre est-il premier ? » et sa décomposition en facteurs premiers. */
export default function PrimeTester() {
  const [value, setValue] = useState("");
  const n = Number(value);
  const valid = value !== "" && n >= 2 && n <= PRIME_TEST_MAX;

  return (
    <div className="max-w-md mx-auto text-center space-y-3">
      <label className="block">
        <input
          aria-label="Nombre entier, de 2 à un milliard"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(/\D/g, "").slice(0, 10))}
          inputMode="numeric"
          placeholder="Ce nombre est-il premier ?"
          className="w-full rounded-xl px-4 py-3 text-center text-2xl font-bold"
        />
      </label>
      <div aria-live="polite" className="min-h-[3.5rem]">
        {valid ? (
          <>
            <p className="font-bold text-lg text-[var(--greek-blue)]"><TexText>{`${n} ${isPrime(n) ? "est un nombre premier." : "n'est pas premier."}`}</TexText></p>
            {!isPrime(n) && <p className="text-gray-600 tabular-nums"><Tex>{`${n} = ${factorizationText(n)}`}</Tex></p>}
          </>
        ) : value !== "" && <p className="text-sm text-gray-500">Le nombre doit être compris entre 2 et un milliard.</p>}
      </div>
    </div>
  );
}
