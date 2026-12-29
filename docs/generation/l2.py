"""Raccourcis pour écrire un chapitre. from l2 import * ; textes en r"..." (LaTeX avec un seul antislash)."""
import json,re
G="/tmp/claude-0/s/182609298333/scratchpad/gen/"
# --- Cours ---
def P(t): return {"type":"paragraph","content":t}
def NOTE(titre,*par): return {"type":"callout","variant":"note","title":titre,"paragraphs":list(par)}
def WARN(*par): return {"type":"callout","variant":"warning","title":"Attention","paragraphs":list(par)}
def STEPS(*s): return {"type":"steps","steps":[{"blocks":[P(x)]} for x in s]}
def EXEMPLE(sujet,enonce,*etapes): return [NOTE("Exemple résolu : "+sujet,enonce),STEPS(*etapes)]
def H(t): return {"type":"heading","level":3,"content":t}
def LISTE(*i): return {"type":"list","ordered":False,"items":list(i)}
def TABLE(entetes,*lignes): return {"type":"table","headers":[h or r"$\;$" for h in entetes],"rows":[list(l) for l in lignes]}
def VARIATIONS(points,valeurs,sens,fonction="f"): return {"type":"variation_table","variable":"x","function_name":fonction,"points":points,"values":valeurs,"directions":sens,"derivative_signs":["positive" if d=="up" else "negative" if d=="down" else "zero" for d in sens]}
def PYTHON(code,legende): return {"type":"algo_sandbox","language":"python","code":code.strip("\n"),"caption":legende}
def FIG(caption=None,**fig): return {"type":"edufig","fig":{**fig,**({"caption":caption} if caption else {})}}
def EX(i): return {"type":"exercise","exercise_index":i}
def MINI(q,rep,indice,expl): return {"question":q,"answer":str(rep),"hint":indice,"explanation":expl}
def LECON(titre,duree,blocs,minis=()):
    b=[]
    for x in blocs: b+=x if isinstance(x,list) else [x]
    return {"title":titre,"duration":int(re.sub(r"\D","",str(duree)) or 15),"blocks":b,"exercises":list(minis)}
def CHECK(*i): return [H("Ma check-list"),{"type":"checklist","items":list(i)}]
# --- Exercices (fig=FIG(...) possible sur TXT et sur chaque question ; aussi TABLE(...) ou VARIATIONS(...)) ---
def _q(t,c,expl,pts,fig,**k): return {"type":t,"content":c,"explanation":expl,"points":pts,**k,**({"figure":fig} if fig else {})}
def TXT(c,fig=None): return {"type":"text","content":c,**({"figure":fig} if fig else {})}
def NB(c,rep,expl,pts=2,fig=None): return _q("text_input",c,expl,pts,fig,correctAnswer=str(rep))
def QCM(c,bonne,faux,expl,pts=2,fig=None): return _q("single_choice",c,expl,pts,fig,options=[bonne,*faux],correctAnswer=bonne)
def MULTI(c,bonnes,faux,expl,pts=2,fig=None): return _q("qcm",c,expl,pts,fig,options=[*bonnes,*faux],correctAnswer=list(bonnes))
def VF(c,vrai,expl,pts=1,fig=None): return _q("true_false",c,expl,pts,fig,correctAnswer="Vrai" if vrai else "Faux")
def TROUS(c,reps,expl,pts=2,fig=None): return _q("fill_in_the_blank",c,expl,pts,fig,blanks=[str(r) for r in reps])
def RELIER(c,paires,expl,pts=3,fig=None): return _q("matching",c,expl,pts,fig,pairs=[{"left":a,"right":b} for a,b in paires])
def ORDRE(c,items,expl,pts=2,fig=None): return _q("ordering",c,expl,pts,fig,items=list(items))
def TRIER(c,cat,expl,pts=2,fig=None): return _q("categorize",c,expl,pts,fig,categories=list(cat),categoryItems=[{"text":t,"category":k} for k,l in cat.items() for t in l])
def ERREUR(c,etapes,rang_faux,expl,pts=2,fig=None): return _q("click_error",c,expl,pts,fig,steps=list(etapes),correctAnswer=str(rang_faux-1))
def DROITE(c,mn,mx,pas,rep,expl,pts=2): return _q("number_line_point",c,expl,pts,None,numberLineMin=mn,numberLineMax=mx,numberLineStep=pas,correctAnswer=str(rep))
def EXO(titre,desc,niveau,*blocs): return {"title":titre,"description":desc,"difficulty_level":niveau,"blocks":list(blocs)}
# --- Quiz ---
def QQ(t,bonne,faux,expl,fig=None): return {"type":"single_choice","text":t,"options":[bonne,*faux],"correctAnswer":bonne,"explanation":expl,**({"figure":fig} if fig else {})}
def QVF(t,vrai,expl,fig=None): return {"type":"true_false","text":t,"correctAnswer":"Vrai" if vrai else "Faux","explanation":expl,**({"figure":fig} if fig else {})}
def QUIZ(titre,desc,*q): return {"title":titre,"description":desc,"questions":list(q)}
def ECRIRE(id,description,difficulte,lecons,exercices,quiz):
    json.dump({"course":{"description":description,"difficulty_level":difficulte,"lessons":lecons},"exercises":exercices,"quizzes":quiz},open(f"{G}src/{id}.json","w"),ensure_ascii=False)
