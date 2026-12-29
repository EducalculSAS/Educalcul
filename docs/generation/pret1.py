"""python3 pret1.py <ids> : chapitres relus -> régénère, contrôle, écrit les SQL et affiche la requête « coquille »."""
import re,subprocess,sys
def run(*a):
    r=subprocess.run(a,capture_output=True,text=True)
    return r.returncode,(r.stdout+r.stderr).strip()
ids=sys.argv[1:];ko=[];avis=[]
for i in ids:
    code,o=run('python3','ch'+{'t':'T','x':'X'}.get(i[0],i[0])+'_'+i+'.py')
    if code: ko.append(f'{i} script : {o.splitlines()[-1][:150]}');continue
    code,o=run('node','outil.mjs','sql',i)
    if code: l=o.splitlines();ko.append(f'{i} : {l[0]} {" ".join(l[1:3])[:160]}');continue
    _,o=run('python3','texte2.py',i)
    if not o.endswith(' 0 erreurs'): ko.append(f'{i} programme en erreur (voir lu2/{i}.txt)')
    _,o=run('python3','nu.py',i)
    if o: ko.append(f'{i} LaTeX hors formule ({len(o.splitlines())}) : python3 nu.py {i}')
    _,o=run('python3','expl.py',i)
    n=int(re.search(r' (\d+)',o)[1])
    if n: avis.append(f'{i}={n}')
if ko: print('\n'.join(ko[:10]));sys.exit(1)
code,o=run('python3','coquille.py',*ids)
if code: print(o.splitlines()[-1][:200]);sys.exit(1)
print(f'OK {len(ids)} : SQL dans sql/<id>/. Explications à vérifier (fausses alertes possibles) : {" ".join(avis) or "aucune"}')
print('Requête coquille (à exécuter AVANT l\'enregistrement) :')
print(o)
