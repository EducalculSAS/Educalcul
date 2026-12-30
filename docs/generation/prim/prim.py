"""Raccourcis du primaire : from prim import * (tout ../l2.py, plus QM et QN pour les quiz, BALLES et CASES pour compter)."""
import json,os,sys
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from l2 import *
from commun import chemin
def QM(t,bonnes,fausses,expl,fig=None): return {"type":"multiple_choice","text":t,"options":[*bonnes,*fausses],"correctAnswer":list(bonnes),"explanation":expl,**({"figure":fig} if fig else {})}
def QN(t,rep,expl,fig=None): return {"type":"text_input","text":t,"correctAnswer":str(rep),"explanation":expl,**({"figure":fig} if fig else {})}
def BALLES(*groupes,caption=None): return FIG(caption,kind="urn",legend=False,balls=[{"tone":t,"count":n} for t,n in groupes])
def CASES(rows,cols,count,caption=None,tone="blue"): return FIG(caption,kind="gridpaint",rows=rows,cols=cols,count=count,tone=tone)
def ECRIRE(id,description,difficulte,lecons,exercices,quiz):
    with open(chemin("src",f"{id}.json"),"w") as f:
        json.dump({"course":{"description":description,"difficulty_level":difficulte,"lessons":lecons},"exercises":exercices,"quizzes":quiz},f,ensure_ascii=False)
