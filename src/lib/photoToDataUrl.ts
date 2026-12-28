const MAX_SIDE = 2000;
/** L'hébergeur refuse les envois de plus de 4,5 Mo. */
const MAX_CHARS = 4_200_000;

/** Réduit une photo dans le navigateur et la renvoie en JPEG, assez nette pour lire les exposants et les virgules. */
export async function photoToDataUrl(file: Blob): Promise<string> {
  const bitmap = await createImageBitmap(file).catch(() => {
    throw new Error("Image illisible : utilise une photo JPEG, PNG ou WebP.");
  });
  const ratio = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * ratio);
  canvas.height = Math.round(bitmap.height * ratio);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Image illisible.");
  ctx.fillStyle = "#fff"; // Un PNG transparent deviendrait noir en JPEG.
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const sharp = canvas.toDataURL("image/jpeg", 0.92);
  return sharp.length <= MAX_CHARS ? sharp : canvas.toDataURL("image/jpeg", 0.75);
}
