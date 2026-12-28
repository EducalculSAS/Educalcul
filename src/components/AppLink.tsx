"use client";

import NextLink from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSyncExternalStore, type ComponentProps } from "react";
import { isPrivatePath } from "@/lib/privatePath";

type NextLinkProps = ComponentProps<typeof NextLink>;
type FullPrefetch = Parameters<ReturnType<typeof useRouter>["prefetch"]>[1];

const never = () => () => {};
/** Souris ou pavé tactile : le survol laisse le temps de précharger. */
const useHover = () => useSyncExternalStore(never, () => window.matchMedia("(hover: hover)").matches, () => true);

/**
 * Lien du site. Pages publiques : préchargées dès que le lien est visible (fichiers statiques, rien à calculer).
 * Espaces connectés : la page ENTIÈRE est préchargée quand le pointeur survole le lien, que le doigt le touche ou que
 * le clavier s'y arrête. Avec une souris, jamais à l'affichage : un menu de 16 liens réveillait 32 fois le serveur à
 * chaque page. Au doigt, il n'y a que 80 ms entre l'appui et le clic : la structure des liens visibles est lue d'avance.
 * `intent={false}` : aucun préchargement au survol (lien externe).
 */
export default function AppLink({ intent = true, onPointerEnter, onTouchStart, onFocus, ...props }: NextLinkProps & { intent?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();
  const hover = useHover();
  const href = typeof props.href === "string" ? props.href : null;
  const onDemand = isPrivatePath(pathname) || (href !== null && isPrivatePath(href));
  if (!onDemand || props.prefetch !== undefined) {
    return <NextLink {...props} onPointerEnter={onPointerEnter} onTouchStart={onTouchStart} onFocus={onFocus} />;
  }

  const warm = () => {
    if (intent && href?.startsWith("/")) router.prefetch(href, { kind: "full" } as unknown as FullPrefetch);
  };
  return (
    <NextLink
      {...props}
      prefetch={hover ? false : undefined}
      onPointerEnter={(e) => { onPointerEnter?.(e); warm(); }}
      onTouchStart={(e) => { onTouchStart?.(e); warm(); }}
      onFocus={(e) => { onFocus?.(e); warm(); }}
    />
  );
}
