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
        ("fp", "Final practice 1-25"), ("rs", "Review session"), ("hw", "HW 5-7"), ("mt", "Midterm"), ("tf", "True/false"),
        ("mc", "Multiple choice"), ("mock", "Mock final"), ("check", "Checklist")]),
    "bank.html": dict(title="Math 111A Question Bank", wrap="wrap", anchors=[
        ("how", "How it is ranked"), ("list", "Ranked list"), ("t1", "Tier 1"), ("t2", "Tier 2"), ("t3", "Tier 3")]),
    "notes.html": dict(title="Math 111A Course Notes with Practice", wrap="wrap", anchors=[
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


def tf_blocks(html):
    """tag (T1, M3, N2, ...) -> the whole <div class="tf"> quick-check block."""
    out = {}
    for m in re.finditer(r'<div class="tf"[^>]*>', html):
        block = html[m.start():div_block(html, m.start())]
        out[re.search(r'<span class="tag">([^<]+)</span>', block).group(1)] = block
    return out


def slug(text):
    return "p-" + re.sub(r"[^a-z0-9]+", "-", re.sub(r"\\[()]|\\", "", text).lower()).strip("-")


def practice_sets():
    """Practice sets for the course notes, from notes.practice.txt:
    list of dicts(key, title, pids, quick, id)."""
    sets = []
    for line in (SRC / "notes.practice.txt").read_text(encoding="utf-8").splitlines():
        if not line.strip() or line.startswith("#"):
            continue
        f = [x.strip() for x in line.split("|")]
        if f[0].startswith("end:"):
            key, title, pids, quick = f[0], f[1], f[2], (f[3] if len(f) > 3 else "")
        else:
            key, title, pids, quick = f[0], f[0], f[1], (f[2] if len(f) > 2 else "")
        sets.append(dict(key=key, title=title, pids=pids.split(), quick=quick.split(), id=slug(title.split(":")[0])))
    return sets


def bank_meta():
    """pid -> dict(rank, tier, title, src, typ, mins, why), in ranked order."""
    meta, rank, tier = {}, 0, 0
    for line in (SRC / "bank.order.txt").read_text(encoding="utf-8").splitlines():
        if not line.strip():
            continue
        if line.startswith("#"):
            tier += 1
            continue
        pid, title, src, typ, mins, why = [x.strip() for x in line.split(" | ")]
        rank += 1
        meta[pid] = dict(rank=rank, tier=tier, title=title, src=src, typ=typ, mins=int(mins), why=why)
    return meta


def clean_prob(inner):
    """A problem block without its own tag and pills (the entry header shows source and type)."""
    inner = re.sub(r'<span class="tag">.*?</span>\s*', "", inner, count=1)
    inner = re.sub(r'\s*<span class="pill (?:info|hot)">.*?</span>', "", inner)
    inner = re.sub(r'\s*<span class="pill warn">[^<]*lost[^<]*</span>', "", inner)
    return inner.strip()


def all_probs():
    probs = prob_blocks((SRC / "practice.body.html").read_text(encoding="utf-8"))
    probs.update(prob_blocks((SRC / "bank.new.html").read_text(encoding="utf-8")))
    return probs


def notes_body():
    """Course notes with a practice set after each subsection (questions from the bank plus quick checks)."""
    html = "\n".join((SRC / f"notes.{i}.part.html").read_text(encoding="utf-8") for i in (1, 2, 3, 4))
    probs, meta = all_probs(), bank_meta()
    quick = tf_blocks((SRC / "practice.body.html").read_text(encoding="utf-8"))
    quick.update(tf_blocks((SRC / "notes.quick.html").read_text(encoding="utf-8")))
    heads = [(m.start(), m.group(1), m.group(2), m.group(3)) for m in
             re.finditer(r'<h([23])\b([^>]*)>(.*?)</h\1>', html, flags=re.S)]
    foot = html.rindex("<footer")
    used_p, used_q, inserts = set(), set(), {}
    for n, st in enumerate(practice_sets()):
        if st["key"].startswith("end:"):
            want = 'id="%s"' % st["key"][4:]
            i = next(k for k, h in enumerate(heads) if h[1] == "2" and want in h[2])
            pos = next((h[0] for h in heads[i + 1:] if h[1] == "2"), foot)
        else:
            hit = [k for k, h in enumerate(heads) if h[1] == "3" and h[3].strip() == st["key"]]
            assert len(hit) == 1, "notes subsection not found exactly once: " + st["key"]
            pos = heads[hit[0] + 1][0] if hit[0] + 1 < len(heads) else foot
        items, mins = [], 0
        for t in st["quick"]:
            assert t in quick, "no quick check " + t
            assert t not in used_q, "quick check used twice: " + t
            used_q.add(t)
            items.append(quick[t])
        for pid in st["pids"]:
            assert pid in probs and pid in meta, "unknown problem " + pid
            assert pid not in used_p, "problem placed twice: " + pid
            used_p.add(pid)
            m = meta[pid]
            mins += m["mins"]
            tier1 = '<span class="pill hot">Tier 1</span>' if m["tier"] == 1 else ""
            items.append(
                f'<div class="bq" id="{pid}"><div class="bqh"><a class="rk" href="bank.html#{pid}" '
                f'title="rank in the question bank">#{m["rank"]}</a><span class="bsrc">{m["src"]}</span>{tier1}'
                f'{type_link(m["typ"])}<span class="meta">≈ {m["mins"]} min</span>'
                f'<label class="can"><input type="checkbox" data-keep="bk-{pid}">done</label></div>'
                f'<span class="why">{m["why"]}</span>\n{clean_prob(probs[pid]).replace("<details open>", "<details>")}\n</div>')
        nq, npb = len(st["quick"]), len(st["pids"])
        count = " · ".join(x for x in [
            f'{nq} quick check{"s" if nq != 1 else ""}' if nq else "",
            f'{npb} problem{"s" if npb != 1 else ""}, about {mins} min' if npb else ""] if x)
        prog = '<span class="progress">done <b data-tally="bk-"></b></span>' if npb else ""
        block = (f'<div class="ptest" id="{st["id"]}" data-tally-root><div class="pth"><h4>Practice · {st["title"]}</h4>'
                 f'<span class="meta">{count}</span>{prog}</div>\n<div class="pbody">\n' + "\n".join(items) +
                 '\n</div></div>\n\n')
        inserts.setdefault(pos, []).append(block)
    missing = [p for p in meta if p not in used_p]
    assert not missing, "bank questions with no place in the notes: %s" % missing
    spare = sorted(set(quick) - used_q)
    for pos in sorted(inserts, reverse=True):
        html = html[:pos] + "".join(inserts[pos]) + html[pos:]
    return html, len(used_p), len(used_q), spare


def bank_body():
    """Ranked question bank: order and blurbs from bank.order.txt, problems from the practice tab and bank.new.html."""
    probs = all_probs()
    where = {pid: st for st in practice_sets() for pid in st["pids"]}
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
        inner = clean_prob(probs[pid])
        st = where[pid]
        nl = f'<a class="nl" href="notes.html#{st["id"]}">notes: {st["title"].split(":")[0]}</a>'
        rows.append(f'<tr><td class="num"><a href="#{pid}">{rank}</a></td><td>{title}</td><td>{src}</td>'
                    f'<td>{type_link(typ)}</td><td class="num">{mins}</td></tr>')
        entries.append(
            f'<div class="bq" id="{pid}"><div class="bqh"><a class="rk" href="#list">#{rank}</a>'
            f'<span class="bsrc">{src}</span>{type_link(typ)}<span class="meta">≈ {mins} min</span>{nl}'
            f'<label class="can"><input type="checkbox" data-keep="bk-{pid}">done</label></div>'
            f'<span class="why">{why}</span>\n{inner}\n</div>')
    body = "\n".join(entries)
    for i, (name, desc, n, mins) in enumerate(tiers, 1):
        body = body.replace(f"@@T{i}@@", f"{n} questions, about {mins / 60:.1f} hours.")
    table = ('<div class="tablebox"><table class="covmap"><thead><tr><th>Rank</th><th>Question</th><th>Source</th>'
             '<th>Type</th><th>Min</th></tr></thead><tbody>\n' + "\n".join(rows) + "\n</tbody></table></div>")
    head = (SRC / "bank.head.html").read_text(encoding="utf-8").replace("{N}", str(rank)).replace("{TABLE}", table)
    foot = ('<footer><p>Problem statements: Final Practice Problems, the review-session notes, Homework 1–7, Midterm and Midterm Practice Problems, '
            'MATH 111A Fall 2026. The ranking and the solutions are this site\'s, not the instructor\'s.</p></footer>')
    unused = sorted(set(probs) - used)
    return head + "\n" + body + "\n" + foot, rank, unused


def body_for(fname):
    if fname == "notes.html":
        body, np_, nq, spare = notes_body()
        print("  notes:", np_, "bank questions and", nq, "quick checks placed; quick checks not placed:", spare)
        return body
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
