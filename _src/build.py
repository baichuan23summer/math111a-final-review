#!/usr/bin/env python3
"""Assemble the Math 111A review site: wraps each body fragment in the shared head and tab bar.
Run:  python3 -I _src/build.py   (from the site folder)"""
import hashlib, pathlib, re

SRC = pathlib.Path(__file__).resolve().parent
OUT = SRC.parent

TABS = [
    ("index.html", "Review guide"),
    ("lastweeks.html", "Last lectures"),
    ("essentials.html", "Question types"),
    ("bank.html", "Question bank"),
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
    "bank.html": dict(title="Math 111A Question Bank", wrap="wrap", anchors=[
        ("how", "How it is ranked"), ("list", "Ranked list"), ("t1", "Tier 1"), ("t2", "Tier 2"), ("t3", "Tier 3")]),
    "notes.html": dict(title="Math 111A Course Notes", wrap="wrap", anchors=[
        ("n0", "Start here"), ("n1", "Warm-up"), ("n2", "Groups"), ("n3", "ℤ and cyclic"), ("n4", "Homomorphisms"),
        ("n5", "Cosets, Lagrange"), ("n6", "Quotients"), ("n7", "Isometries"), ("n8", "Actions"),
        ("n9", "Class equation"), ("n10", "Sylow"), ("n11", "Zoo")]),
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


# ---- let long inline math wrap: split \( ... \) at top-level relations, joined by a zero-width space ----
# (same approach as the 118A site's build)
OPS = ['\\Longrightarrow', '\\Rightarrow', '\\iff', '\\le', '\\lt', '\\ge', '\\gt', '\\cong', '\\equiv', '=']
MIN_REL = 18      # split at relations when the formula has at least this many TeX characters
MIN_SUM = 26      # a piece still this long is split again at top-level +, \cdot and commas


def _cut(tex, level):
    """Cut positions in tex. level 1: relations outside braces. level 2: + anywhere outside braces,
    \\cdot and commas outside braces and parentheses."""
    cuts, depth, par, i = [], 0, 0, 0
    while i < len(tex):
        if tex.startswith('\\left', i) and not tex[i + 5:i + 6].isalpha():
            depth += 1; i += 5; continue
        if tex.startswith('\\right', i) and not tex[i + 6:i + 7].isalpha():
            depth -= 1; i += 6; continue
        if tex.startswith('\\begin{', i):
            depth += 1; i += 6; continue
        if tex.startswith('\\end{', i):
            depth -= 1; i += 4; continue
        c = tex[i]
        if c == '\\' and i + 1 < len(tex) and tex[i + 1] in '{}':
            i += 2; continue
        if c == '{':
            depth += 1
        elif c == '}':
            depth -= 1
        elif c in '([':
            par += 1
        elif c in ')]':
            par -= 1
        elif depth == 0 and i > 0:
            if level == 1:
                for op in OPS:
                    if tex.startswith(op, i) and (op == '=' or not tex[i + len(op):i + len(op) + 1].isalpha()):
                        cuts.append(i); break
            else:
                prev = tex[:i].rstrip()[-1:]
                if c == '+' and prev not in '=({[,^_':
                    cuts.append(i)
                elif par == 0 and tex.startswith('\\cdot', i) and not tex[i + 5:i + 6].isalpha():
                    cuts.append(i)
                elif par == 0 and c == ',' and tex[i - 1] != '\\' and i + 1 < len(tex):
                    cuts.append(i + 1)          # break after the comma
        i += 1
    return cuts


def _pieces(tex, cuts):
    out, last = [], 0
    for c in cuts:
        out.append(tex[last:c]); last = c
    out.append(tex[last:])
    return [x for x in out if x.strip()]


def _split_one(m):
    tex = m.group(1)
    if len(tex) < MIN_REL:
        return '\\(' + tex + '\\)'
    parts = _pieces(tex, _cut(tex, 1))
    fine = []
    for x in parts:
        if len(x) >= MIN_SUM and '\\text' not in x and '\\begin' not in x:
            fine.extend(_pieces(x, _cut(x, 2)))
        else:
            fine.append(x)
    if len(fine) < 2:
        return '\\(' + tex + '\\)'
    out = ['\\(' + fine[0] + '\\)']
    for prev, x in zip(fine, fine[1:]):
        lead = '\\,' if prev.rstrip().endswith(',') else '{}'
        out.append('\\(' + lead + x + '\\)')
    return '​'.join(out)


def wrap_math(html):
    return re.sub(r'\\\((.+?)\\\)', _split_one, html, flags=re.S)


def div_block(html, start):
    """Return the end index of the <div ...> element that opens at `start` (handles nested divs)."""
    depth, i = 0, start
    for m in re.finditer(r"<div\b|</div>", html[start:]):
        depth += 1 if m.group(0) != "</div>" else -1
        if depth == 0:
            return start + m.end()
    raise ValueError("unbalanced div at %d" % start)


def prob_blocks(html):
    """id -> inner html of every <div class="prob" id="...">."""
    out = {}
    for m in re.finditer(r'<div class="prob" id="([^"]+)">', html):
        end = div_block(html, m.start())
        out[m.group(1)] = html[m.end():end - len("</div>")]
    return out


def type_link(t):
    return (f'<a class="pill info" href="essentials.html#{t}">{t}</a>' if re.fullmatch(r"[IACBSPF]\d", t)
            else f'<span class="pill">{t}</span>')


def bank_body():
    """Ranked question bank: order and blurbs from bank.order.txt, problems from the practice tab and bank.new.html."""
    probs = prob_blocks((SRC / "practice.body.html").read_text(encoding="utf-8"))
    probs.update(prob_blocks((SRC / "bank.new.html").read_text(encoding="utf-8")))
    rows, entries, rank, tier, used = [], [], 0, 0, set()
    tiers = []
    for line in (SRC / "bank.order.txt").read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        if line.startswith("#"):
            name, desc = [x.strip() for x in line[1:].split(" | ", 1)]
            tier += 1
            tiers.append([name, desc, 0, 0])
            rows.append(f'<tr class="catrow"><td colspan="5"><a href="#t{tier}">{name}</a></td></tr>')
            entries.append(f'<h3 id="t{tier}">{name}</h3>\n<p class="tierp">{desc} <span class="meta">@@T{tier}@@</span></p>')
            continue
        pid, title, src, typ, mins, why = [x.strip() for x in line.split(" | ")]
        assert pid in probs, "no problem block for " + pid
        assert pid not in used, "ranked twice: " + pid
        used.add(pid)
        rank += 1
        tiers[-1][2] += 1
        tiers[-1][3] += int(mins)
        inner = probs[pid]
        inner = re.sub(r'<span class="tag">.*?</span>\s*', "", inner, count=1)
        inner = re.sub(r'\s*<span class="pill (?:info|hot)">.*?</span>', "", inner)
        inner = re.sub(r'\s*<span class="pill warn">[^<]*lost[^<]*</span>', "", inner)
        rows.append(f'<tr><td class="num"><a href="#{pid}">{rank}</a></td><td>{title}</td><td>{src}</td>'
                    f'<td>{type_link(typ)}</td><td class="num">{mins}</td></tr>')
        entries.append(
            f'<div class="bq" id="{pid}"><div class="bqh"><a class="rk" href="#list">#{rank}</a>'
            f'<span class="bsrc">{src}</span>{type_link(typ)}<span class="meta">≈ {mins} min</span>'
            f'<label class="can"><input type="checkbox" data-keep="bk-{pid}">done</label></div>'
            f'<span class="why">{why}</span>\n{inner.strip()}\n</div>')
    body = "\n".join(entries)
    for i, (name, desc, n, mins) in enumerate(tiers, 1):
        body = body.replace(f"@@T{i}@@", f"{n} questions, about {mins / 60:.1f} hours.")
    table = ('<div class="tablebox"><table class="covmap"><thead><tr><th>Rank</th><th>Question</th><th>Source</th>'
             '<th>Type</th><th>Min</th></tr></thead><tbody>\n' + "\n".join(rows) + "\n</tbody></table></div>")
    head = (SRC / "bank.head.html").read_text(encoding="utf-8").replace("{N}", str(rank)).replace("{TABLE}", table)
    foot = ('<footer><p>Problem statements: Final Practice Problems, Homework 1–7, Midterm and Midterm Practice Problems, '
            'MATH 111A Fall 2026. The ranking and the solutions are this site\'s, not the instructor\'s.</p></footer>')
    unused = sorted(set(probs) - used)
    return head + "\n" + body + "\n" + foot, rank, unused


def body_for(fname):
    if fname == "notes.html":
        return "\n".join((SRC / f"notes.{i}.part.html").read_text(encoding="utf-8") for i in (1, 2, 3, 4))
    if fname == "bank.html":
        body, n, unused = bank_body()
        print("  bank:", n, "ranked questions; solved problems not in the bank:", unused)
        return body
    return (SRC / fname.replace(".html", ".body.html")).read_text(encoding="utf-8")


def page(fname, meta):
    body = body_for(fname)
    if fname != "viz.html":
        body = wrap_math(body)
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
    if fname == "viz.html" and not (OUT / "viz/groups.js").exists():
        print("skip (no viz/groups.js yet):", fname)
        continue
    (OUT / fname).write_text(page(fname, meta), encoding="utf-8")
    print("built", fname, (OUT / fname).stat().st_size)
