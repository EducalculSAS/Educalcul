"""Chemins et accès à la base, partagés par init.py, publier.py et prim.py. Aucune clé ici : le proxy de l'environnement l'ajoute."""
import json,os,subprocess
ICI=os.path.dirname(os.path.abspath(__file__))
RACINE=os.path.dirname(os.path.dirname(os.path.dirname(ICI)))
# Chapitres, contenus compilés et ids.json : hors du dépôt, qui est public.
TRAVAIL=os.path.abspath(os.environ.get("PRIM_TRAVAIL") or os.path.join(RACINE,"..","prim-travail"))
for d in ("src","out"): os.makedirs(os.path.join(TRAVAIL,d),exist_ok=True)
API=os.environ.get("SUPABASE_REST") or "https://kygsmclnwuiocqyvzrvp.supabase.co/rest/v1/"
PROGRAMMES=os.path.join(ICI,"..","programmes")
NIVEAUX=["cp","ce1","ce2","cm1","cm2"]
def chemin(*p): return os.path.join(TRAVAIL,*p)
# Si le secret réseau n'ajoute que Authorization : la clé publique du site (anon) suffit comme apikey.
CLE=["-H","apikey: "+os.environ["SUPABASE_APIKEY"]] if os.environ.get("SUPABASE_APIKEY") else []
def _curl(args,corps=None):
    r=subprocess.run(["curl","-sS","--fail-with-body","-m","60",*CLE,*args],input=corps,capture_output=True,text=True)
    if r.returncode: raise SystemExit(f"ECHEC base : {r.stdout} {r.stderr}")
    return json.loads(r.stdout)
def get(q): return _curl([API+q])
def post(table,row):
    return _curl(["-H","Content-Type: application/json","-H","Prefer: return=representation","--data-binary","@-",API+table],json.dumps(row))[0]["id"]
