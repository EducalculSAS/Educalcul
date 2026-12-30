"""python3 publier.py <id> [--essai] : contrôle ch_<id>.py puis INSÈRE en brouillon. Ne modifie ni ne supprime rien ; relançable."""
import json,os,subprocess,sys,urllib.parse
from commun import ICI,TRAVAIL,chemin,get,post
args=[a for a in sys.argv[1:] if a!="--essai"]; essai="--essai" in sys.argv
if len(args)!=1: sys.exit(__doc__)
i=args[0]
def lancer(*cmd,**k):
    if subprocess.run(cmd,**k).returncode: sys.exit(1)
if not os.path.exists(chemin("ids.json")): lancer(sys.executable,"-B",os.path.join(ICI,"init.py"))
with open(chemin("ids.json")) as f: ids=json.load(f)
if i not in ids: sys.exit("chapitre inconnu (voir chapitres.txt)")
c=ids[i]
lancer("node",os.path.join(ICI,"build.mjs"),TRAVAIL)
lancer(sys.executable,"-B",chemin(f"ch_{i}.py"),env={**os.environ,"PYTHONPATH":ICI})
lancer("node",chemin("verif.mjs"),TRAVAIL,i)
with open(chemin("out",f"{i}.json")) as f: neuf=json.load(f)
with open(chemin("src",f"{i}.json")) as f: src=json.load(f)["course"]
niveau=c["level"]
cours=get(f"courses?select=id&level=eq.{niveau}&title=eq.{urllib.parse.quote(c['chapter'])}")
cid=cours[0]["id"] if cours else None
deja={t:({r["title"] for r in get(f"{t}?select=title&course_id=eq.{cid}")} if cid else set()) for t in ("exercises","quizzes")}
if len(deja["exercises"])>=8 and len(deja["quizzes"])>=2: sys.exit(print(f"{i} : déjà écrit (cours {cid}), ignoré"))
manque={t:[(k,x) for k,x in enumerate(neuf[t]) if x["title"] not in deja[t]] for t in deja}
for t,maxi in (("exercises",8),("quizzes",2)):
    if len(deja[t])+len(manque[t])>maxi: sys.exit(f"{i} : cours {cid} partiellement écrit et les titres ont changé ({t}) : remettre les anciens titres")
if essai: sys.exit(print(f"à blanc : cours {'existant '+str(cid) if cid else 'à créer'}, {len(manque['exercises'])} exercices, {len(manque['quizzes'])} quiz"))
if not cid:
    cid=post("courses",{"title":c["chapter"],"description":src["description"],"subject":c["theme"],"level":niveau,"folder_id":c["course_folder"],"difficulty_level":src["difficulty_level"],
        "status":"draft","is_published":False,"estimated_time":{"cp":20,"ce1":25,"ce2":30,"cm1":40,"cm2":45}[niveau],"chapter_order":c["ordre"],"content_json":neuf["course"]})
for t,dossier in (("exercises",c["ex_folder"]),("quizzes",c["qz_folder"])):
    for k,x in manque[t]:
        r={"type":"standard","level":niveau,"title":x["title"],"course_id":cid,"folder_id":dossier,"status":"draft","grading_type":"auto","max_attempts":3,"ai_generated":False,
           "display_order":c["ordre"]*100+(k+1)*10,"content_json":x["content_json"]}
        if t=="exercises":
            m={"easy":10,"medium":15,"hard":20}[x["difficulty_level"]]
            r.update(question=x["description"],description=x["description"],is_published=False,points_reward=10,estimated_time=m,time_limit=m,difficulty_level=x["difficulty_level"])
        else: r.update(description=x.get("description") or x["title"],estimated_time=10,time_limit_minutes=10,difficulty_level="medium")
        post(t,r)
print(f"{i} : cours {cid}, +{len(manque['exercises'])} exercices, +{len(manque['quizzes'])} quiz (brouillon)")
