#!/usr/bin/env python3
"""Assemble the Math 111A review site: wraps each body fragment in the shared head and tab bar.
Run:  python3 -I _src/build.py   (from the site folder)"""
import hashlib, pathlib

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent

TABS = [
    ("index.html", "Review guide"),
    ("lastweeks.html", "Last lectures"),
    ("essentials.html", "Question types"),
    ("practice.html", "Practice &amp; solutions"),
    ("notes.html", "Course notes"),
    ("viz.html", "Visualizations"),
]

PAGES = {
    "index.html": dict(title="Math 111A Final Review", wrap="wrap", anchors=[
        ("what", "What to expect"), ("weights", "Weights"), ("plan", "Plan"), ("repair", "Midterm repairs"),
        ("choose", "Which tool?"), ("sheet", "Formula sheet"), ("write", "Proof phrases"), ("day", "Exam day")]),
    "lastweeks.html": dict(title="Math 111A Last Lectures", wrap="wrap", anchors=[
        ("diag", "Diagnostic"), ("L11", "Actions"), ("L12a", "Orbit-stabilizer"), ("L12b", "Burnside"),
        ("L12c", "Class equation"), ("L13a", "Classes of Sₙ"), ("L13b", "Cayley, transitive, simple"),
        ("L13c", "p-groups"), ("L14a", "Normalizers"), ("L14b", "Sylow theorems"), ("L14c", "Using Sylow")]),
    "essentials.html": dict(title="Math 111A Question Types", wrap="wrap es", anchors=[
        ("map", "Coverage map"), ("I", "I Isometries"), ("A", "A Actions"), ("C", "C Classes"),
        ("B", "B Burnside"), ("S", "S Sylow"), ("P", "P Pre-midterm"), ("F", "F Format")]),
    "practice.html": dict(title="Math 111A Practice and Solutions", wrap="wrap", anchors=[
        ("fp", "Final practice 1-25"), ("hw", "HW 5-7"), ("mt", "Midterm"), ("tf", "True/false"),
        ("mc", "Multiple choice"), ("mock", "Mock final"), ("check", "Checklist")]),
    "notes.html": dict(title="Math 111A Course Notes", wrap="wrap", anchors=[
        ("n1", "Groups"), ("n2", "Cyclic, ℤ, Sₙ"), ("n3", "Homomorphisms"), ("n4", "Cosets"),
        ("n5", "Quotients"), ("n6", "Isometries"), ("n7", "Actions"), ("n8", "Class equation"),
        ("n9", "Sylow"), ("n10", "Zoo of groups")]),
    "viz.html": dict(title="Math 111A Visualizations", wrap="wrap vz", anchors=[
        ("I", "Isometries"), ("A", "Actions"), ("C", "Classes"), ("S", "Sylow"), ("Q", "Quotients")]),
}

MATHJAX = r"""<script>
window.MathJax = { tex: { inlineMath: [['\\(','\\)']], displayMath: [['\\[','\\]']], macros: {
  Z:'\\mathbb{Z}', R:'\\mathbb{R}', C:'\\mathbb{C}', Q:'\\mathbb{Q}', nsg:'\\trianglelefteq',
  Stab:'\\operatorname{Stab}', Orb:'\\operatorname{Orb}', Aut:'\\operatorname{Aut}', Inn:'\\operatorname{Inn}',
  Isom:'\\operatorname{Isom}', lcm:'\\operatorname{lcm}', ord:'\\operatorname{ord}', im:'\\operatorname{im}',
  Sym:'\\operatorname{Sym}', GL:'\\mathrm{GL}', SL:'\\mathrm{SL}', SO:'\\mathrm{SO}', Or:'\\mathrm{O}' } },
  svg: { fontCache: 'global' } };
</script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/mathjax/3.2.2/es5/tex-svg.min.js"></script>"""


def ver(name):
    return hashlib.md5((OUT / name).read_bytes()).hexdigest()[:8]


def page(fname, meta):
    body = (SRC / fname.replace(".html", ".body.html")).read_text(encoding="utf-8")
    tabs = "".join(
        f'<a class="tab{" on" if f == fname else ""}" href="{f}">{t}</a>' for f, t in TABS)
    anchors = "".join(f'<a href="#{i}">{t}</a>' for i, t in meta["anchors"])
    extra_css = f'\n<link rel="stylesheet" href="viz/viz.css?v={ver("viz/viz.css")}">' if fname == "viz.html" else ""
    scripts = f'<script src="site.js?v={ver("site.js")}"></script>'
    if fname == "viz.html":
        scripts = (f'<script src="viz/core.js?v={ver("viz/core.js")}"></script>\n'
                   f'<script src="viz/groups.js?v={ver("viz/groups.js")}"></script>\n<script>V.build();</script>')
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>{meta["title"]}</title>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=STIX+Two+Text:ital,wght@0,400;0,600;0,700;1,400&display=swap">
{MATHJAX}
<link rel="stylesheet" href="site.css?v={ver("site.css")}">{extra_css}
</head>
<body>
<nav class="bar" aria-label="Sections"><div class="in tabs">{tabs}</div><div class="in">
{anchors}</div></nav>

<div class="{meta["wrap"]}">
{body}
</div>

{scripts}
<script>
/* after the math is typeset the page is taller: go to the #anchor again */
(function () {{
  function go() {{ if (location.hash.length > 1) {{ var t = document.getElementById(decodeURIComponent(location.hash.slice(1))); if (t) t.scrollIntoView({{ behavior: 'instant', block: 'start' }}); }} }}
  if (window.MathJax && MathJax.startup && MathJax.startup.promise) MathJax.startup.promise.then(function () {{ setTimeout(go, 60); setTimeout(go, 700); }});
  else window.addEventListener('load', go);
}})();
</script>
</body>
</html>
"""


for fname, meta in PAGES.items():
    frag = SRC / fname.replace(".html", ".body.html")
    if not frag.exists():
        print("skip (no fragment yet):", fname)
        continue
    if fname == "viz.html" and not (OUT / "viz/groups.js").exists():
        print("skip (no viz/groups.js yet):", fname)
        continue
    (OUT / fname).write_text(page(fname, meta), encoding="utf-8")
    print("built", fname, (OUT / fname).stat().st_size)
