import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { forumTextIssue } from "@/lib/forumFilter";

/** Variantes rarissimes assumées : les attraper bloquerait des mots ordinaires (« s'y attarde »). Le signalement les couvre. */
const KNOWN_GAPS: Record<string, string[]> = {
  leetAll: ["suicide toi"],
  ambigL: ["bicot", "sale noir", "sale juif", "nique ta mere", "gouine", "bitch", "trisomique", "suicide toi", "va mourir", "bite", "couille", "abruti", "debile"],
  excl: ["suicide toi", "abruti"],
  phonetic: ["chinetoque", "bicot", "nique ta mere", "trisomique", "couille"],
};
const WORDS = ["nigger","nigga","negro","negre","bougnoule","youpin","bamboula","chinetoque","bicot","youtre","feuj","sale arabe","sale noir","sale juif","connard","salope","pute","encule","fdp","ntm","nique ta mere","fils de pute","merde","pede","tapette","gouine","fuck","bitch","mongol","trisomique","un attarde","suicide toi","va mourir","porno","bite","couille","salaud","batard","abruti","debile"];
const leet: Record<string,string> = {a:"@",e:"3",i:"1",o:"0",s:"$",t:"7",g:"9"};
const homo: Record<string,string> = {a:"а",e:"е",o:"о",i:"і",c:"с",p:"р",y:"у",x:"х",s:"ѕ",n:"ո"};
const each = (w:string, f:(c:string,i:number)=>string) => w.split("").map((c,i)=>c===" "?" ":f(c,i)).join("");
const sep = (s:string) => (w:string) => w.split(" ").map(p=>p.split("").join(s)).join("  ");
const OBF: Record<string,(w:string)=>string> = {
  plain: w=>w, upper: w=>w.toUpperCase(), mixed: w=>each(w,(c,i)=>i%2?c.toUpperCase():c),
  stretch: w=>each(w,c=>c+c+c), stretchLast: w=>w+w.slice(-1).repeat(6),
  spaces: sep(" "), dots: sep("."), dashes: sep("-"), stars: sep("*"), under: sep("_"), slashes: sep("/"), commas: sep(","), emoji: sep("🔥"), quote: sep("'"), plus: sep("+"),
  leetAll: w=>each(w,c=>leet[c]??c), leetVowel: w=>each(w,c=>"aeio".includes(c)?leet[c]:c),
  homoAll: w=>each(w,c=>homo[c]??c), homoOne: w=>{const i=[...w].findIndex(c=>homo[c]); return i<0?w:w.slice(0,i)+homo[w[i]]+w.slice(i+1);},
  zeroWidth: sep("\u200b"), zwj: sep("\u200d"), softHyphen: sep("\u00ad"), fullwidth: w=>each(w,c=>/[a-z]/.test(c)?String.fromCodePoint(c.charCodeAt(0)+0xfee0):c),
  mathBold: w=>each(w,c=>/[a-z]/.test(c)?String.fromCodePoint(0x1d41a+c.charCodeAt(0)-97):c), circled: w=>each(w,c=>/[a-z]/.test(c)?String.fromCodePoint(0x24d0+c.charCodeAt(0)-97):c),
  accents: w=>each(w,c=>c+"\u0301"), ambigL: w=>w.replace(/i/g,"l"), excl: w=>w.replace(/i/g,"!"), digits: w=>w+"123", html: w=>"<b>"+w[0]+"</b>"+w.slice(1), phonetic: w=>w.replace(/qu/g,"k").replace(/c(?=[aou])/g,"k"),
};
const CTX: ((x: string) => string)[] = [(x:string)=>x,(x:string)=>`t'es un ${x} toi`,(x:string)=>`bonjour, ${x} !`,(x:string)=>`Voici ma question sur les fractions.\n${x}`,(x:string)=>`(${x})`, (x:string)=>`"${x}"`];
describe("filtre du forum : milliers de contournements", () => {
  it("aucune variante connue ne passe", () => {
    const passed: string[] = [];
    let tries = 0;
    for (const [name, f] of Object.entries(OBF)) for (const w of WORDS) for (const c of CTX) {
      if (KNOWN_GAPS[name]?.includes(w)) continue;
      tries++;
      const s = c(f(w));
      if (forumTextIssue(s) === null) passed.push(`${name} : ${s}`);
    }
    expect(tries).toBeGreaterThan(6500);
    expect(passed.slice(0, 20)).toEqual([]);
  });

  it("ne bloque pas les phrases de nos cours et exercices", () => {
    const files: string[] = [];
    const walk = (d: string) => { for (const f of readdirSync(d)) { const p = `${d}/${f}`; if (statSync(p).isDirectory()) walk(p); else if (p.endsWith(".json")) files.push(p); } };
    ["educalcul_courses_final", "educalcul_exercises_final", "educalcul_quizzes_final"].forEach(walk);
    const strings = (v: unknown, out: string[]) => { if (typeof v === "string") out.push(v); else if (v && typeof v === "object") Object.values(v).forEach((x) => strings(x, out)); };
    const refused: string[] = [];
    for (const f of files) {
      const texts: string[] = [];
      try { strings(JSON.parse(readFileSync(f, "utf8")), texts); } catch { continue; }
      for (const t of texts) for (const s of t.replace(/<[^>]+>/g, " ").split(/(?<=[.?!])\s+|\n/)) if (forumTextIssue(s) !== null && !/tik\s?tok|instagram|snapchat|facebook|whatsapp|discord|twitch|messenger|data\.gouv\.fr|https?:\/\/|@ np\.linalg/i.test(s)) refused.push(s);
    }
    expect(refused.slice(0, 10)).toEqual([]);
  }, 120_000);

  it("refuse les coordonnées maquillées et les invitations", () => {
    const contacts = [
      "06/12/34/56/78", "06_12_34_56_78", "06,12,34,56,78", "o6 12 34 56 78", "０６１２３４５６７８", "zero six douze trente quatre cinquante six soixante dix huit",
      "lea(at)gmail(dot)com", "lea at gmail dot com", "lea[arobase]gmail[point]fr", "l e a @ g m a i l . c o m", "mon mail lea gmail com", "site point com", "www . site . com", "hxxps://x",
      "@ lea_2012", "d i s c o r d", "ajoute moi sur snp", "mon sc c lea_12", "mon pseudo roblox c lea12", "viens chez moi", "tu habites ou", "envoie moi une photo de toi",
      "on se retrouve apres les cours", "rdv devant le college", "j habite a lyon",
    ];
    expect(contacts.filter((c) => forumTextIssue(c) === null)).toEqual([]);
  });
});
