"""Crée les dossiers de thèmes (cours, exercices, quiz) du primaire et écrit ids.json. Relançable : un dossier de même nom est réutilisé."""
import json
from commun import NIVEAUX,PROGRAMMES,chemin,get,post
ICONES={"Nombres":"123","Résolution":"puzzle","Grandeurs":"ruler","Espace":"shapes","Données":"table","Pensée":"puzzle"}
TABLES={"course_folder":"course_folders","ex_folder":"exercise_folders","qz_folder":"quiz_folders"}
ids={}
for n in NIVEAUX:
    with open(f"{PROGRAMMES}/math_program_{n}.json") as f: themes=json.load(f)["Thèmes"]
    dossiers={}
    for cle,table in TABLES.items():
        racine=get(f"{table}?parent_id=is.null&is_system=is.true&grade_level=eq.{n}&select=id,color")
        if len(racine)!=1: raise SystemExit(f"{table} {n} : dossier racine introuvable")
        racine=racine[0]
        deja={f["name"]:f["id"] for f in get(f"{table}?parent_id=eq.{racine['id']}&select=id,name")}
        for k,nom in enumerate(themes):
            if nom not in deja:
                r={"name":nom,"parent_id":racine["id"],"grade_level":n,"color":racine["color"],"icon":ICONES[nom.split()[0]],"display_order":(k+1)*10,"status":"draft","is_system":False}
                if table!="quiz_folders": r["is_public"]=False
                deja[nom]=post(table,r); print("créé",table,n,nom,deja[nom])
            dossiers[cle,nom]=deja[nom]
    num=0
    for nom,v in themes.items():
        for k,(chapitre,o) in enumerate(v["Chapitres"].items()):
            num+=1
            ids[f"{n}-{num:02}"]={"level":n,"theme":nom,"chapter":chapitre,"objectifs":o["Objectifs d'apprentissage"],"ordre":(k+1)*10,**{c:dossiers[c,nom] for c in TABLES}}
with open(chemin("ids.json"),"w") as f: json.dump(ids,f,ensure_ascii=False,indent=1)
with open(chemin("chapitres.txt"),"w") as f:
    for i,c in ids.items(): f.write(f"{i} | {c['theme']} | {c['chapter']} | {' ; '.join(c['objectifs'])}\n")
print(len(ids),"chapitres, liste dans",chemin("chapitres.txt"))
