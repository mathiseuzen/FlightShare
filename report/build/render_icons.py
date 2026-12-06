"""Render the FlightShare icon set (frontend/src/components/ui.tsx, 24 px grid, stroke 2) to transparent PNGs.
Deck-only extras (monitor, server, database, ...) follow the same stroke style. Needs Edge (headless)."""
import subprocess, sys, pathlib
HERE = pathlib.Path(__file__).resolve().parent
OUT = HERE / "icons"; OUT.mkdir(exist_ok=True)
EDGE = r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
ICONS = {
 "plane": '<path d="M3 11l18-7-7 18-2.5-7.5L3 11z"/>',
 "search": '<circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/>',
 "users": '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.3 2.9-5.5 6.5-5.5s6.5 2.2 6.5 5.5M16 4.6a3.5 3.5 0 010 6.8M18 14.8c2 .7 3.5 2.4 3.5 5.2"/>',
 "user": '<circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>',
 "list": '<path d="M8 6h12M8 12h12M8 18h12M4 6v.01M4 12v.01M4 18v.01"/>',
 "route": '<path d="M6 19a2 2 0 100-4 2 2 0 000 4zM18 9a2 2 0 100-4 2 2 0 000 4zM8 17h8a3 3 0 000-6H8a3 3 0 010-6h8"/>',
 "seat": '<path d="M7 4v9a3 3 0 003 3h7M7 13H5M17 16v4M10 20h8"/>',
 "lock": '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 018 0v4"/>',
 "shield": '<path d="M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6l8-3zM9 12l2 2 4-4"/>',
 "check": '<path d="M5 13l4 4L19 7"/>',
 "alert": '<path d="M12 3L2 21h20L12 3zM12 10v5M12 18v.01"/>',
 "info": '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8v.01"/>',
 "clock": '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
 "refresh": '<path d="M4 4v6h6M20 20v-6h-6M5.5 14A7 7 0 0019 16M18.5 10A7 7 0 005 8"/>',
 "pin": '<path d="M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
 # deck-only, same stroke style
 "monitor": '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>',
 "server": '<rect x="3" y="4" width="18" height="6" rx="2"/><rect x="3" y="14" width="18" height="6" rx="2"/><path d="M7 7v.01M7 17v.01"/>',
 "database": '<ellipse cx="12" cy="6" rx="8" ry="3"/><path d="M4 6v12c0 1.7 3.6 3 8 3s8-1.3 8-3V6M4 12c0 1.7 3.6 3 8 3s8-1.3 8-3"/>',
 "layers": '<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>',
 "card": '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20M6 15h4"/>',
 "file": '<path d="M6 3h8l5 5v13H6zM14 3v5h5M9 13h6M9 17h6"/>',
 "code": '<path d="M8 7l-5 5 5 5M16 7l5 5-5 5M14 4l-4 16"/>',
 "map": '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14"/>',
 "play": '<path d="M7 4l13 8-13 8V4z"/>',
}
COLORS = {"blue": "#0057D9", "white": "#FFFFFF", "green": "#0B6B3A", "navy": "#0B1F4B"}
tmp = HERE / "_i.html"
for name, body in ICONS.items():
    for cname, col in COLORS.items():
        if cname in ("green", "navy") and name not in ("check", "refresh", "clock", "list", "alert", "info"): continue
        tmp.write_text(f'<body style="margin:0;background:transparent"><svg width="256" height="256" viewBox="0 0 24 24" fill="none" stroke="{col}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">{body}</svg>', encoding="utf-8")
        subprocess.run([EDGE, "--headless=new", "--disable-gpu", f"--screenshot={OUT / (name + '_' + cname + '.png')}", "--window-size=256,256", "--default-background-color=00000000", tmp.as_uri()], check=True, capture_output=True)
tmp.unlink()
print(len(list(OUT.glob("*.png"))), "icons")
