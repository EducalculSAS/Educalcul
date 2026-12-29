"""python3 importer.py <id>… [--ecrire] : met à jour les BROUILLONS en base avec les chapitres (après pret1.py).
Se lance depuis le dossier de travail. Sans --ecrire : dit seulement ce qui différerait."""
import json, os, re, subprocess, sys

API = "https://kygsmclnwuiocqyvzrvp.supabase.co/rest/v1/"
ECRIRE = "--ecrire" in sys.argv

def rest(chemin, corps=None):
    # Aucun en-tête d'authentification : le proxy ajoute la clé.
    cmd = ["curl", "-sS", "--fail-with-body", API + chemin]
    if corps is not None:
        cmd += ["-X", "PATCH", "-H", "Content-Type: application/json", "-H", "Prefer: return=representation", "--data-binary", "@-"]
    r = subprocess.run(cmd, input=None if corps is None else json.dumps(corps), capture_output=True, text=True)
    if r.returncode:
        raise RuntimeError((r.stderr + r.stdout).strip()[:200])
    return json.loads(r.stdout)

def compile_(i, nom):
    """Contenu compilé par outil.ts, relu dans le SQL (mêmes abréviations, dans le même ordre)."""
    f = f"sql/{i}/{nom}.sql"
    if os.path.getmtime(f) < os.path.getmtime(f"src/{i}.json"):
        raise RuntimeError(f"{f} plus vieux que src : relancer pret1.py {i}")
    t = open(f).read()
    fin = t.index("$edu$::text t)")
    texte = t[t.index("$edu$") + 5:fin]
    expr = t[t.index("replace(", fin):]
    for court, long in re.findall(r",'([^']{1,3})','((?:[^']|'')*)'\)", expr[:expr.index("::jsonb")]):
        texte = texte.replace(court, long.replace("''", "'"))
    return json.loads(texte)

def patch(table, filtre, valeurs):
    if ECRIRE and not rest(f"{table}?{filtre}&select=id", valeurs):
        raise RuntimeError(f"{table} : aucune ligne écrite ({filtre})")

def chapitre(i, cours):
    src = json.load(open(f"src/{i}.json"))
    diff, absents = [], []

    filtre = f"id=eq.{cours}&status=eq.draft"
    lignes = rest(f"courses?{filtre}&select=content_json")
    n = len(src["course"]["lessons"])
    if lignes and len(lignes[0]["content_json"][0]["lessons"]) == n:
        contenu = lignes[0]["content_json"]
        for k in range(n):
            lecon = compile_(i, f"c{k + 1}")
            if contenu[0]["lessons"][k] != lecon:
                diff.append(f"c{k + 1}")
                contenu[0]["lessons"][k] = lecon
        if diff:
            patch("courses", filtre, {"content_json": contenu})
    else:
        absents.append("cours (brouillon introuvable ou nombre de leçons différent)")

    for cle, table, lettre in (("exercises", "exercises", "e"), ("quizzes", "quizzes", "q")):
        for k, x in enumerate(src[cle], 1):
            v = {"title": x["title"], "content_json": compile_(i, f"{lettre}{k}")}
            if lettre == "e":
                v.update(description=x["description"], question=x["description"], difficulty_level=x["difficulty_level"])
            elif x.get("description"):
                v["description"] = x["description"]
            filtre = f"course_id=eq.{cours}&display_order=eq.{k * 10}&status=eq.draft"
            lignes = rest(f"{table}?{filtre}&select={','.join(v)}")
            if not lignes:
                absents.append(f"{lettre}{k}")
                continue
            champs = [c for c in v if any(l[c] != v[c] for l in lignes)]
            if champs:
                diff.append(f"{lettre}{k}({','.join(champs)})")
                patch(table, filtre, v)

    etat = "écrit" if ECRIRE else "à écrire"
    msg = f"{etat} {' '.join(diff)}" if diff else "identique"
    return msg + (f" ; SANS LIGNE : {', '.join(absents)}" if absents else "")

ids = json.load(open("ids.json"))
echec = False
for i in (a for a in sys.argv[1:] if a != "--ecrire"):
    try:
        print(f"{i} : {chapitre(i, ids[i]['course'])}")
    except Exception as e:
        echec = True
        print(f"{i} : ÉCHEC {e}")
sys.exit(echec)
