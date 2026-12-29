"""Terminale expertes : from lx import * (tout l2, plus plan complexe, graphes et matrices)."""
from math import hypot
from l2 import *

def MAT(*lignes):
    """MAT([1,2],[3,4]) -> LaTeX sans les $ : r"$A = " + MAT(...) + "$"."""
    return r"\begin{pmatrix} " + r" \\ ".join(" & ".join(str(x) for x in l) for l in lignes) + r" \end{pmatrix}"

def PLAN(legende, points={}, fleches=(), segments=(), cercle=None, R=4):
    """Plan complexe orthonormé. points={"A":(2,1)} ; fleches, segments=[((x,y),(x,y))] ; cercle=rayon centré en O."""
    s = [{"from": list(a), "to": list(b), "arrow": True} for a, b in fleches] + [{"from": list(a), "to": list(b), "dashed": True} for a, b in segments]
    c = [{"expr": f"{g}sqrt({cercle*cercle}-x^2)", "domain": [-cercle, cercle], "dashed": True, "tone": "gray"} for g in ("", "-")] if cercle else []
    return FIG(legende, kind="graph", x=[-R, R], y=[-round(R/1.43, 2), round(R/1.43, 2)], xStep=1, yStep=1, xLabel="Re", yLabel="Im",
               points=[{"x": x, "y": y, "name": n} for n, (x, y) in points.items()], segments=s, curves=c)

def GRAPHE(legende, sommets, aretes, oriente=False):
    """sommets={"A":(0,0)} (écartés d'environ 4) ; aretes=[("A","B"), ("A","B","0,3")] ; oriente=True : flèches, boucle ("A","A","0,7")."""
    pts = dict(sommets); items = []; R = 0.55
    cx = sum(x for x, _ in sommets.values()) / len(sommets); cy = sum(y for _, y in sommets.values()) / len(sommets)
    paires = {(a[0], a[1]) for a in aretes}
    for k, (a, b, *p) in enumerate(aretes):
        x, y = sommets[a]
        if not oriente:
            items.append({"type": "segment", "from": a, "to": b, **({"label": p[0]} if p else {})}); continue
        if a == b:
            d = hypot(x - cx, y - cy) or 1; u, v = ((x - cx) / d, (y - cy) / d) if hypot(x - cx, y - cy) else (0, 1)
            pts[f"o{k}"] = (x + u * (R + 0.55), y + v * (R + 0.55))
            items.append({"type": "circle", "center": f"o{k}", "radius": 0.65})
            if p: items.append({"type": "text", "at": f"o{k}", "text": p[0]})
            continue
        X, Y = sommets[b]; d = hypot(X - x, Y - y); u, v = (X - x) / d, (Y - y) / d
        g = 0.3 if (b, a) in paires else 0
        m = R + 0.08 if not g else (R * R - g * g) ** 0.5 + 0.1
        pts[f"p{k}"] = (x + u * m - v * g, y + v * m + u * g); pts[f"q{k}"] = (X - u * m - v * g, Y - v * m + u * g)
        items.append({"type": "vector", "from": f"p{k}", "to": f"q{k}", **({"label": p[0]} if p else {})})
    if oriente:
        for n in sommets: items += [{"type": "circle", "center": n, "radius": R}, {"type": "text", "at": n, "text": n}]
    else: items.append({"type": "points", "names": list(sommets)})
    steps = [{"op": "point", "name": n, "x": round(x, 3), "y": round(y, 3)} for n, (x, y) in pts.items()]
    cache = [n for n in pts if oriente or n not in sommets]
    return FIG(legende, kind="geometry", steps=steps, items=items, **({"hideLabels": cache} if cache else {}))
