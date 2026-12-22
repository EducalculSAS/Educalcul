import type { InputHTMLAttributes } from "react";

/** Bouton radio « verre » : un vrai `<input type="radio">` (clavier, formulaires, `<label>` cliquable), dessiné en CSS (voir `.glass-radio`). */
export default function GlassRadio({ className = "", ...props }: Omit<InputHTMLAttributes<HTMLInputElement>, "type">) {
  return <input type="radio" className={`glass-radio ${className}`} {...props} />;
}
