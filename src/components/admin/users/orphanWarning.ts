export const orphanWarning = (n: number) =>
  n > 1
    ? `Ses ${n} comptes enfant ne seront pas supprimés : ils resteront sans parent.`
    : "Son compte enfant ne sera pas supprimé : il restera sans parent.";
