"""Generate the oral-script LaTeX sources (combined + one per speaker). Run: python gen.py, then latexmk on each file.
Text, timings and cues live in BLOCKS below; the checklist, fallbacks and Q&A are read from ../oral-script.md."""
import re, pathlib
HERE = pathlib.Path(__file__).parent
WPM = 130
SPEAKERS = ["Mathis", "Fleur", "Anaïs", "Antoine"]
FILE = {"Mathis": "Mathis", "Fleur": "Fleur", "Anaïs": "Anais", "Antoine": "Antoine"}

# text items: str = spoken paragraph; ("CUE", n) = change slide to n right before the next sentence; ("HAND", str) = handover sentence
B = []
def blk(slide, title, who, text, clicks=0, **kw):
    B.append(dict(slide=slide, title=title, who=who, text=text, click_s=clicks, **kw))

blk(1, "FlightShare (title)", "Fleur", [
 "Hello Professor Essaid, hello everyone. We are Team 6: Fleur, Anaïs, Antoine and Mathis. Our project is FlightShare: share a private flight, and split the cost. Everything you see today runs in test mode only.",
 ("CUE", 2), "First, the problem."])
blk(2, "Problem and users", "Fleur", [
 "A private flight is expensive for one traveller, and the other seats often stay empty. FlightShare lets a licensed pilot publish a flight, and clients request seats on it, so the fuel cost is shared. There are three roles. Clients search and request seats, pilots publish flights and approve requests, and admins check the pilot licences by hand. One requirement matters most: never sell the same seat twice.",
 ("CUE", 3), ("HAND", "Anaïs will now show what we built, what we changed, and what we left for later.")])
blk(3, "Scope: built, changed, deferred", "Anaïs", [
 "Our requirements document has seventeen functional and eight non-functional requirements. We built accounts and roles, the price from the fuel cost, seat requests with a seat plan, and Stripe payment in test mode. We changed four things. After the teacher's brief on the ninth of November, the pilot approves a request first, and the client pays only after approval, so a refused request is never charged. The fifteen-minute seat hold was dropped, and an admin checks the pilot licence by hand. We deferred four things: pilot cancellation of a flight, payout, refund alerts, and account settings.",
 ("CUE", 4), ("HAND", "Mathis will now explain how the system is built.")])
blk(4, "Architecture", "Mathis", [
 "This is the architecture. The browser runs a React app, installable as a PWA. It talks only to our Express API, through a JSON interface under slash api. On every request, the API checks the input and the role of the user, and applies the business rules in shared modules: access, price, and seat counting. The data goes through Prisma into one SQLite file. For payment, the browser is sent to a page hosted by Stripe, so card data never reaches our server. When the client comes back, our API asks Stripe if the payment went through. A signed webhook is only a backup.",
 ("CUE", 5), ("HAND", "Antoine will now go through the technologies and the user flow.")])
blk(5, "Technologies", "Antoine", [
 "Here are the technologies. The back-end is Express and TypeScript, and the database is SQLite through Prisma, which needs no installation. Payment is Stripe Checkout, in test mode. I built the front-end with React and Vite, as a PWA, and the map uses Leaflet with OpenStreetMap, so no API key is needed. Tests use Vitest and Supertest.",
 ("CUE", 6), "Now, the main flow, as a user lives it."])
blk(6, "Flow: search to payment", "Antoine", [
 "Search is one page, open to everybody, visitors included. The login is asked only when you open a flight. There, the client picks seats on a cinema-style plan and sends a request. Nothing is charged, and a pending request takes no seat. The pilot then approves or rejects. Only after approval does the client pay, on the Stripe page, with a test card. A rejected request is never charged.",
 ("CUE", 7), ("HAND", "Mathis will now explain the rule that protects the seats.")])
blk(7, "Key rule: no seat sold twice", "Mathis", [
 "Our key rule: no seat is sold twice. Seats are counted, not stored: the seats left are computed from the approved and paid requests, so no counter can drift. The pilot's approval runs in one database transaction, whose first step is a write that only takes the write lock of SQLite before the seats are counted. This works because the app uses one database connection. Our test sends twenty approvals at the same time on a flight with five seats. Exactly five succeed, and fifteen are refused.",
 ("CUE", 8), "Now let me show it live."])

DEMO = dict(demo=True)
blk(8, "Live demo, step 1: search and login", "Mathis", [
 "We start as a visitor, with no account. Search is public, so I look for a flight from Paris to Nice and see the results. The login is asked only now, when I open the flight. I log in as our demo client, Claire, and the app brings me back. The flight has four seats left.",
 ("HAND", "Antoine, the seat plan is yours.")], clicks=12, **DEMO,
 clicks_list=[
  "Open http://localhost:5173 as a visitor: the search page (/).",
  "In From type LFPG and pick Paris Charles de Gaulle in the list, in To type LFMN and pick Nice, set Passengers to 2, click Search.",
  "On the results, point at the flight of 11 December (4 seats, free). Click it.",
  "The app asks for a login. In the Demo accounts (development only) section click Client: it only fills the form (client@flightshare.test, password123). Then click Log in. You come back to the flight."],
 show="BEFORE: the flight card says 4 seats left. In the database view (Prisma Studio, table Booking) there is one row for this flight: Carl's request, prepared before the talk, status pending, 3 seats. A pending request takes no seat.",
 fallback="The local server does not answer, so let me show you the same thing another way. (Switch to the terminal with the last npm test output: 47 passed. Do not debug live for more than ten seconds.)")
blk(8, "Live demo, step 2: seat plan and request", "Antoine", [
 "This is the seat plan I built, like in a cinema: free seats, my seats, and seats taken by others. I choose seats one and two, and the price is shown before I send anything. The app says that nothing is charged. In My bookings the request is pending, and the database has one new row, status pending, with seats one and two.",
 ("HAND", "Mathis, over to you for the pilot side.")], clicks=10, **DEMO,
 clicks_list=[
  "On the flight page, point at the seat plan and its key: Free, Your seats, Taken.",
  "Click seats 1 and 2. The price block shows the total for 2 seats.",
  "Click Send request. Read the hint under the button: Nothing is charged.",
  "In My bookings, tab Active: the request shows as pending.",
  "Switch to the database view and refresh the Booking table: a new row, 2 seats, seat numbers 1,2, status pending."],
 show="AFTER: a new pending row in Booking (2 seats, seat numbers 1,2). Seats left on the flight: still 4.",
 fallback="The request does not go through, so I will show the rule in the tests instead. (Switch to the terminal and the test names: approves a request, then refuses an extra one beyond capacity.)")
blk(8, "Live demo, step 3: approval and payment", "Mathis", [
 "Now I am the pilot, in another window. Two requests are pending: Claire wants two seats and Carl wants three. I approve Claire's request, and the flight has two seats left. Back as the client, a Pay button has appeared, because payment is only possible after approval. Stripe's page opens, in test mode, and I enter the Stripe test card. Back in the app, our API asked Stripe, and the request is paid.",
 ("HAND", "Anaïs, now the failure case.")], clicks=30, **DEMO,
 clicks_list=[
  "Switch to the pilot window (private window, already logged in as pilot@flightshare.test). Requests, tab Pending: two requests, Claire with 2 seats and Carl with 3 seats.",
  "On Claire's request click Approve, then Approve in the dialog. The request leaves the Pending tab.",
  "Show the flight: 2 seats left.",
  "Back in the client window, My bookings: the request is approved and a Pay button appears (with the amount). Click it.",
  "On the Stripe test page enter 4242 4242 4242 4242, any future date, any CVC, and pay.",
  "You return to My bookings: the request is paid. Database view, refresh: status paid."],
 show="BEFORE and AFTER: pending to approved (2 seats left), then approved to paid. A paid request still counts as taken seats.",
 fallback="Payment runs in Stripe test mode and needs the network, and it is not answering now. Payment works the same way every time, and it is covered by our automated tests with Stripe faked, so I will go straight to the failure case. (If you are more than 20 seconds late at the Pay button, say this and skip. Never claim a payment worked if it did not.)")
blk(8, "Live demo, step 4: the failure case (409)", "Anaïs", [
 "Here is the failure case. Carl asked for three seats, but only two are left. When the pilot tries to approve, the system refuses: the API answers four hundred and nine, seats unavailable. Carl's request stays pending, nothing changed in the database, and the flight can never be overbooked.",
 ("CUE", 9), "That is the rule working. Now, the test results."], clicks=6, **DEMO,
 clicks_list=[
  "Pilot window, tab Pending: Carl's request for 3 seats is still there.",
  "Click Approve on Carl's request, confirm. The approval is refused: 409 SEATS_UNAVAILABLE, Only 2 seats left.",
  "Optional, if time: click Reject, and the request moves to Rejected.",
  "Database view: Carl's row is still pending, nothing changed.",
  "At the cue, Mathis returns to the slideshow (Alt+Tab) and presses next to slide 9."],
 show="FAILURE: the approval is refused, the row is unchanged, 2 seats left.",
 fallback="The refusal is covered by our concurrency test: twenty approvals at once on a five-seat flight, five succeed and fifteen get a 409. (Show it in the terminal output.)")
blk(9, "Tests", "Anaïs", [
 "We have 47 back-end tests and 7 front-end unit tests, and all of them pass. The back-end tests run on the real Express app and a separate SQLite file. Stripe is faked in the payment tests, so they prove our logic, not the Stripe service. They cover the normal flow: request, approve, pay, cancel and refund. They also cover failures: overbooking, paying too early, a fourth payment attempt, a forged webhook, and a refused refund. We did not run a manual test with the Stripe test card in the written results, and we did not run the 320-pixel browser check.",
 ("CUE", 10), ("HAND", "Fleur will close with the limits and next steps.")])
blk(10, "Limits and next steps", "Fleur", [
 "Let me finish with the limits. This is a course project in test mode only: Stripe test keys, no hosting, and no real money. Sessions are kept in memory, so a restart logs everyone out. Not built yet: pilot cancellation with refunds, payout to the pilot, refund alerts, and settings. The licence check is manual, and the fuel consumption of an aircraft is entered by the pilot and not checked. We have no browser or accessibility test. Our next step is an automated end-to-end test of the main flow. Thank you. We are ready for your questions."])

# ---- helpers
def esc(s):
    s = s.replace("\\", r"\textbackslash{}")
    for a, b in [("&", r"\&"), ("%", r"\%"), ("$", r"\$"), ("#", r"\#"), ("_", r"\_"), ("{", r"\{"), ("}", r"\}"), ("~", r"\textasciitilde{}"), ("^", r"\^{}")]:
        s = s.replace(a, b)
    s = re.sub(r'"(.*?)"', r"``\1''", s)
    return s
def md(s):  # tiny markdown inline: **bold**, `code`
    s = esc(s)
    s = re.sub(r"\*\*(.+?)\*\*", r"\\textbf{\1}", s)
    s = re.sub(r"`(.+?)`", r"\\texttt{\1}", s)
    return s
def words(b): return sum(len(re.findall(r"\S+", t if isinstance(t, str) else t[1])) for t in b["text"] if not (isinstance(t, tuple) and t[0] == "CUE"))
def sentences(b):
    out = []
    for t in b["text"]:
        s = t if isinstance(t, str) else (t[1] if t[0] == "HAND" else None)
        if s: out += re.split(r"(?<=[.!?])\s+", s.strip())
    return out
cum = 0
for b in B:
    b["words"] = words(b); b["speech_s"] = round(b["words"] * 60 / WPM)
    b["secs"] = b["speech_s"] + b["click_s"]; cum += b["secs"]; b["cum"] = cum
TOTAL = cum
def mmss(s): return f"{s//60}:{s%60:02d}"

# ---- LaTeX
PRE = r"""\documentclass[11pt,a4paper]{article}
\usepackage[T1]{fontenc}\usepackage[utf8]{inputenc}\usepackage{lmodern}
\usepackage[a4paper,margin=1.6cm]{geometry}
\usepackage{graphicx,xcolor,enumitem,booktabs,array,needspace,hyperref}
\usepackage[most]{tcolorbox}
\graphicspath{{../build/png/}}
\definecolor{brand}{HTML}{1F3A5F}\definecolor{cue}{HTML}{B3261E}\definecolor{startc}{HTML}{1B6B3A}
\hypersetup{colorlinks=true,linkcolor=brand,urlcolor=brand}
\setlength{\parindent}{0pt}\setlength{\parskip}{4pt}\pagestyle{plain}
\setlist{nosep,leftmargin=*}
\newcommand{\cuebox}[1]{\begin{tcolorbox}[colback=cue!8,colframe=cue,boxrule=1.2pt,arc=2pt,left=4pt,right=4pt,top=2pt,bottom=2pt]\textbf{\color{cue}#1}\end{tcolorbox}}
\newcommand{\startbox}[1]{\begin{tcolorbox}[colback=startc!8,colframe=startc,boxrule=0.8pt,arc=2pt,left=4pt,right=4pt,top=2pt,bottom=2pt]\small #1\end{tcolorbox}}
\newcommand{\notebox}[1]{\begin{tcolorbox}[colback=black!4,colframe=black!40,boxrule=0.6pt,arc=2pt,left=4pt,right=4pt,top=2pt,bottom=2pt]\small #1\end{tcolorbox}}
"""
def render_text(b):
    out = []
    for t in b["text"]:
        if isinstance(t, str): out.append(r"{\large " + esc(t) + "}\n\n")
        elif t[0] == "CUE": out.append(r"\cuebox{CHANGE SLIDE NOW $\rightarrow$ slide %d}" % t[1] + "\n")
        else: out.append(r"{\large \textbf{[Handover]} " + esc(t[1]) + "}\n\n")
    return "".join(out)
def block(i, people):
    b = B[i]; prev = B[i-1] if i else None; nxt = B[i+1] if i+1 < len(B) else None
    s = [r"\Needspace{12\baselineskip}" if not b.get("demo") else r"\Needspace{16\baselineskip}"]
    s.append(r"\vspace{6pt}\hrule\vspace{4pt}")
    s.append(r"\noindent\begin{minipage}[t]{0.33\textwidth}\vspace{0pt}")
    s.append(r"\includegraphics[width=\linewidth]{s%d.png}\\[2pt]" % b["slide"])
    s.append(r"{\small \textbf{Slide %d}: %s\\ \textbf{Speaker: %s}\\ %d words, speech %d s%s\\ \textbf{Estimated %d s} (ends at %s)}" % (
        b["slide"], esc(b["title"]), esc(b["who"]), b["words"], b["speech_s"], (", clicks %d s" % b["click_s"]) if b["click_s"] else "", b["secs"], mmss(b["cum"])))
    s.append(r"\end{minipage}\hfill\begin{minipage}[t]{0.63\textwidth}\vspace{0pt}")
    if prev and prev["who"] != b["who"]:
        last = sentences(prev)[-1]
        s.append(r"\startbox{\textbf{START when %s finishes:} ``%s''}" % (esc(prev["who"]), esc(last)))
    elif not prev:
        s.append(r"\startbox{\textbf{START} the talk (the laptop shows slide 1).}")
    s.append(render_text(b))
    if nxt and nxt["who"] != b["who"]:
        s.append(r"\notebox{\textbf{Next: %s} starts with ``%s''}" % (esc(nxt["who"]), esc(sentences(nxt)[0])))
    elif not nxt:
        s.append(r"\notebox{End of the talk. Q\&A (5 min) follows.}")
    s.append(r"\end{minipage}")
    if b.get("demo"):
        s.append(r"\par\smallskip\textbf{Clicks (do them while you speak):}\begin{enumerate}")
        s += [r"\item " + esc(c) for c in b["clicks_list"]]
        s.append(r"\end{enumerate}\notebox{\textbf{State to show.} " + esc(b["show"]) + r"}\notebox{\textbf{If it breaks, say:} " + esc(b["fallback"]) + "}")
    return "\n".join(s)

def doc(title, idxs, extra_head="", extra_tail="", people="all"):
    d = [PRE, r"\begin{document}", r"{\Large\bfseries\color{brand} %s}\\[2pt]" % esc(title),
         r"{\small Team 6, FlightShare, SwE4R Fall 2026. Slides: \texttt{report/slides.pptx}. Read the text as written, at a calm pace (about %d words per minute). Red box = press next now. Green box = your cue to start.}\par" % WPM,
         extra_head]
    d += [block(i, people) for i in idxs]
    d += [extra_tail, r"\end{document}"]
    (HERE / ("%s.tex" % title.split(":")[0].strip().replace(" ", "-"))).write_text("\n".join(d), encoding="utf-8")

# ---- sections parsed from oral-script.md
M = (HERE.parent / "oral-script.md").read_text(encoding="utf-8").split("\n")
def section(start_pat, end_pat):
    a = next(i for i, l in enumerate(M) if re.match(start_pat, l)); b = next((i for i, l in enumerate(M) if i > a and re.match(end_pat, l)), len(M))
    return M[a+1:b]
def md_block(lines):
    out, mode = [], None
    def close():
        nonlocal mode
        if mode: out.append(r"\end{%s}" % mode); mode = None
    for l in lines:
        m1 = re.match(r"^(\d+)\. (.*)", l); m2 = re.match(r"^- (.*)", l)
        if m1:
            if mode != "enumerate": close(); out.append(r"\begin{enumerate}"); mode = "enumerate"
            out.append(r"\item " + md(m1.group(2)))
        elif m2:
            if mode != "itemize": close(); out.append(r"\begin{itemize}"); mode = "itemize"
            out.append(r"\item " + md(re.sub(r"^\*\*(.+?)\*\*", r"\1:", m2.group(1)) if False else m2.group(1)))
        elif l.strip():
            close(); out.append(md(l) + "\n")
    close(); return "\n".join(out)
CHECK = md_block(section(r"### 3\.1", r"## 4\."))
BREAK = md_block(section(r"## 4\.", r"## 6\."))
QA = []
qa_lines = section(r"## 6\.", r"^## 99")
for l in qa_lines:
    q = re.match(r"\*\*Q: (.+?)\*\* \(best answer: (.+?)\)", l)
    if q: QA.append(r"\Needspace{6\baselineskip}\textbf{\color{brand}Q: %s} \hfill {\small best answer: %s}\par" % (esc(q.group(1)), esc(q.group(2))))
    elif l.startswith("A: "): QA.append(md(l[3:]) + "\n")
    elif l.strip() and not QA: QA.append(md(l) + "\n")

# timeline table
rows = []
for b in B:
    rows.append("%d & %s & %s & %d & %s \\\\" % (b["slide"], esc(b["title"]), esc(b["who"]), b["secs"], mmss(b["cum"])))
per = {w: sum(b["secs"] for b in B if b["who"] == w) for w in SPEAKERS}
sp = sum(b["speech_s"] for b in B)
TL = (r"\section*{Timeline}\begin{tabular}{@{}rllrr@{}}\toprule Slide & Content & Speaker & Seconds & Cumulative \\ \midrule " + "\n".join(rows) +
      r"\midrule & \textbf{Total} & & \textbf{%d} & \textbf{%s} \\ \bottomrule\end{tabular}" % (TOTAL, mmss(TOTAL)) +
      "\n\nSpeech only (%d words at %d wpm): %s. The rest are click and page-load pauses in the demo. Budget: 10 min including the demo, so about %d s of buffer. Time per speaker: %s. Q\\&A (5 min) follows.\n" % (
          sum(b["words"] for b in B), WPM, mmss(sp), 600 - TOTAL, ", ".join("%s %d s" % (esc(w), per[w]) for w in SPEAKERS)) +
      r"Slide 8 (live demo) stays on screen for four blocks. Mathis keeps the laptop and the clicker for the whole demo." + "\n")
all_idx = list(range(len(B)))
doc("oral-script: FlightShare, four speakers", all_idx, TL + r"\section*{Preparation checklist (before the talk)}" + CHECK + r"\newpage\section*{Script, in speaking order}",
    r"\newpage\section*{If something breaks}" + BREAK + r"\newpage\section*{Q\&A cheat sheet}Say ``I do not know'' rather than invent. The suggested speaker answers; the others can add." + "\n\n" + "\n".join(QA))
for w in SPEAKERS:
    mine = [i for i in all_idx if B[i]["who"] == w]
    doc("oral-script-%s: your part" % FILE[w], mine, r"\textbf{%s: %d s in total} (%s). Your blocks, in speaking order." % (esc(w), per[w], ", ".join("slide %d" % B[i]["slide"] for i in mine)) + "\n")
print("total", TOTAL, mmss(TOTAL), "speech", mmss(sp), per)
for b in B: print(b["slide"], b["who"], b["words"], b["speech_s"], b["secs"], b["cum"])
