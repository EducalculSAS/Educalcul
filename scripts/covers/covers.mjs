// Les couvertures : un titre, un grand signe en fond, six cases (formule, figure ou code).
// m = formule LaTeX, f = figure de figures.mjs, c = code.
const R = String.raw;
export const COVERS = [
  ["mesures", "Périmètres, aires et volumes", "π", [
    ["Périmètre", { m: R`P = 2(a+b)` }], ["Aire du disque", { m: R`A = \pi r^2` }], ["Aire du triangle", { m: R`A = \dfrac{b \times h}{2}` }],
    ["Pavé droit", { m: R`V = L \times l \times h` }], ["Cylindre", { f: "cylindre" }], ["Sphère", { m: R`A = 4\pi r^2` }]]],
  ["nombres", "Nombres et calculs", "√", [
    ["Entiers relatifs", { m: R`\dots\,{-2},\,{-1},\,0,\,1,\,2\,\dots` }], ["Fractions", { m: R`\dfrac{3}{4}+\dfrac{1}{4}=1` }], ["Décimaux", { m: R`3{,}75 + 2{,}5 = 6{,}25` }],
    ["Puissances", { m: R`a^2 = a \times a` }], ["Racines carrées", { m: R`\sqrt{16} = 4` }], ["Pourcentages", { m: R`25\,\% = \dfrac{1}{4}` }]]],
  ["calcul-litteral", "Calcul littéral", "x²", [
    ["Développer", { m: R`(a+b)^2 = a^2+2ab+b^2` }], ["Factoriser", { m: R`a^2-b^2=(a+b)(a-b)` }], ["Réduire", { m: R`3x+5x-2x = 6x` }],
    ["Calculer", { m: R`A = 2x+3` }], ["Résoudre", { m: R`2x+3=7 \iff x=2` }], ["Simplifier", { m: R`\dfrac{x^2+x}{x} = x+1 \;(x\neq 0)` }]]],
  ["operations-fractions", "Calculer avec les fractions", "½", [
    ["Addition", { m: R`\dfrac12+\dfrac13=\dfrac56` }], ["Soustraction", { m: R`\dfrac78-\dfrac14=\dfrac58` }], ["Multiplication", { m: R`\dfrac25\times\dfrac37=\dfrac{6}{35}` }],
    ["Division", { m: R`\dfrac34\div\dfrac23=\dfrac98` }], ["Fractions égales", { m: R`\dfrac12=\dfrac24=\dfrac36` }], ["Sur la droite", { f: "droiteGraduee" }]]],
  ["geometrie-plane", "Géométrie plane", "△", [
    ["Pythagore", { f: "rectangleTri" }], ["Cercle", { m: R`C = 2\pi r` }], ["Rectangle", { m: R`A = L \times l` }],
    ["Angles d'un triangle", { m: R`\widehat A+\widehat B+\widehat C = 180^\circ` }], ["Parallèles", { f: "paralleles" }], ["Symétrie", { f: "symetrie" }]]],
  ["equations", "Équations", "=", [
    ["Premier degré", { m: R`ax+b=0 \iff x=-\dfrac{b}{a}` }], ["Système", { m: R`\begin{cases}x+y=5\\2x-y=1\end{cases}` }], ["Carré", { m: R`x^2=9 \iff x=\pm 3` }],
    ["Second degré", { m: R`ax^2+bx+c=0` }], ["Solutions", { m: R`x=\dfrac{-b\pm\sqrt{\Delta}}{2a}` }], ["Graphiquement", { f: "parabole" }]]],
  ["proportionnalite", "Proportionnalité", "∝", [
    ["Relation", { m: R`y = kx` }], ["Coefficient", { m: R`k = \dfrac{y}{x}\;(x \neq 0)` }], ["Graphique", { f: "droite" }],
    ["Tableau", { m: R`\begin{array}{c|ccc}x&1&2&3\\\hline y&3&6&9\end{array}` }], ["Pourcentage", { m: R`t\,\% = \dfrac{t}{100}` }], ["Échelle", { m: R`\dfrac{\text{sur le plan}}{\text{réel}}` }]]],
  ["trigonometrie", "Trigonométrie", "θ", [
    ["Cercle trigonométrique", { f: "trigo" }], ["Tangente", { m: R`\tan\theta=\dfrac{\sin\theta}{\cos\theta}` }], ["Identité", { m: R`\cos^2\theta+\sin^2\theta=1` }],
    ["Dérivées", { m: R`(\sin x)'=\cos x` }], ["Primitives", { m: R`\displaystyle\int\!\sin x\,dx=-\cos x+C` }], ["Valeurs remarquables", { m: R`\cos 60^\circ=\dfrac12` }]]],
  ["reperage", "Repérage", "⌖", [
    ["Repère", { f: "repere" }], ["Milieu", { f: "milieu" }], ["Coordonnées du milieu", { m: R`\left(\dfrac{x_A+x_B}{2}\,;\dfrac{y_A+y_B}{2}\right)` }],
    ["Droite", { f: "droite" }], ["Équation réduite", { m: R`y = mx+p` }], ["Distance", { m: R`\sqrt{(x_B-x_A)^2+(y_B-y_A)^2}` }]]],
  ["matrices", "Matrices", "[ ]", [
    ["Matrice", { m: R`A=\begin{pmatrix}a_{11}&a_{12}\\a_{21}&a_{22}\end{pmatrix}` }], ["Déterminant", { m: R`\det A = ad-bc` }], ["Identité", { m: R`I_2=\begin{pmatrix}1&0\\0&1\end{pmatrix}` }],
    ["Inverse", { m: R`A\,A^{-1}=I` }], ["Système", { m: R`AX=B \iff X=A^{-1}B` }], ["Suite de matrices", { m: R`U_{n+1}=AU_n` }]]],
  ["complexes", "Nombres complexes", "i", [
    ["Forme algébrique", { m: R`z=a+ib` }], ["Plan complexe", { f: "complexe" }], ["Conjugué", { m: R`\bar z = a-ib` }],
    ["Module", { m: R`|z|=\sqrt{a^2+b^2}` }], ["Forme exponentielle", { m: R`z=re^{i\theta}` }], ["Euler", { m: R`e^{i\theta}=\cos\theta+i\sin\theta` }]]],
  ["triangles", "Triangles", "△", [
    ["Pythagore", { m: R`a^2+b^2=c^2` }], ["Thalès", { f: "thales" }], ["Rapports égaux", { m: R`\dfrac{AM}{AB}=\dfrac{AN}{AC}=\dfrac{MN}{BC}` }],
    ["Somme des angles", { m: R`180^\circ` }], ["Aire", { f: "triangle" }], ["Droite des milieux", { m: R`MN=\dfrac12\,BC` }]]],
  ["pourcentages", "Pourcentages", "%", [
    ["Définition", { m: R`p\,\% = \dfrac{p}{100}` }], ["Appliquer", { m: R`20\,\%\text{ de }50 = 10` }], ["Proportion", { f: "camembert" }],
    ["Augmenter", { m: R`\times\left(1+\dfrac{p}{100}\right)` }], ["Réduire", { m: R`\times\left(1-\dfrac{p}{100}\right)` }], ["Évolution", { m: R`80 \xrightarrow{-20\,\%} 64` }]]],
  ["python", "Python et algorithmes", "{ }", [
    ["Variables", { c: "x = 5\ny = x + 1" }], ["Conditions", { c: 'if x > 0:\n    print("+")\nelse:\n    print("-")' }], ["Boucle", { c: "for i in range(5):\n    print(i)" }],
    ["Fonction", { c: "def carre(x):\n    return x**2" }], ["Liste", { c: "a = [1, 2, 3]\nprint(a[0])" }], ["Organigramme", { f: "flux" }]]],
  ["statistiques", "Statistiques", "Σ", [
    ["Moyenne", { m: R`\bar x=\dfrac{\sum x_i}{n}` }], ["Histogramme", { f: "histogramme" }], ["Variance", { m: R`V=\dfrac1n\sum (x_i-\bar x)^2` }],
    ["Écart type", { m: R`\sigma=\sqrt{V}` }], ["Répartition", { f: "camembert" }], ["Fréquence", { m: R`f=\dfrac{\text{effectif}}{\text{total}}` }]]],
  ["divisibilite", "Arithmétique et divisibilité", "÷", [
    ["Division euclidienne", { m: R`a=bq+r,\;0\le r<b` }], ["Diviseurs", { m: R`D_{12}=\{1,2,3,4,6,12\}` }], ["Nombres premiers", { m: R`2,\,3,\,5,\,7,\,11,\,\dots` }],
    ["PGCD", { m: R`\mathrm{PGCD}(48\,;18)=6` }], ["Décomposition", { f: "facteurs" }], ["Congruence", { m: R`17 \equiv 2 \;[5]` }]]],
  ["derivees", "Dérivation", "f′", [
    ["Nombre dérivé", { m: R`f'(a)=\lim_{h\to0}\dfrac{f(a+h)-f(a)}{h}` }], ["Tangente", { f: "tangente" }], ["Puissance", { m: R`(x^n)'=nx^{n-1}` }],
    ["Produit", { m: R`(uv)'=u'v+uv'` }], ["Quotient", { m: R`\left(\dfrac uv\right)'=\dfrac{u'v-uv'}{v^2}` }], ["Racine", { m: R`(\sqrt x)'=\dfrac{1}{2\sqrt x}` }]]],
  ["fonctions", "Fonctions", "f", [
    ["Fonction", { m: R`f : x \mapsto f(x)` }], ["Courbe", { f: "tangente" }], ["Image et antécédent", { m: R`f(a)=b` }],
    ["Affine", { m: R`f(x)=ax+b` }], ["Variations", { f: "parabole" }], ["Exponentielle", { m: R`(e^x)'=e^x` }]]],
  ["fractions", "Fractions", "¾", [
    ["Écriture", { m: R`\dfrac{a}{b}\;(b\neq0)` }], ["Partage", { f: "parts" }], ["Égalités", { m: R`\dfrac12=\dfrac24=\dfrac36` }],
    ["Comparer", { m: R`\dfrac13<\dfrac23` }], ["Repérer", { f: "droiteGraduee" }], ["Simplifier", { m: R`\dfrac{12}{18}=\dfrac23` }]]],
  ["probabilites", "Probabilités", "Ω", [
    ["Équiprobabilité", { m: R`P(A)=\dfrac{n(A)}{n(\Omega)}` }], ["Contraire", { m: R`P(\bar A)=1-P(A)` }], ["Arbre", { f: "arbre" }],
    ["Réunion", { m: R`P(A\cup B)=P(A)+P(B)-P(A\cap B)` }], ["Événements", { f: "venn" }], ["Loi", { f: "cloche" }]]],
  ["transformations", "Transformations", "↻", [
    ["Translation", { f: "translation" }], ["Rotation", { f: "rotation" }], ["Symétrie axiale", { f: "symetrie" }],
    ["Homothétie", { f: "homothetie" }], ["Vecteur", { m: R`\vec u\begin{pmatrix}a\\b\end{pmatrix}` }], ["Agrandissement", { m: R`\text{aire}\times k^2` }]]],
  ["suites", "Suites", "Σ", [
    ["Arithmétiques", { m: R`u_{n+1}=u_n+r` }], ["Géométriques", { m: R`u_{n+1}=q\times u_n` }], ["Explicites", { m: R`u_n=u_0+nr` }],
    ["Récurrentes", { m: R`u_{n+1}=f(u_n)` }], ["Somme arithmétique", { m: R`1+\dots+n=\dfrac{n(n+1)}{2}` }], ["Somme géométrique", { m: R`\sum_{k=0}^{n}q^k=\dfrac{1-q^{n+1}}{1-q}` }]]],
  ["vecteurs", "Vecteurs", "→", [
    ["Somme", { f: "vecteurs" }], ["Colinéaires", { f: "colineaires" }], ["Déterminant", { m: R`xy'-yx'=0` }],
    ["Produit scalaire", { m: R`\vec u\cdot\vec v=xx'+yy'` }], ["Avec l'angle", { m: R`\lVert\vec u\rVert\,\lVert\vec v\rVert\cos\theta` }], ["Distance", { m: R`AB=\lVert\overrightarrow{AB}\rVert` }]]],
  ["droites", "Équations de droites", "∥", [
    ["Équation cartésienne", { m: R`ax+by+c=0` }], ["Équation réduite", { f: "droite" }], ["Tangente", { m: R`y=f'(a)(x-a)+f(a)` }],
    ["Paramétrage", { m: R`\begin{cases}x=x_A+at\\y=y_A+bt\\z=z_A+ct\end{cases}` }], ["Dans l'espace", { f: "plan" }], ["Plan", { m: R`ax+by+cz+d=0` }]]],
];
