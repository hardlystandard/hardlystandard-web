# -*- coding: utf-8 -*-
"""Builds the static site into ../dist/client."""
import hashlib
import html
import json
import os
import shutil
import sys

sys.path.insert(0, os.path.dirname(__file__))
from content import KINDS, WHO, PRODUCTS, DEMOS, DEMO  # noqa: E402

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
PUBLIC = os.path.join(ROOT, "public")
OUT = os.path.join(ROOT, "dist", "client")
SITE = "https://hardlystandard.com"
EMAIL = "hello@hardlystandard.com"

e = html.escape
ORG_ID = SITE + "/#organization"
# Cloudflare Web Analytics. Auto-injection doesn't reach Worker-served pages, so the beacon is in the
# template. The token is public by design. CSP in public/_headers allows the beacon's two hosts.
ANALYTICS = ('<script defer src="https://static.cloudflareinsights.com/beacon.min.js" '
             'data-cf-beacon=\'{"token": "09e67db1bd2a4393a6fa0a47eb7dfa81"}\'></script>\n')

# Asset URLs get a content hash so they can be cached as immutable (see public/_headers).
_VERSIONED = ["site.css", "site.js", "fx.js", "home.js", "vendor/matter.min.js"]


def asset(rel):
    with open(os.path.join(PUBLIC, rel), "rb") as f:
        return f"/{rel}?v={hashlib.sha256(f.read()).hexdigest()[:10]}"


# ---------- Structured data ----------

def organization():
    return {
        "@type": "Organization",
        "@id": ORG_ID,
        "name": "Hardly Standard",
        "url": SITE + "/",
        "logo": {"@type": "ImageObject", "url": SITE + "/logo.png", "width": 512, "height": 512},
        "email": EMAIL,
        "description": "Custom software: apps for the phone and the web, tools that follow your rules, shared trackers, and connections between the services you already use.",
        "contactPoint": {"@type": "ContactPoint", "contactType": "inquiries", "email": EMAIL, "url": SITE + "/start"},
    }


def breadcrumbs(*trail):
    return {
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": name, "item": SITE + path}
            for i, (path, name) in enumerate(trail)
        ],
    }


def demo_url(d):
    return SITE + d["path"] + (f"#{d['anchor']}" if d.get("anchor") else "")


def demo_about(key, attrs=""):
    """Server-rendered description of a client-side demo, so crawlers and no-JS readers get it."""
    d = DEMO[key]
    return (f'<details class="demo-about"{attrs}><summary>About this demo</summary>'
            f'<p id="about-{key}">{e(d["about"])}</p></details>')


def demo_app(key):
    d = DEMO[key]
    return {
        "@type": "WebApplication",
        "@id": demo_url(d) if d.get("anchor") else SITE + d["path"] + "#app",
        "name": d["name"] + " (Hardly Standard demo)",
        "description": d["about"],
        "abstract": d["summary"],
        "url": demo_url(d),
        "applicationCategory": "BusinessApplication",
        "operatingSystem": "Any",
        "browserRequirements": "Requires JavaScript",
        "isAccessibleForFree": True,
        "creator": {"@id": ORG_ID},
    }


def jsonld_tag(nodes):
    graph = {"@context": "https://schema.org", "@graph": [organization()] + list(nodes or [])}
    text = json.dumps(graph, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/")
    return f'<script type="application/ld+json">{text}</script>\n'

MARK = ('<svg viewBox="0 0 64 64" aria-hidden="true" focusable="false"><rect width="64" height="64" rx="14" fill="#ffd43b"/>'
        '<path d="M16 15H25V27H39V15H48V49H39V36H25V49H16V15Z" fill="#0f1420"/></svg>')

NAV = [
    ("/build", "What we build"),
    ("/apps", "Apps"),
    ("/small-builds", "Small builds"),
    ("/approach", "How we work"),
]



def nav_links(current):
    out = []
    for href, label in NAV:
        cur = ' aria-current="page"' if current == href else ""
        out.append(f'<li><a href="{href}"{cur}>{e(label)}</a></li>')
    return "".join(out)


def page(path, title, description, body, current=None, full_title=False, noindex=False, header="cobalt", fx=False, home_js=False, jsonld=None):
    doc_title = title if full_title else f"{title} | Hardly Standard"
    canonical = SITE + path
    # noindex pages (404, /sent) get no canonical: the 404 body is served at any missing URL.
    head_meta = '<meta name="robots" content="noindex">\n' if noindex else f'<link rel="canonical" href="{canonical}">\n'
    fx_tag = f'<script src="{asset("fx.js")}" defer></script>\n' if fx else ""
    if home_js:
        fx_tag += f'<script src="{asset("vendor/matter.min.js")}" defer></script>\n<script src="{asset("home.js")}" defer></script>\n'
    og_url = f'<meta property="og:url" content="{canonical}">\n' if not noindex else ""
    return f"""<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(doc_title)}</title>
<meta name="description" content="{e(description)}">
{head_meta}<meta name="theme-color" content="{'#2340d8' if header == 'cobalt' else '#0c1735'}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Hardly Standard">
<meta property="og:locale" content="en_US">
<meta property="og:title" content="{e(doc_title)}">
<meta property="og:description" content="{e(description)}">
{og_url}<meta property="og:image" content="{SITE}/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Hardly Standard: custom software, built around how you actually do it.">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="preload" href="/fonts/archivo-normal.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{asset("site.css")}">
<script src="{asset("site.js")}"></script>
{fx_tag}{jsonld_tag(jsonld)}{ANALYTICS}</head>
<body>
<a class="skip-link" href="#main">Skip to content</a>
<header class="site-header header-{header}">
  <div class="wrap">
    <a class="brand" href="/">{MARK}<span>Hardly Standard</span></a>
    <nav class="nav" aria-label="Main">
      <ul class="nav-desktop">{nav_links(current)}</ul>
      <a class="button button-signal nav-desktop" href="/start">Start a conversation</a>
      <details class="nav-toggle">
        <summary>Menu</summary>
        <div class="nav-panel">
          <ul>{nav_links(current)}<li><a href="/start">Start a conversation</a></li></ul>
        </div>
      </details>
    </nav>
  </div>
</header>
<main id="main">
{body}
</main>
<footer class="site-footer">
  <div class="wrap">
    <div>
      <a class="brand" href="/">{MARK}<span>Hardly Standard</span></a>
      <p>Custom software for ideas that don't fit an existing app</p>
      <p><a href="mailto:{EMAIL}">{EMAIL}</a></p>
    </div>
    <div>
      <ul>
        {nav_links(None)}
        <li><a href="/start">Contact</a></li>
        <li><a href="/accessibility">Accessibility</a></li>
      </ul>
      <p style="margin-top:1.2rem">© 2026 Hardly Standard LLC · <a href="/privacy">Privacy</a></p>
    </div>
  </div>
</footer>
</body>
</html>
"""


def closing(heading="Tell us what you want to build",
            text="Describe the idea, who it's for, and what you use today. We'll reply with questions, or a straight answer about whether custom software is the right fix."):
    return f"""<section class="closing" aria-labelledby="closing-title">
  <div class="wrap">
    <h2 id="closing-title">{e(heading)}</h2>
    <p>{e(text)}</p>
    <div class="actions"><a class="button button-ink" href="/start">Start a conversation</a><a class="button button-ghost" href="mailto:{EMAIL}">{EMAIL}</a></div>
  </div>
</section>"""


SYMPTOMS = [
    ("You've described the same app idea to friends for years.", "/build#apps", "Apps for your phone and the web"),
    ("The spreadsheet you built now has tabs, colors, and one person who understands it.", "/build#trackers", "Trackers and shared boards"),
    ("Three apps almost do what you want, and none of them does all of it.", "/build#apps", "Apps for your phone and the web"),
    ("Someone copies the same information from one app into another every week.", "/build#connections", "Connections between the services you use"),
    ("People keep choosing options that can't work together.", "/build#tools", "Tools that follow your rules"),
    ("Something you built a few years ago stopped working after an update.", "/software-maintenance", "Software maintenance"),
]


def sizes():
    return """<div class="sizes">
  <div class="size">
    <h3>Small build</h3>
    <p>One tool, one connection, or one step in a routine, with a clear finish line</p>
    <ul><li>A tightly bounded problem</li><li>Working software, not a strategy document</li><li>A clean handoff, with no follow-on project attached</li></ul>
  </div>
  <div class="size is-accent">
    <h3>Paid discovery</h3>
    <p>For apps with a lot of rules or several connected services, where guessing gets expensive. We map it before anyone builds.</p>
    <ul><li>The rules, the screens, and the services involved</li><li>Risks, assumptions, and constraints</li><li>A phased plan with realistic options</li></ul>
  </div>
  <div class="size">
    <h3>Larger build</h3>
    <p>A full app for the web or your phone, delivered in working pieces</p>
    <ul><li>Working software early and often</li><li>Built around the services you keep</li><li>Set up on accounts you own, with software maintenance agreed up front</li></ul>
  </div>
</div>"""


THINGS = [
    "Remind me three days before it's due",
    "Only show what my library has right now",
    "Split the cost between whoever showed up",
    "Work offline on the plane",
    "Keep my phone and laptop in sync",
    "Tell me when something changes",
    "Hide what I've already finished",
    "Let everyone see it, but only me change it",
]
SERVICES = ["iPhone", "Android", "The web", "Google Sheets", "Calendars", "Email", "Payments", "Maps", "Your own AI assistant", "The spreadsheet you started with"]


def marquee():
    def track(items, hidden=False):
        attr = ' aria-hidden="true"' if hidden else ""
        return f'<div class="mq-track"{attr}>' + "".join(f'<span class="mq-item">{e(i)}</span>' for i in items) + "</div>"
    return f"""<section class="marquee" aria-label="Examples of things people ask software to do">
  <p class="mq-label">Things people ask their software to do:</p>
  <div class="mq-row">{track(THINGS)}{track(THINGS, True)}</div>
  <div class="mq-row rev" aria-label="Places it runs and things it connects to">{track(SERVICES)}{track(SERVICES, True)}</div>
</section>"""


STORY = [
    ("Talk it through", "The rules come first, because that's where the real requirements are."),
    ("Sketch", "A few screens, agreed before anything is built"),
    ("First version", "Working software you can react to instead of a mockup"),
    ("Use it for real", "Changes come from people using it rather than from guessing."),
    ("Launch", "Shipped to the people who need it, on the devices they use"),
    ("Keep it current", "Updates and changes after launch, or a clean handoff"),
]


def story_panels():
    p1 = """<div class="panel" data-panel><div class="panel-head"><b>Talk it through</b><span>Pickup soccer league</span></div>
<div class="panel-sheet stagger">
<div class="prow"><span>Players</span><span>12, in one group chat</span></div>
<div class="prow"><span>Games</span><span>Saturdays, two fields</span></div>
<div class="prow"><span>Field cost</span><span>Split by who played</span></div>
<div class="prow"><span>Rain</span><span>Everyone hears fast</span></div>
</div><p class="panel-note">Four rules no existing app handles together</p></div>"""
    p2 = """<div class="panel" data-panel><div class="panel-head"><b>Sketch</b><span>Four screens</span></div>
<div class="stagger">
<div class="pchips"><span class="pchip on">Schedule</span><span class="pchip on">Who's in</span></div>
<div class="pchips" style="margin-top:.6rem"><span class="pchip on">Costs</span><span class="pchip on">Messages</span></div>
<div class="pchips" style="margin-top:.6rem"><span class="pchip off">Leaderboard</span><span class="pchip">Photos</span></div>
<p class="panel-note">The leaderboard waits for a later version, and everyone agrees on the rest first.</p>
</div></div>"""
    p3 = """<div class="panel" data-panel><div class="panel-head"><b>First version</b><span>Saturday, 9:00</span></div>
<div class="panel-sheet stagger">
<div class="prow"><span>Riverside field</span><span>9 in, 2 maybe</span></div>
<div class="prow"><span>North field</span><span>8 in, 1 out</span></div>
<div class="prow"><span>Field cost</span><span>$96.00</span></div>
<div class="prow total"><span>Per player</span><span>$5.65</span></div>
</div><p class="panel-note">Real enough to use this weekend</p></div>"""
    p4 = """<div class="panel" data-panel><div class="panel-head"><b>Use it for real</b><span>What people said</span></div>
<div class="map stagger">
<span class="hd">Feedback</span><span></span><span class="hd">Change</span>
</div>
<div class="map stagger" style="margin-top:.4rem">
<span class="from">Maybes never decide</span><span class="arr">→</span><span class="to">Friday reminder at 6pm</span>
<span class="from">No-shows still pay</span><span class="arr">→</span><span class="to">Split by who played</span>
<span class="from">Rain texts get missed</span><span class="arr">→</span><span class="to">Push alert to everyone</span>
</div><p class="panel-note">Every change came from a real Saturday</p></div>"""
    p5 = """<div class="panel" data-panel><div class="panel-head"><b>Launch</b><span>Version 1.0</span></div>
<div class="panel-sheet pick-list">
<div class="pl"><i></i><span>iPhone and Android</span><span class="bin">Ready</span></div>
<div class="pl"><i></i><span>Web version for laptops</span><span class="bin">Ready</span></div>
<div class="pl"><i></i><span>Invites to all 12 players</span><span class="bin">Sent</span></div>
<div class="pl"><i></i><span>Backups</span><span class="bin">On</span></div>
</div><span class="stamp">Live</span><p class="panel-note">Out of the group chat and into an app</p></div>"""
    p6 = """<div class="panel" data-panel><div class="panel-head"><b>Keep it current</b><span>After launch</span></div>
<div class="panel-sheet stagger">
<div class="prow"><span>New season, new field</span><span>Updated</span></div>
<div class="prow"><span>Phone update tested</span><span>Passed</span></div>
<div class="prow"><span>Leaderboard</span><span>Added</span></div>
<div style="margin-top:.8rem"><span class="badge-ok">Up to date</span></div>
</div><p class="panel-note">Software maintenance, or a clean handoff if you'd rather take it from there</p></div>"""
    return p1 + p2 + p3 + p4 + p5 + p6


def story():
    steps = "".join(f'<li data-step><button type="button"><span>{e(t)}<small>{e(d)}</small></span></button></li>' for t, d in STORY)
    return f"""<section class="story" data-story id="build-story" aria-labelledby="story-title">
  <div class="story-sticky">
    <div class="wrap story-grid">
      <div>
        <h2 id="story-title">One idea, start to finish</h2>
        <div style="position:relative"><span class="story-progress" data-progress aria-hidden="true"></span><ol class="story-steps">{steps}</ol></div>
        {demo_about("story")}
      </div>
      <div class="story-stage">{story_panels()}</div>
    </div>
  </div>
</section>"""


def work_grid(which="work"):
    kind = {k["slug"]: k for k in KINDS}

    def viz_tile(slug, span=False):
        k = kind[slug]
        return f"""<article class="work-tile{' span2' if span else ''}">
  <div class="work-media"><div class="viz" data-viz="{k['viz']}" role="img" aria-label="Animated example: {e(k['title'].lower())}"></div></div>
  <div class="work-cap"><span class="work-kind">Live example</span><h3><a href="/build#{slug}">{e(k['title'])}</a></h3><p>{e(k['short'])}</p></div>
</article>"""

    def img_tile(href, img, alt, title, text, kind_label, span=False, size=(1440, 1080), center=False):
        return f"""<article class="work-tile{' span2' if span else ''}">
  <a class="work-media{' media-center' if center else ''}" href="{href}" aria-label="{e(title)}"><img src="{img}" alt="{e(alt)}" width="{size[0]}" height="{size[1]}" loading="lazy" decoding="async"></a>
  <div class="work-cap"><span class="work-kind prod">{e(kind_label)}</span><h3><a href="{href}">{e(title)}</a></h3><p>{e(text)}</p></div>
</article>"""

    if which == "products":
        tiles = [
            """<article class="work-tile">
  <div class="work-media"><div class="viz" data-viz="endpaper" role="img" aria-label="Interactive example of Endpaper, a household reading log"></div></div>
  <div class="work-cap"><span class="work-kind prod">Live at myendpaper.com</span><h3><a href="/apps/endpaper">Endpaper</a></h3><p>A household reading log with Libby availability, a feed of what the people you follow are reading, and a connector for your own AI assistant</p></div>
</article>""",
            img_tile("/apps/awayfold", "/products/awayfold-plan.webp", "A fictional trip in Awayfold's shared-plan view.",
                     "Awayfold", "A shared trip plan that helps when the trip goes wrong", "Live product"),
            img_tile("/apps/summers-end", "/products/summers-end-card.webp", "The player and a neighbor outside her cottage on an autumn morning in Summer's End.",
                     "Summer's End", "A cozy farming and town-life game for the phone, set over one year in a small town", "In development", center=True),
        ]
    else:
        tiles = [viz_tile("tools"), viz_tile("trackers"), viz_tile("connections", span=True)]
    return f'<div class="work">{"".join(tiles)}</div>'


def home():
    import json
    stage_data = {
        "what": {k["slug"]: {"label": k["label"], "viz": k["viz"], "who": k["who"], "title": k["title"], "short": k["short"],
                             "href": f"/build#{k['slug']}", "link": f"How we build {k['label']}",
                             "ms": 16000 if k["viz"] == "endpaper" else 11000} for k in KINDS},
        "who": {k: line for k, _, line in WHO},
    }
    what_opts = "".join(f'<option value="{k["slug"]}">{e(k["label"])}</option>' for k in KINDS)
    who_opts = "".join(f'<option value="{k}">{e(label)}</option>' for k, label, _ in WHO)
    first = KINDS[0]
    symptoms = "".join(f'<li tabindex="0">{e(t)}<span class="fix">What fixes it<a href="{href}">{e(name)}</a></span></li>' for t, href, name in SYMPTOMS)
    body = f"""<section class="hero hero-v3">
  <div class="wrap">
    <h1 class="visually-hidden">Hardly Standard builds custom software: apps for your phone and the web, tools that follow your rules, shared trackers, and connections between the services you already use.</h1>
    <p class="sentence">We build <span class="pick"><select id="pick-what" aria-label="What we build">{what_opts}</select></span> for <span class="nowrap"><span class="pick"><select id="pick-who" aria-label="Who it's for">{who_opts}</select></span></span></p>
    <p class="who-line" data-who-line aria-live="polite">{e(WHO[0][2])}</p>
    <div class="actions">
      <a class="button button-signal" href="/start">Start a conversation</a>
      <a class="button button-ghost" href="/build">Everything we build</a>
    </div>
    <div class="stage-wrap">
      <div class="stage-caption" data-stage-caption aria-live="polite"><h2>{e(first['title'])}</h2><p>{e(first['short'])}</p><a class="stage-link" href="/build#{first['slug']}">How we build {e(first['label'])}</a></div>
      <div class="stage" data-stage><div class="viz" data-viz="{first['viz']}" role="img" aria-label="Animated example: {e(first['title'].lower())}"></div></div>
    </div>
  </div>
  <script type="application/json" id="stage-data">{json.dumps(stage_data)}</script>
</section>

{marquee()}

<section class="section section-light" aria-labelledby="symptoms-title">
  <div class="wrap pile-grid">
    <div>
      <h2 id="symptoms-title">What usually brings people here</h2>
      <p style="margin-top:1.2rem;color:var(--ink-2);font-size:1.12rem">Off-the-shelf software assumes everyone does things the same way. These are the places that assumption breaks first.</p>
      <p class="pile-hint" data-pile-hint hidden>Go ahead, throw them around.</p>
    </div>
    <ul class="pile" data-pile>{symptoms}</ul>
  </div>
</section>

{story()}

<section class="section section-work" aria-labelledby="work-title">
  <div class="wrap">
    <div class="section-head">
      <h2 id="work-title">Work you can try</h2>
      <p>Working examples of the kinds of software we build, all running in your browser, so click around</p>
    </div>
    {work_grid()}
  </div>
</section>

<section class="section section-work section-products" aria-labelledby="products-title">
  <div class="wrap">
    <div class="section-head">
      <h2 id="products-title">Apps we make</h2>
      <p>We build and run these ourselves, and keeping them working for real people is how we know what software needs after launch</p>
    </div>
    {work_grid("products")}
  </div>
</section>

<section class="section section-white" aria-labelledby="side-title">
  <div class="wrap statement">
    <h2 id="side-title">Built around how you actually do it</h2>
    <div class="body">
      <p>Most software asks you to work the way it was designed. We start from how you already do the thing, including the exceptions, and build software that fits it, whether that's an app for your phone, a tool with rules of its own, or a connection between services you already use.</p>
      <p>Every project starts with a conversation and is sized to the idea, and we don't publish prices because scope drives cost. What we build runs on accounts you own. Once it ships, we can keep it updated and fixed for a monthly fee, or hand it off with everything you need to look after it yourself.</p>
      <p><a href="/approach">How we work, including the technical details</a><br><a href="/software-maintenance">Software maintenance</a></p>
    </div>
  </div>
</section>

{closing()}"""
    return page("/", "Hardly Standard: Custom Software and Apps",
                "Custom software built around how you actually do things, from apps for your phone and the web to tools, trackers, and connections between the services you already use.",
                body, current="/", full_title=True, fx=True, home_js=True,
                jsonld=[{"@type": "WebSite", "@id": SITE + "/#website", "name": "Hardly Standard", "url": SITE + "/", "publisher": {"@id": ORG_ID}},
                        demo_app("story")])


def hero(h1, lede, crumb=None, extra=""):
    c = f'<p class="crumb"><a href="{crumb[0]}">{e(crumb[1])}</a></p>' if crumb else ""
    return f"""<section class="section-cobalt page-hero">
  <div class="wrap">
    {c}<h1>{e(h1)}</h1>
    <p class="lede">{e(lede)}</p>{extra}
  </div>
</section>"""


DEMO_FOR_VIZ = {"endpaper": "endpaper", "configurator": "configurator", "board": "board", "pipeline": "pipeline"}


def build_page():
    sections = []
    for i, k in enumerate(KINDS):
        bg = "section-light" if i % 2 == 0 else "section-white"
        key = DEMO_FOR_VIZ[k["viz"]]
        sections.append(f"""<section class="section {bg}" id="{k['slug']}" aria-labelledby="{k['slug']}-title">
  <div class="wrap split-kind">
    <div>
      <h2 id="{k['slug']}-title">{e(k['title'])}</h2>
      <p class="kind-body">{e(k['body'])}</p>
    </div>
    <div class="demo-wrap">
      <div class="viz" data-viz="{k['viz']}" role="img" aria-label="Animated example: {e(k['title'].lower())}" aria-describedby="about-{key}"><p>An animated example of {e(k['title'].lower())}.</p></div>
      {demo_about(key)}
    </div>
  </div>
</section>""")
    body = f"""{hero("What we build", "Custom software for ideas that don't fit an existing app, built around how you actually do things and around the services you already use")}
{"".join(sections)}
<section class="section section-navy">
  <div class="wrap band">
    <h2 style="color:#fff">Not on the list?</h2>
    <div class="body">
      <p style="color:var(--on-dark)">These are the patterns we see most. If you have an idea that doesn't fit the software you can buy, it's probably something we can help with.</p>
      <p><a href="/start" style="color:#fff">Describe it to us</a></p>
    </div>
  </div>
</section>
{closing()}"""
    service = {
        "@type": "Service",
        "@id": SITE + "/build#service",
        "name": "Custom software development",
        "serviceType": "Custom software development",
        "description": "Custom apps for the phone and the web, tools that follow your rules, shared trackers, and connections between the services you already use.",
        "url": SITE + "/build",
        "provider": {"@id": ORG_ID},
    }
    return page("/build", "Custom Software and App Development | Hardly Standard",
                "Custom apps for your phone and the web, tools that follow your rules, shared trackers, and connections between the services you already use, each with a live demo.",
                body, current="/build", fx=True, full_title=True,
                jsonld=[service] + [demo_app(DEMO_FOR_VIZ[k["viz"]]) for k in KINDS if DEMO_FOR_VIZ[k["viz"]] != "endpaper"]
                + [breadcrumbs(("/build", "What we build"))])


def small_builds():
    scenarios = [
        ("The spreadsheet that became an app",
         "It started as a simple sheet. Now it has tabs, formulas, color codes, and one person who understands it. We turn it into a small app that does the same job without the fragile parts."),
        ("Two apps that should talk to each other",
         "Something happens in one app, and someone copies it into another by hand. We build the connection and leave both apps alone."),
        ("The calculation you do in your head",
         "You run the same numbers every time someone asks, whether that's splitting a cost, building a schedule, or working out what something will take. We turn it into a tool anyone can use."),
        ("The app that almost works",
         "An existing app covers most of what you need, and the rest is a workaround. Where the app allows add-ons or connections, we build the missing piece instead of replacing everything."),
    ]
    items = "".join(f'<section><h3>{e(t)}</h3><p>{e(d)}</p></section>' for t, d in scenarios)
    body = f"""{hero("Small builds", "Not every idea needs a big project. A lot of useful work is one tool, one connection, or one fixed step in a routine, with a clear finish line.")}
<section class="section section-navy" aria-labelledby="scen-title">
  <div class="wrap">
    <div class="section-head"><h2 id="scen-title" style="color:#fff">Typical small builds</h2></div>
    <div class="notes">{items}</div>
  </div>
</section>
<section class="section section-light">
  <div class="wrap">
    <div class="band">
      <h2>What you get</h2>
      <div class="body"><ul>
        <li>One clearly bounded problem, agreed before work starts</li>
        <li>Working software at the end, not a recommendations deck</li>
        <li>A clean handoff, with documentation someone else could maintain from</li>
      </ul></div>
    </div>
    <div class="band">
      <h2>Small stays small</h2>
      <div class="body"><p>A small build isn't a down payment on a larger project. If the problem turns out to be bigger than it looked, we'll tell you before the work changes shape, and you decide what happens next.</p></div>
    </div>
    <div class="band">
      <h2>After it ships</h2>
      <div class="body"><p>A small build runs on accounts you own from the start. Once it's handed off, you can look after it yourself with the documentation and 90 days of bug-fix coverage, or have us keep it updated and fixed for a monthly fee. Either way, that's a separate choice from the build itself.</p><p><a href="/software-maintenance">What software maintenance covers</a></p></div>
    </div>
  </div>
</section>
{closing("Have one thing that needs fixing?", "Tell us what it is, who deals with it today, and what happens when it goes wrong.")}"""
    return page("/small-builds", "Small builds",
                "Focused builds for one thing that needs fixing: a spreadsheet that outgrew itself, two apps that should talk, or a calculation only one person can do.",
                body, current="/small-builds")


def approach():
    body = f"""{hero("How we work", "We learn how you actually do the thing before deciding what to build, recommend the smallest project that solves the problem, and make sure someone owns the software after it ships.")}
<section class="section section-light" aria-labelledby="steps-title">
  <div class="wrap">
    <div class="section-head"><h2 id="steps-title">How a project runs</h2></div>
    <ol class="steps">
      <li><h3>A conversation</h3><div class="body"><p>You tell us what the idea is, who it's for, and what you use today. We tell you honestly whether custom software is the answer. Sometimes an existing app, a setting you haven't found, or a simpler routine solves it, and we'll say so.</p></div></li>
      <li><h3>Discovery, when it's needed</h3><div class="body"><p>Some ideas are clear enough to scope in a conversation. Others, like apps with a lot of rules or several connected services, need the details mapped first. That's a paid, fixed piece of work with its own deliverables:</p><ul><li>The rules, the screens, and the services involved, written down</li><li>Risks, assumptions, and constraints</li><li>A phased plan with realistic options</li></ul></div></li>
      <li><h3>Build in working pieces</h3><div class="body"><p>You see working software early, and decisions get made against something real instead of a mockup. We build around the services you keep and replace only the part that can't do the job.</p></div></li>
      <li><h3>Handoff and care</h3><div class="body"><p>Every build ends with the software running on accounts you own and documentation someone else could work from. From there you choose who keeps it current. We can keep it updated and fixed for a monthly fee, releasing new versions as iOS and Android change, as the apps it connects to change, and as you think of improvements. If you'd rather take it from there, the handoff comes with 90 days of bug-fix coverage.</p><p><a href="/software-maintenance">What software maintenance covers</a></p></div></li>
    </ol>
  </div>
</section>
<section class="section section-white" aria-labelledby="sizes-title">
  <div class="wrap">
    <div class="section-head"><h2 id="sizes-title">Project sizes</h2><p>A small win can stay small. A larger project can grow out of a sound first decision. Neither is bait for the other.</p></div>
    {sizes().replace('class="size"', 'class="size" style="background:var(--paper)"')}
  </div>
</section>
<section class="section section-navy">
  <div class="wrap">
    <div class="band">
      <h2 style="color:#fff">Pricing</h2>
      <div class="body"><p>We don't publish prices, because scope drives cost and we'd rather understand the idea before putting a number on it. Once we do, you get a written scope and a fixed price or a clear estimate, depending on the work.</p></div>
    </div>
  </div>
</section>
<section class="section section-light" id="technical" aria-labelledby="tech-title">
  <div class="wrap">
    <div class="section-head"><h2 id="tech-title">Technical details</h2><p>How the software connects to what you already use, who can get into it, and where it runs</p></div>
    <div class="notes">
      <section><h3>Works with what you already use</h3><p>We connect to the services you already rely on, like spreadsheets, calendars, email, payment providers, and other apps, through whatever they support, including APIs, webhooks, and scheduled file exchanges.</p></section>
      <section><h3>Rules and records</h3><p>Rules live in code or in a simple settings screen, depending on how often they change. Anything consequential the software does is recorded with who did it, when, and why.</p></section>
      <section><h3>Sign-in and permissions</h3><p>People sign in with an email code, a passkey, or an account they already have, and permissions follow who should see and change what rather than all or nothing.</p></section>
      <section><h3>Security</h3><p>Access is least-privilege, secrets stay out of the code, connections are encrypted, and anything that touches money or personal data leaves an audit trail.</p></section>
      <section><h3>Where it runs</h3><p>The software runs on accounts you own, such as your cloud hosting, your domain, and your app store listing. We set those up with you and deploy to them, and the documentation and deployment scripts are yours whether or not we keep maintaining it.</p></section>
      <section><h3>Stack</h3><p>Usually TypeScript or Python on PostgreSQL, deployed to mainstream cloud platforms, and chosen for the problem and for whoever maintains it next.</p></section>
    </div>
  </div>
</section>
{closing()}"""
    return page("/approach", "How we work",
                "Start with a conversation, map the details when it matters, build in working pieces, and hand off software someone can own.",
                body, current="/approach")


def software_maintenance():
    changes = [
        "Your phone's operating system updates, and the app needs to keep up.",
        "A service the software connects to changes how it works.",
        "You find a feature you didn't know you needed until you used the first version.",
        "More people start using it than you planned for.",
    ]
    body = f"""{hero("Software changes after it ships, and it should change easily",
                 "New versions of iOS and Android come out, the apps yours connects to change, and you'll think of things once you're using it. What we build runs on accounts you own, and we can keep it updated and fixed for a monthly fee, so changes go through people who already know how it works. It's optional, and a clean handoff is always available instead.",
                 crumb=("/approach", "How we work"))}
<section class="section section-light">
  <div class="wrap">
    <div class="band">
      <h2>What changes after launch</h2>
      <div class="body"><ul>{"".join(f"<li>{e(c)}</li>" for c in changes)}</ul>
        <p>Each of these is small on its own, but when no one keeps the software current, it starts to drift, and people go back to the workaround it replaced.</p></div>
    </div>
  </div>
</section>
<section class="section section-white">
  <div class="wrap">
    <div class="band">
      <h2>What software maintenance covers</h2>
      <div class="body">
        <p>Software maintenance covers the code we wrote for you, and not your devices, your accounts, or anyone else's software. It runs on accounts you own, and we keep it updated and fixed for a monthly fee. When something needs to change, you tell us and we release a new version, whether that's a new feature, an update for a new iOS or Android release, or a connection that needs adjusting. You deal with the same people who built it, so every change starts from someone who already knows how it works and why it was built that way.</p>
        <p>What's included is agreed with you before handoff, so it's clear before you depend on it. Because the accounts are yours, the software stays where it is if you ever stop.</p>
      </div>
    </div>
  </div>
</section>
<section class="section section-light">
  <div class="wrap">
    <div class="band">
      <h2>If you'd rather take it from there</h2>
      <div class="body"><p>A clean handoff is a real option. The software is already on your accounts, and you get documentation someone else could maintain from and the deployment scripts, plus 90 days of bug-fix coverage after handoff.</p></div>
    </div>
    <div class="band">
      <h2>How it fits with a small build</h2>
      <div class="body"><p>Software maintenance isn't a follow-on project, and a small build doesn't come with one attached. It's a choice you make at handoff about who keeps the software current, and it covers changes to what was built rather than quietly growing it. If a change turns into new work, we'll say so before it starts, the same way we do during a build.</p>
        <p><a href="/small-builds">Small builds</a></p></div>
    </div>
  </div>
</section>
{closing("Thinking about what happens after launch?", "Tell us what you're building, or what you already have, and we'll talk through whether software maintenance makes sense for it.")}"""
    url = "/software-maintenance"
    service = {
        "@type": "Service",
        "@id": SITE + url + "#service",
        "name": "Software maintenance",
        "serviceType": "Software maintenance",
        "description": "Optional ongoing updates and fixes for the custom software Hardly Standard builds, which runs on accounts the client owns, keeping it current as iOS, Android, and the apps it connects to change.",
        "url": SITE + url,
        "provider": {"@id": ORG_ID},
    }
    return page(url, "Software Maintenance After Launch | Hardly Standard",
                "Optional software maintenance for the apps and tools we build. They run on accounts you own, and we keep them updated and fixed as iOS, Android, and the apps they connect to change.",
                body, full_title=True, jsonld=[service, breadcrumbs(("/approach", "How we work"), (url, "Software maintenance"))])


def apps_page():
    cards = []
    for p in PRODUCTS:
        if p.get("viz"):
            cards.append(f"""<article class="card card-wide">
  <div class="viz" data-viz="{p['viz']}" role="img" aria-label="Interactive example of {e(p['name'])}"></div>
  <h2><a href="/apps/{p['slug']}">{e(p['name'])}</a></h2>
  <p>{e(p['summary'])}</p>
</article>""")
            continue
        img, alt = p.get("card") or (p["images"][1] if len(p["images"]) > 1 else p["images"][0])
        cards.append(f"""<article class="card">
  <a class="shot" href="/apps/{p['slug']}" aria-label="{e(p['name'])}"><img src="/products/{img}" alt="{e(alt)}" width="1440" height="1080" loading="lazy" decoding="async"></a>
  <h2><a href="/apps/{p['slug']}">{e(p['name'])}</a></h2>
  <p>{e(p['summary'])}</p>
</article>""")
    body = f"""{hero("Apps we make", "These are apps we build and run ourselves. They deal with the same problems any custom software does, like messy input, rules that have to hold up, and people who need the app to keep working when circumstances change.")}
<section class="section section-light" aria-label="Apps">
  <div class="wrap cards">{"".join(cards)}</div>
</section>
{closing()}"""
    return page("/apps", "Apps",
                "Apps Hardly Standard builds and runs: Endpaper, a household reading log, Awayfold, a shared trip plan for when the trip goes wrong, and Summer's End, a cozy life sim for the phone.",
                body, current="/apps", fx=True, jsonld=[breadcrumbs(("/apps", "Apps"))])


def product_page(p):
    if p.get("viz"):
        shots = f'<div class="viz viz-feature" data-viz="{p["viz"]}" role="img" aria-label="Interactive example of {e(p["name"])}"></div><p class="viz-caption">A sample household with invented books and readers</p>' + demo_about("endpaper", ' id="demo"')
    else:
        w, h = p.get("image_size", (1440, 1080))
        shots = "".join(
            f'<figure style="margin:0 0 2rem"><div class="shot shot-flat"><img src="/products/{img}" alt="{e(alt)}" width="{w}" height="{h}" loading="{"eager" if i == 0 else "lazy"}" decoding="async"></div></figure>'
            for i, (img, alt) in enumerate(p["images"]))
    notes = "".join(f"<section><h3>{e(t)}</h3><p>{e(d)}</p></section>" for t, d in p["notes"])
    links = ""
    if p.get("link"):
        links += f' <a class="chip chip-link" href="{p["link"]}">Visit {e(p["name"])}</a>'
    if p.get("app_store"):
        links += f' <a class="chip chip-link" href="{p["app_store"]}">Get it on the App Store</a>'
    body = f"""<section class="section-navy page-hero">
  <div class="wrap">
    <p class="crumb"><a href="/apps">Apps</a></p>
    <h1 style="color:#fff">{e(p["name"])}</h1>
    <p class="lede" style="color:var(--on-dark)">{e(p["intro"])}</p>
    <span class="chip">{e(p["status"])}</span>{links}
  </div>
</section>
<section class="section section-navy tight">
  <div class="wrap" style="max-width:1020px">{shots}</div>
</section>
<section class="section section-light" aria-labelledby="eng-title">
  <div class="wrap">
    <div class="section-head"><h2 id="eng-title">How it's built</h2></div>
    <div class="notes">{notes}</div>
  </div>
</section>
<section class="section section-white">
  <div class="wrap band">
    <h2>{e(p["bridge_title"])}</h2>
    <div class="body"><p>{e(p["bridge"])}</p><p><a href="/build">What we build for other people</a></p></div>
  </div>
</section>
{closing()}"""
    url = f"/apps/{p['slug']}"
    app = {
        "@type": "SoftwareApplication",
        "@id": SITE + url + "#app",
        "name": p["name"],
        "description": p["description"],
        "applicationCategory": p["app_category"],
        "operatingSystem": p.get("os", "Web"),
        "url": p.get("link") or SITE + url,
        "mainEntityOfPage": SITE + url,
        "creator": {"@id": ORG_ID},
        "publisher": {"@id": ORG_ID},
    }
    return page(url, p["name"], p["description"], body, current="/apps", header="navy", fx=bool(p.get("viz")),
                jsonld=[app, breadcrumbs(("/apps", "Apps"), (url, p["name"]))])


def inquiry_form(accessibility=False):
    org = ('<input type="hidden" name="organization" value="Website accessibility report">' if accessibility else
           '<div class="field"><label for="inquiry-organization">Project or group name <span>(optional)</span></label>'
           '<input id="inquiry-organization" name="organization" type="text" maxlength="200"></div>')
    problem_label = "Describe the accessibility issue" if accessibility else "What do you need help with?"
    hint_id = "problem-hint"
    hint = ("Include the page and what got in your way." if accessibility else
            "A few sentences is enough: what the idea is, who it's for, and what you use today.")
    return f"""<div class="inquiry">
  <form data-inquiry action="/api/inquiry" method="post" novalidate>
    <fieldset>
      <legend class="visually-hidden">{"Accessibility report" if accessibility else "Inquiry"}</legend>
      <p class="form-error" role="alert" tabindex="-1" hidden></p>
      <div class="field"><label for="inquiry-email">Your email</label><input id="inquiry-email" name="email" type="email" required maxlength="254" autocomplete="email"></div>
      {org}
      <div class="field"><label for="inquiry-problem">{problem_label}</label><textarea id="inquiry-problem" name="problem" required minlength="10" maxlength="4000" aria-describedby="{hint_id}" data-hint="{hint_id}"></textarea><p class="field-hint" id="{hint_id}">{hint}</p></div>
      <div class="honeypot" aria-hidden="true"><label for="inquiry-website">Leave this field empty</label><input id="inquiry-website" name="website" type="text" tabindex="-1" autocomplete="off"></div>
      <button class="button button-cobalt" type="submit">Send message</button>
    </fieldset>
  </form>
  <p class="form-fallback">Prefer email? <a href="mailto:{EMAIL}">{EMAIL}</a></p>
</div>"""


def start():
    body = f"""{hero("Start a conversation", "Tell us what you want to build, fix, or connect. We'll read it and reply by email, usually with a few questions.")}
<section class="section section-light">
  <div class="wrap form-layout">
    {inquiry_form()}
    <aside class="aside" aria-labelledby="helps-title">
      <h2 id="helps-title">What helps</h2>
      <ul>
        <li>What the idea is and who it's for</li>
        <li>What you use today: apps, spreadsheets, or nothing yet</li>
        <li>What goes wrong, and what it costs when it does</li>
      </ul>
      <p style="margin-top:1rem">A rough description is fine, and we'll ask about the rest.</p>
    </aside>
  </div>
</section>"""
    return page("/start", "Start a conversation",
                "Tell Hardly Standard about the app, tool, or connection you want built, and we'll reply by email.", body)


def accessibility():
    body = f"""{hero("Accessibility", "This website should work for everyone who needs it. We build it to work with assistive technologies, keyboard navigation, browser zoom, and reduced-motion and contrast preferences. Animations stop when your system asks for reduced motion.")}
<section class="section section-light">
  <div class="wrap form-layout">
    <div>
      <h2 style="font-size:2rem;margin-bottom:1rem">Report a problem</h2>
      <p style="margin-bottom:1.5rem;max-width:56ch">If something on the site gets in your way, tell us the page and what happened. You don't need to be a customer to contact us.</p>
      {inquiry_form(accessibility=True)}
    </div>
  </div>
</section>"""
    return page("/accessibility", "Accessibility",
                "How to report an accessibility barrier on the Hardly Standard website.", body)


def privacy():
    # Keep this true: it describes the inquiry flow in worker/index.js (Cloudflare Worker -> Resend -> the
    # Google Workspace inbox) and the cookieless Cloudflare Web Analytics beacon. Update it if either changes.
    body = f"""<section class="section section-light">
  <div class="wrap"><div class="privacy">
    <h1>Privacy</h1>
    <p>Hardly Standard LLC operates hardlystandard.com. When you send an inquiry, we collect what you enter in the form, which is your email address, a project or group name if you give one, and your message, and use it only to reply to you and discuss your project. We don't sell it, share it for marketing, or add you to a mailing list. Inquiries are delivered through Cloudflare, Resend, and Google Workspace and kept only as long as they're useful for that conversation. The site doesn't set cookies, and it counts visits with Cloudflare Web Analytics, which doesn't use cookies or track you across other sites. To have your inquiry deleted, email <a href="mailto:{EMAIL}">{EMAIL}</a>.</p>
    <p class="fine">Last updated: November 28, 2026</p>
  </div></div>
</section>"""
    return page("/privacy", "Privacy", "How Hardly Standard LLC handles what you send through the inquiry form.", body)


def sent():
    body = hero("Thanks, we have your message", "We'll read it and reply to the email address you gave us.", extra='<div class="actions"><a class="button button-signal" href="/">Back to the home page</a></div>')
    return page("/sent", "Message sent", "Your message was sent.", body, noindex=True)


def not_found():
    body = hero("That page isn't here.", "It may have moved when the site was reorganized.", extra='<div class="actions"><a class="button button-signal" href="/build">What we build</a><a class="button button-ghost" href="/">Home page</a></div>')
    return page("/404", "Page not found", "Page not found.", body, noindex=True)


def write(rel, content):
    path = os.path.join(OUT, rel)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8") as f:
        f.write(content)


def llms_txt():
    line = lambda title, url, desc: f"- [{title}]({url}): {desc}"
    out = ["# Hardly Standard", "",
           "> Hardly Standard LLC builds custom software: apps for the phone and the web, tools that follow your rules, shared trackers, and connections between the services you already use. It also builds and runs its own apps, including Endpaper, Awayfold, and Summer's End.",
           "",
           "The interactive demos on this site run in the browser with invented data, and each one has a plain-text description on the page that hosts it. Projects start as a conversation, and no prices are published.",
           "", "## What we build", ""]
    out += [line(k["title"], f"{SITE}/build#{k['slug']}", k["short"]) for k in KINDS]
    out += [line("Small builds", f"{SITE}/small-builds", "One tool, one connection, or one fixed step in a routine, with a clear finish line"),
            line("Everything we build", f"{SITE}/build", "All of the above, each with a live demo")]
    out += ["", "## Demos", ""]
    out += [line(d["name"], demo_url(d), d["summary"]) for d in DEMOS]
    out += ["", "## How we work", "",
            line("How we work", f"{SITE}/approach", "Projects start with a conversation, discovery is a paid, fixed piece of work when the details need mapping, builds arrive in working pieces, and every handoff includes documentation and an owner"),
            line("Software maintenance", f"{SITE}/software-maintenance", "Optional updates and fixes for the software we built, which runs on accounts you own, keeping it current as iOS, Android, and the apps it connects to change, or a clean handoff with 90 days of bug-fix coverage")]
    out += ["", "## Apps", ""]
    out += [line(p["name"], f"{SITE}/apps/{p['slug']}", p["llms"]) for p in PRODUCTS]
    out += ["", "## Contact", "",
            line("Start a conversation", f"{SITE}/start", "Describe the idea, who it's for, and what you use today, and we reply by email"),
            line("Email", f"mailto:{EMAIL}", EMAIL)]
    out += ["", "## Optional", "",
            line("Apps overview", f"{SITE}/apps", "The apps we build and run ourselves"),
            line("Accessibility", f"{SITE}/accessibility", "How to report an accessibility barrier on this site"),
            line("Privacy", f"{SITE}/privacy", "What the inquiry form collects, where it goes, and how to have it deleted"),
            line("Sitemap", f"{SITE}/sitemap.xml", "Every indexable page")]
    return "\n".join(out) + "\n"


def sitemap(paths):
    urls = "".join(f"  <url><loc>{SITE}{p}</loc></url>\n" for p in paths)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n'


def main():
    if os.path.exists(OUT):
        shutil.rmtree(OUT)
    shutil.copytree(PUBLIC, OUT)
    # (url path, output file, builder). Every indexable page lands in the sitemap.
    pages = [("/", "index.html", home), ("/build", "build.html", build_page),
             ("/apps", "apps.html", apps_page)]
    pages += [(f"/apps/{p['slug']}", f"apps/{p['slug']}.html", lambda p=p: product_page(p)) for p in PRODUCTS]
    pages += [("/small-builds", "small-builds.html", small_builds), ("/approach", "approach.html", approach),
              ("/software-maintenance", "software-maintenance.html", software_maintenance),
              ("/start", "start.html", start), ("/accessibility", "accessibility.html", accessibility),
              ("/privacy", "privacy.html", privacy)]
    for _, rel, build in pages:
        write(rel, build())
    write("sent.html", sent())
    write("404.html", not_found())
    write("sitemap.xml", sitemap([path for path, _, _ in pages]))
    write("llms.txt", llms_txt())
    print("built", OUT)


if __name__ == "__main__":
    main()
