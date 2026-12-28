import { describe, expect, it } from "vitest";
import { getIpGeo, positionColumns } from "@/lib/ipGeo";

const geoOf = (headers: Record<string, string>) => getIpGeo({ headers: new Headers(headers) });

describe("position d'une connexion", () => {
  it("lit la ville et les coordonnées de l'hébergeur", () => {
    const geo = geoOf({
      "x-vercel-ip-city": "Saint-%C3%89tienne", "x-vercel-ip-country": "FR",
      "x-vercel-ip-latitude": "45.43", "x-vercel-ip-longitude": "4.39",
    });
    expect(positionColumns(geo)).toEqual({ last_login_city: "Saint-Étienne", last_login_country: "France", latitude: 45.43, longitude: 4.39 });
  });

  it("ville sans coordonnées : les anciennes sont effacées, pas gardées", () => {
    expect(positionColumns(geoOf({ "x-vercel-ip-city": "Lyon", "x-vercel-ip-country": "FR" }))).toMatchObject({ last_login_city: "Lyon", latitude: null, longitude: null });
  });

  it("position inconnue : rien n'est écrit", () => {
    expect(positionColumns(geoOf({}))).toEqual({});
  });
});
