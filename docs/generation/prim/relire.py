"""python3 relire.py <ids…> : un chapitre écrit (src/<id>.json) en lignes courtes, pour le relire avec peu de tokens."""
import json,sys
from commun import chemin
UTILE=("title","content","text","question","paragraphs","steps","items","options","correctAnswer","answer","pairs","categoryItems","blanks","explanation","figure","fig","rows","headers")
def court(x):
    if isinstance(x,dict):
        if "kind" in x: return json.dumps(x,ensure_ascii=False,separators=(",",":"))  # figure : tout voir
        if "left" in x: return f"{x['left']} = {x['right']}"
        garde=[court(v) if k in ("content","text","title","question") else f"{k}={court(v)}" for k,v in x.items() if k in UTILE or k in ("kind","count","tone","balls","blocks","cols")]
        return " | ".join(g for g in garde if g)
    if isinstance(x,list): return "[" + " ; ".join(court(v) for v in x) + "]"
    return str(x)
for i in sys.argv[1:]:
    with open(chemin("src",f"{i}.json")) as f: d=json.load(f)
    print(f"=== {i}")
    for l in d["course"]["lessons"]:
        print(f"## {l['title']}")
        for b in l["blocks"]+l["exercises"]: print(court(b))
    # Exercices et quiz : tout en JSON serré, rien de caché (paires, catégories, droite graduée, figures).
    serre=lambda x: json.dumps(x,ensure_ascii=False,separators=(",",":"))
    for e in d["exercises"]:
        print(f"## EX {e['title']} ({e['difficulty_level']})")
        for b in e["blocks"]: print(serre(b))
    for q in d["quizzes"]:
        print(f"## QUIZ {q['title']}")
        for b in q["questions"]: print(serre(b))
