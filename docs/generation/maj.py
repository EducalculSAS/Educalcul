"""python3 maj.py <ids> : après pret, transforme les SQL e*/q* (insertions) en mises à jour sur place des brouillons."""
import json,re,sys,glob
ids=json.load(open('ids.json')); e=lambda s:"'"+s.replace("'","''")+"'"
for i in sys.argv[1:]:
    c=ids[i]['course']; s=json.load(open(f'src/{i}.json'))
    for f in glob.glob(f'sql/{i}/[eq]*.sql'):
        k=int(re.search(r'(\d+)\.sql$',f)[1]); ex=f.split('/')[-1][0]=='e'
        t=open(f).read()
        if ' $edu$::text t) update ' in t: continue
        head=t[:t.rindex('$edu$::text t)')+len('$edu$::text t)')]
        tail=t[len(head):]
        m=re.search(r",\d+,(\(replace\(.*\))::jsonb from p where md5\(p\.t\)='(\w+)'",tail,re.S)
        x=s['exercises' if ex else 'quizzes'][k-1]
        sets=[f"title={e(x['title'])}",f"content_json={m[1]}::jsonb"]
        if ex: sets+=[f"description={e(x['description'])}",f"question={e(x['description'])}",f"difficulty_level={e(x['difficulty_level'])}"]
        elif x.get('description'): sets.append(f"description={e(x['description'])}")
        table='exercises' if ex else 'quizzes'
        open(f,'w').write(f"{head} update {table} x set {','.join(sets)} from p where md5(p.t)='{m[2]}' and x.course_id={c} and x.display_order={k*10} and x.status='draft' returning x.id")
