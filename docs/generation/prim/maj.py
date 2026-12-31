"""python3 maj.py <ids…> : reporte en base les corrections de ch_<id>.py sur les BROUILLONS déjà publiés (jamais le reste)."""
import json,os,subprocess,sys,urllib.parse
from commun import ICI,TRAVAIL,API,_curl,chemin,get
def patch(table,i,row):
    return len(_curl(["-X","PATCH","-H","Content-Type: application/json","-H","Prefer: return=representation","--data-binary","@-",f"{API}{table}?id=eq.{i}&status=eq.draft&select=id"],json.dumps(row)))
def lancer(*cmd,**k):
    if subprocess.run(cmd,stdout=subprocess.DEVNULL,**k).returncode: sys.exit(f"ECHEC {cmd[-1]}")
with open(chemin("ids.json")) as f: ids=json.load(f)
lancer("node",os.path.join(ICI,"build.mjs"),TRAVAIL)
for i in sys.argv[1:]:
    c=ids[i]
    lancer(sys.executable,"-B",chemin(f"ch_{i}.py"),env={**os.environ,"PYTHONPATH":ICI})
    lancer("node",chemin("verif.mjs"),TRAVAIL,i)
    with open(chemin("out",f"{i}.json")) as f: neuf=json.load(f)
    with open(chemin("src",f"{i}.json")) as f: src=json.load(f)["course"]
    [cours]=get(f"courses?select=id&level=eq.{c['level']}&title=eq.{urllib.parse.quote(c['chapter'])}")
    n=patch("courses",cours["id"],{"content_json":neuf["course"],"description":src["description"]})
    for table in ("exercises","quizzes"):
        lignes={r["display_order"]:r["id"] for r in get(f"{table}?select=id,display_order&course_id=eq.{cours['id']}")}
        for k,x in enumerate(neuf[table]):
            row={"title":x["title"],"content_json":x["content_json"],"description":x.get("description") or x["title"]}
            if table=="exercises": row["question"]=row["description"]
            n+=patch(table,lignes[c["ordre"]*100+(k+1)*10],row)
    print(f"{i} : {n}/11 mis à jour")
