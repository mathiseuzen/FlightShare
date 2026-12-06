"""Rebuild report/slides.pptx in the FlightShare look (tokens from frontend/src/styles.css).
Run: python build_slides.py   (icons first: python render_icons.py). Then export.ps1 for PDF/PNG."""
import copy, pathlib
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE, MSO_CONNECTOR
from pptx.enum.text import PP_ALIGN, MSO_ANCHOR
from pptx.enum.dml import MSO_LINE
from pptx.oxml.ns import qn
from lxml import etree

HERE = pathlib.Path(__file__).resolve().parent
ICONS = HERE / "icons"
OUT = HERE.parent / "slides.pptx"

# Tokens (frontend/src/styles.css :root)
TEXT, MUTED, BG, SURFACE, BORDER = "0B1F4B", "4A5568", "F5F7FB", "FFFFFF", "D5DBE8"
PRIMARY, PRIMARY_DARK, INFO_BG, NEUTRAL_BG = "0057D9", "00439F", "E6EEFC", "E8ECF4"
SUCCESS, SUCCESS_BG, PROMO_BG = "0B6B3A", "E3F6EA", "C8FBD0"
FONT, FONT_B = "Segoe UI", "Segoe UI Semibold"
W, H, M = 13.333, 7.5, 0.7
TOTAL = 10

def rgb(h): return RGBColor.from_string(h)

prs = Presentation()
prs.slide_width, prs.slide_height = Emu(12191695), Emu(6858000)
BLANK = prs.slide_layouts[6]

def shape(s, kind, x, y, w, h, fill=None, line=None, lw=1, radius=None):
    sh = s.shapes.add_shape(kind, Inches(x), Inches(y), Inches(w), Inches(h))
    sh.shadow.inherit = False
    if fill: sh.fill.solid(); sh.fill.fore_color.rgb = rgb(fill)
    else: sh.fill.background()
    if line: sh.line.color.rgb = rgb(line); sh.line.width = Pt(lw)
    else: sh.line.fill.background()
    if radius is not None and kind == MSO_SHAPE.ROUNDED_RECTANGLE:
        sh.adjustments[0] = min(0.5, radius / min(w, h))
    return sh

def rect(s, x, y, w, h, fill=None, line=None, lw=1): return shape(s, MSO_SHAPE.RECTANGLE, x, y, w, h, fill, line, lw)
def rrect(s, x, y, w, h, fill=None, line=None, r=0.14, lw=1): return shape(s, MSO_SHAPE.ROUNDED_RECTANGLE, x, y, w, h, fill, line, lw, r)
def oval(s, x, y, w, h, fill): return shape(s, MSO_SHAPE.OVAL, x, y, w, h, fill)

def text(s, x, y, w, h, t, size=20, color=TEXT, bold=False, align="l", anchor="t", line_spacing=None):
    """t: str or list of (str) lines; bold uses the Semibold face (no synthetic bold)."""
    tb = s.shapes.add_textbox(Inches(x), Inches(y), Inches(w), Inches(h))
    tf = tb.text_frame; tf.word_wrap = True
    tf.margin_left = tf.margin_right = tf.margin_top = tf.margin_bottom = 0
    tf.vertical_anchor = {"t": MSO_ANCHOR.TOP, "m": MSO_ANCHOR.MIDDLE, "b": MSO_ANCHOR.BOTTOM}[anchor]
    for i, ln in enumerate(t if isinstance(t, list) else [t]):
        p = tf.paragraphs[0] if i == 0 else tf.add_paragraph()
        p.alignment = {"l": PP_ALIGN.LEFT, "c": PP_ALIGN.CENTER, "r": PP_ALIGN.RIGHT}[align]
        if line_spacing: p.line_spacing = line_spacing
        r = p.add_run(); r.text = ln
        f = r.font; f.size = Pt(size); f.color.rgb = rgb(color); f.name = FONT_B if bold else FONT
    return tb

def icon(s, name, color, x, y, size):
    s.shapes.add_picture(str(ICONS / f"{name}_{color}.png"), Inches(x), Inches(y), Inches(size), Inches(size))

def chip(s, name, x, y, size=0.7, bg=INFO_BG, color="blue", round_=False):
    (oval if round_ else lambda *a: rrect(*a, r=0.12))(s, x, y, size, size, bg)
    pad = size * 0.24
    icon(s, name, color, x + pad, y + pad, size - 2 * pad)

def card(s, x, y, w, h, fill=SURFACE, line=BORDER): return rrect(s, x, y, w, h, fill, line, r=0.14)

def arrow(s, x1, y1, x2, y2, color=PRIMARY, dash=False, head=True, lw=2.25):
    c = s.shapes.add_connector(MSO_CONNECTOR.STRAIGHT, Inches(x1), Inches(y1), Inches(x2), Inches(y2))
    c.line.color.rgb = rgb(color); c.line.width = Pt(lw)
    if dash: c.line.dash_style = MSO_LINE.DASH
    if head:
        ln = c.line._get_or_add_ln()
        t = etree.SubElement(ln, qn("a:tailEnd")); t.set("type", "triangle"); t.set("w", "med"); t.set("len", "med")
    return c

def dot(s, x, y, color=PRIMARY): oval(s, x, y, 0.14, 0.14, color)

def bullet(s, x, y, w, t, size=22, h=0.7, bold=False):
    dot(s, x, y + 0.1)
    text(s, x + 0.36, y, w - 0.36, h, t, size, bold=bold)

def mark(s, x, y, size, bg=True, plane="FFFFFF", fold=PRIMARY):
    """FlightShare mark = LogoMark in components/ui.tsx (32 grid): plane + one fold line."""
    k = Inches(size) / 32
    if bg: rrect(s, x, y, size, size, PRIMARY, r=size / 4)
    pts = [(6, 17.5), (26.5, 7.5), (21.25, 25), (17.5, 19.75), (11.25, 22)]
    fb = s.shapes.build_freeform(pts[0][0], pts[0][1], scale=k)
    fb.add_line_segments(pts[1:], close=True)
    p = fb.convert_to_shape(Inches(x), Inches(y)); p.shadow.inherit = False
    p.fill.solid(); p.fill.fore_color.rgb = rgb(plane); p.line.fill.background()
    fb = s.shapes.build_freeform(26, 8, scale=k)
    fb.add_line_segments([(13, 18.5), (11.25, 22)], close=False)
    f = fb.convert_to_shape(Inches(x), Inches(y)); f.shadow.inherit = False
    f.fill.background(); f.line.color.rgb = rgb(fold); f.line.width = Pt(max(1.5, size * 2.6))
    ln = f.line._get_or_add_ln(); ln.set("cap", "rnd")

def slide_number(s, x, y, w, h, n):
    tb = text(s, x, y, w, h, f"{n} / {TOTAL}", 12, MUTED, align="r", anchor="m")
    # real slide-number field so numbers follow if slides move
    p = tb.text_frame.paragraphs[0]; r = p.runs[0]._r
    fld = etree.Element(qn("a:fld")); fld.set("id", "{B6F15528-21DE-4FAA-801E-634DDDAF4B2B}"); fld.set("type", "slidenum")
    fld.append(copy.deepcopy(r.find(qn("a:rPr"))))
    t = etree.SubElement(fld, qn("a:t")); t.text = str(n)
    r.addprevious(fld)
    # keep " / 10" as a run after the field
    r.find(qn("a:t")).text = f" / {TOTAL}"

def transition(s):
    """Fade, medium speed, on every slide (p:transition sits after clrMapOvr)."""
    sld = s._element
    tr = etree.Element(qn("p:transition")); tr.set("spd", "med")
    etree.SubElement(tr, qn("p:fade"))
    anchor = sld.find(qn("p:clrMapOvr"))
    (anchor if anchor is not None else sld.find(qn("p:cSld"))).addnext(tr)

def base(n, title, icon_name):
    s = prs.slides.add_slide(BLANK)
    s.background.fill.solid(); s.background.fill.fore_color.rgb = rgb(BG)
    rect(s, 0, 0, W, 0.85, SURFACE)
    rect(s, 0, 0.85, W, 0.04, PRIMARY)
    mark(s, M, 0.2, 0.46)
    text(s, M + 0.62, 0.2, 3, 0.46, "FlightShare", 21, anchor="m", bold=True)
    text(s, W - M - 4, 0.2, 4, 0.46, "Team 6  |  SwE4R  |  Fall 2026", 13, MUTED, align="r", anchor="m")
    chip(s, icon_name, M, 1.12, 0.72)
    text(s, M + 0.95, 1.12, W - 2 * M - 0.95, 0.72, title, 34, anchor="m", bold=True)
    rect(s, M, 6.98, W - 2 * M, 0.01, BORDER)
    text(s, M, 7.05, 8, 0.3, "Test mode only: Stripe test keys, no hosting", 12, MUTED, anchor="m")
    slide_number(s, W - M - 2, 7.05, 2, 0.3, n)
    transition(s)
    return s

# ---------------- 1. Title ----------------
s = prs.slides.add_slide(BLANK)
s.background.fill.solid(); s.background.fill.fore_color.rgb = rgb(SURFACE)
rect(s, 8.4, 0, W - 8.4, H, PRIMARY)
mark(s, 9.9, 1.9, 3.4, bg=False, plane="FFFFFF", fold=PRIMARY)
mark(s, M, 0.8, 0.95)
text(s, M, 2.0, 7.4, 1.1, "FlightShare", 66, bold=True, anchor="m")
text(s, M, 3.15, 7.4, 0.6, "Share a private flight. Split the cost.", 27, PRIMARY_DARK)
rrect(s, M, 4.3, 1.45, 0.55, PRIMARY, r=0.275)
text(s, M, 4.3, 1.45, 0.55, "Team 6", 20, "FFFFFF", align="c", anchor="m", bold=True)
text(s, M + 1.7, 4.1, 5.8, 0.95, ["Mathis Euzen (7702914), Fleur Messiez Petit (7702906)", "Anaïs Madrazo (7702869), Antoine Brunat (7702870)"], 14, anchor="m", bold=True)
text(s, M, 5.15, 7.4, 1.0, ["Software Engineering for Robotics (SwE4R)", "Keimyung University  |  Fall 2026"], 17, MUTED)
text(s, M, 6.0, 7.4, 0.4, "Prof. Essaid Meryam", 19, bold=True)
icon(s, "info", "blue", M, 6.82, 0.26)
text(s, M + 0.36, 6.8, 7, 0.3, "Test mode only: Stripe test, no hosting", 14, MUTED, anchor="m")
transition(s)

# ---------------- 2. Problem and users ----------------
s = base(2, "Problem and users", "users")
for i, t in enumerate(["Private flight: costly for one", "Other seats stay empty", "Split the real fuel cost"]):
    bullet(s, M, 2.35 + i * 1.0, 6.2, t)
rrect(s, M, 5.4, 6.2, 1.1, INFO_BG, r=0.14)
icon(s, "shield", "blue", M + 0.3, 5.75, 0.4)
text(s, M + 0.85, 5.4, 5.25, 1.1, "Main requirement: no seat sold twice", 20, anchor="m", bold=True)
for i, (ic, a, b) in enumerate([("search", "Client", "search, request, pay"), ("plane", "Pilot", "publish, approve"), ("shield", "Admin", "check licences")]):
    y = 2.2 + i * 1.5
    card(s, 7.5, y, 5.13, 1.3)
    chip(s, ic, 7.8, y + 0.3, 0.7)
    text(s, 8.8, y + 0.2, 3.7, 0.5, a, 24, bold=True, anchor="m")
    text(s, 8.8, y + 0.72, 3.7, 0.4, b, 17, MUTED, anchor="m")

# ---------------- 3. Scope ----------------
s = base(3, "Scope", "list")
cols = [("Built", "check", SUCCESS_BG, "green", ["Accounts, roles", "Price from fuel cost", "Seat requests, seat plan", "Stripe test payment"]),
        ("Changed", "refresh", INFO_BG, "blue", ["Pilot approves first", "Pay after approval", "No 15-min hold", "Licence checked by admin"]),
        ("Deferred", "clock", NEUTRAL_BG, "navy", ["Pilot cancels flight", "Payout", "Refund alerts", "Settings"])]
for i, (t, ic, bg, col, items) in enumerate(cols):
    x = M + i * (3.75 + 0.34)
    card(s, x, 2.15, 3.75, 4.5)
    chip(s, ic, x + 0.3, 2.45, 0.7, bg, col)
    text(s, x + 1.2, 2.45, 2.4, 0.7, t, 26, bold=True, anchor="m")
    rect(s, x + 0.3, 3.4, 3.15, 0.01, BORDER)
    for j, it in enumerate(items):
        yy = 3.65 + j * 0.74
        dot(s, x + 0.3, yy + 0.09)
        text(s, x + 0.6, yy, 3.05, 0.6, it, 18)

# ---------------- 4. Architecture ----------------
s = base(4, "Architecture", "layers")
BW, BH = 2.9, 1.0
X1, X2, X3 = M, 5.0, 9.73
YA, YB, YC = 2.65, 4.15, 5.65
def box(x, y, ic, name, sub):
    card(s, x, y, BW, BH)
    chip(s, ic, x + 0.2, y + 0.25, 0.5)
    text(s, x + 0.85, y + 0.14, BW - 0.95, 0.4, name, 18, bold=True, anchor="m")
    text(s, x + 0.85, y + 0.54, BW - 0.95, 0.32, sub, 14, MUTED, anchor="m")
box(X1, YA, "monitor", "Web app", "React, PWA")
box(X2, YA, "server", "Express API", "routers")
box(X3, YA, "card", "Stripe", "test mode")
box(X2, YB, "layers", "Shared modules", "roles, price, seats")
box(X3, YB, "database", "SQLite", "via Prisma")
box(X3, YC, "file", "airports CSV", "seed")
def label(x, y, w, t, align="c"): text(s, x, y, w, 0.3, t, 14, MUTED, align=align, anchor="m")
# Web app -> API
arrow(s, X1 + BW + 0.06, YA + 0.5, X2 - 0.06, YA + 0.5); label(X1 + BW, YA + 0.1, X2 - X1 - BW, "REST /api")
# API -> Stripe (call) and Stripe -> API (webhook, dashed)
arrow(s, X2 + BW + 0.06, YA + 0.3, X3 - 0.06, YA + 0.3); label(X2 + BW, YA - 0.05, X3 - X2 - BW, "Checkout, refund")
arrow(s, X3 - 0.06, YA + 0.72, X2 + BW + 0.06, YA + 0.72, MUTED, dash=True); label(X2 + BW, YA + 0.78, X3 - X2 - BW, "webhook (backup)")
# API -> Shared modules, Shared -> SQLite, CSV -> SQLite
arrow(s, X2 + BW / 2, YA + BH + 0.05, X2 + BW / 2, YB - 0.05); label(X2 + BW / 2 + 0.15, YA + BH + 0.1, 1, "calls", "l")
arrow(s, X2 + BW + 0.06, YB + 0.5, X3 - 0.06, YB + 0.5); label(X2 + BW, YB + 0.1, X3 - X2 - BW, "Prisma")
arrow(s, X3 + BW / 2, YC - 0.05, X3 + BW / 2, YB + BH + 0.05); label(X3 + BW / 2 + 0.15, YB + BH + 0.1, 1, "seed", "l")
# Web app -> Stripe redirect, routed above the API box
ytop = 2.38
arrow(s, X1 + BW / 2, YA - 0.04, X1 + BW / 2, ytop, head=False)
arrow(s, X1 + BW / 2, ytop, X3 + BW / 2, ytop, head=False)
arrow(s, X3 + BW / 2, ytop, X3 + BW / 2, YA - 0.04)
label(X2, ytop - 0.36, BW, "redirect to pay")
# legend
card(s, M, YB, BW, YC + BH - YB, SURFACE)
arrow(s, M + 0.3, YB + 0.5, M + 1.0, YB + 0.5); text(s, M + 1.15, YB + 0.35, 1.6, 0.3, "Call", 15, anchor="m")
arrow(s, M + 0.3, YB + 1.0, M + 1.0, YB + 1.0, MUTED, dash=True); text(s, M + 1.15, YB + 0.85, 1.6, 0.3, "Webhook", 15, anchor="m")
text(s, M + 0.3, YB + 1.35, BW - 0.6, 1.0, "One Node.js process, one SQLite file, all on localhost.", 15, MUTED)

# ---------------- 5. Technologies ----------------
s = base(5, "Technologies", "code")
techs = [("server", "Back-end", "Express, TypeScript"), ("database", "Database", "SQLite, Prisma"), ("card", "Payment", "Stripe Checkout (test)"),
         ("monitor", "Front-end", "React, Vite, PWA"), ("map", "Map", "Leaflet, OpenStreetMap"), ("shield", "Tests", "Vitest, Supertest")]
for i, (ic, a, b) in enumerate(techs):
    x = M + (i % 3) * (3.75 + 0.34); y = 2.2 + (i // 3) * 2.35
    card(s, x, y, 3.75, 2.1)
    chip(s, ic, x + 0.3, y + 0.3, 0.7)
    text(s, x + 1.2, y + 0.3, 2.4, 0.7, a, 18, MUTED, anchor="m")
    text(s, x + 0.3, y + 1.2, 3.2, 0.7, b, 22, bold=True)

# ---------------- 6. Flow ----------------
s = base(6, "Flow: search to payment", "route")
steps = [("search", "Search", "one page, public"), ("lock", "Login", "when opening a flight"), ("seat", "Request", "seats, seat plan"),
         ("check", "Approve", "pilot decides"), ("card", "Pay", "Stripe test card")]
SW, G = 2.07, 0.4
for i, (ic, a, b) in enumerate(steps):
    x = M + i * (SW + G)
    card(s, x, 2.2, SW, 2.7, SURFACE if i != 4 else SURFACE)
    chip(s, ic, x + 0.3, 2.5, 0.7)
    text(s, x + SW - 0.75, 2.5, 0.5, 0.7, str(i + 1), 22, PRIMARY, align="r", anchor="m", bold=True)
    text(s, x + 0.3, 3.4, SW - 0.5, 0.45, a, 22, bold=True, anchor="m")
    text(s, x + 0.3, 3.9, SW - 0.45, 0.9, b, 16, MUTED)
    if i < 4: arrow(s, x + SW + 0.06, 3.55, x + SW + G - 0.06, 3.55)
for i, (ic, t) in enumerate([("shield", "Rejected request: never charged"), ("clock", "Pending request: takes no seat")]):
    x = M + i * (5.8 + 0.33)
    rrect(s, x, 5.35, 5.8, 0.95, INFO_BG, r=0.14)
    icon(s, ic, "blue", x + 0.3, 5.64, 0.38)
    text(s, x + 0.9, 5.35, 4.8, 0.95, t, 20, anchor="m", bold=True)

# ---------------- 7. Key rule ----------------
s = base(7, "Key rule: no seat sold twice", "seat")
for i, (ic, t) in enumerate([("list", "Seats counted, not stored"), ("lock", "Approval in one transaction"), ("database", "One database connection")]):
    y = 2.2 + i * 1.45
    card(s, M, y, 6.9, 1.2)
    chip(s, ic, M + 0.3, y + 0.25, 0.7)
    text(s, M + 1.3, y, 5.4, 1.2, t, 22, bold=True, anchor="m")
rrect(s, 8.1, 2.2, 4.53, 4.1, PROMO_BG, r=0.14)
chip(s, "shield", 8.45, 2.55, 0.7, SURFACE, "navy" if False else "blue")
text(s, 8.45, 3.5, 3.85, 1.2, "Test: 20 simultaneous approvals, 5 seats", 22)
rect(s, 8.45, 4.75, 3.85, 0.015, TEXT)
text(s, 8.45, 4.95, 3.85, 1.1, "Result: 5 approved, 15 refused", 28, bold=True)

# ---------------- 8. Live demo ----------------
s = base(8, "Live demo", "play")
demo = ["Search a route, no account", "Client: login, pick seats, send request", "Pilot approves, client pays (test card)", "Failure: approve beyond capacity (409)"]
for i, t in enumerate(demo):
    x = M + (i % 2) * (5.8 + 0.33); y = 2.2 + (i // 2) * 1.8
    card(s, x, y, 5.8, 1.5)
    oval(s, x + 0.3, y + 0.4, 0.7, 0.7, PRIMARY)
    text(s, x + 0.3, y + 0.4, 0.7, 0.7, str(i + 1), 24, "FFFFFF", align="c", anchor="m", bold=True)
    text(s, x + 1.3, y + 0.1, 4.2, 1.3, t, 21, bold=True, anchor="m")
rrect(s, M, 5.85, 3.1, 0.8, PRIMARY, r=0.14)
icon(s, "user", "white", M + 0.3, 6.06, 0.38)
text(s, M + 0.85, 5.85, 2.2, 0.8, "Live demo: Mathis", 17, "FFFFFF", anchor="m", bold=True)
rrect(s, M + 3.4, 5.85, W - 2 * M - 3.4, 0.8, INFO_BG, r=0.14)
icon(s, "plane", "blue", M + 3.7, 6.06, 0.38)
text(s, M + 4.25, 5.85, 7.5, 0.8, "Flight LFPG to LFMN, 11 Dec 2026, 4 seats, free", 19, anchor="m", bold=True)

# ---------------- 9. Tests ----------------
s = base(9, "Tests", "shield")
for i, (n, l) in enumerate([("47 / 47", "back-end"), ("7 / 7", "front-end")]):
    y = 2.2 + i * 1.95
    card(s, M, y, 4.4, 1.75)
    text(s, M + 0.4, y + 0.2, 3.6, 0.95, n, 50, PRIMARY, bold=True, anchor="m")
    text(s, M + 0.4, y + 1.17, 3.6, 0.4, l, 20, MUTED, anchor="m")
for i, t in enumerate(["Request, approve, pay, refund", "Overbooking refused", "Payment failures", "Stripe faked in tests"]):
    y = 2.25 + i * 0.92
    icon(s, "check", "green", 5.6, y + 0.12, 0.4)
    text(s, 6.25, y, 6.3, 0.65, t, 22, anchor="m")
rrect(s, M, 6.15, W - 2 * M, 0.65, NEUTRAL_BG, r=0.14)
icon(s, "info", "navy", M + 0.3, 6.285, 0.38)
text(s, M + 0.9, 6.15, 11, 0.65, "Not run: manual Stripe test, 320 px check", 19, anchor="m", bold=True)

# ---------------- 10. Limits ----------------
s = base(10, "Limits and next steps", "alert")
for i, t in enumerate(["Test mode only", "No hosting", "Sessions lost at restart", "No browser or a11y test"]):
    bullet(s, M, 2.35 + i * 1.0, 6.4, t)
card(s, 7.8, 2.2, 4.83, 2.0)
chip(s, "clock", 8.1, 2.5, 0.6, NEUTRAL_BG, "navy")
text(s, 8.9, 2.5, 3.5, 0.6, "Not built", 20, MUTED, anchor="m", bold=True)
text(s, 8.1, 3.3, 4.3, 0.75, "cancel flight, payout, alerts", 22, bold=True)
rrect(s, 7.8, 4.45, 4.83, 2.0, PRIMARY, r=0.14)
chip(s, "route", 8.1, 4.75, 0.6, SURFACE, "blue")
text(s, 8.9, 4.75, 3.5, 0.6, "Next", 20, "FFFFFF", anchor="m", bold=True)
text(s, 8.1, 5.55, 4.3, 0.75, "end-to-end browser test", 22, "FFFFFF", bold=True)

prs.save(OUT)
print("saved", OUT)
