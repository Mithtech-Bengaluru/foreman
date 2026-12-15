#!/usr/bin/env python3
"""Remove an old Mithtech kit from this computer and install the current one. macOS, Linux and Windows.

  python3 clean-install.py            show what would change; changes nothing
  python3 clean-install.py --apply    ask once, then do it

Needs Python 3.8+, git and Node 20+. Uses only the Python standard library.
Options: --dir <folder> (default ~/mithtech-kit), --repo <git address>, --no-tools (skip the developer tools).

It removes only what a Mithtech kit put there. Your own rules, memories, projects and the local settings file
(mithtech-kit.local.json) stay. Removed files and old kit folders move to ~/.claude/mithtech-kit-old/<time>.
"""
import argparse
import json
import os
import re
import shutil
import subprocess
import sys
import time
from pathlib import Path

REPOS = ["https://git.po5.in/mithtech/mithtech-claude-kit.git", "https://github.com/Mithtech-Bengaluru/mithtech-claude-kit.git"]
START, END = "<!-- mithtech-kit:start -->", "<!-- mithtech-kit:end -->"
WIN = os.name == "nt"
HOME = Path.home()
CLAUDE = Path(os.environ.get("CLAUDE_CONFIG_DIR") or HOME / ".claude")
LEFTOVERS = ["mithtech-livesync.lock", "mithtech-livesync.state.json", "mithtech-livesync.log", "mithtech-livesync.err.log", "mithtech-kit-stignore.log"]
JOBS = ["in.mithtech.livesync", "in.mithtech.stignore"]


def run(*cmd, cwd=None, timeout=300):
    exe = shutil.which(cmd[0])  # finds git.exe and npm.cmd on Windows
    if not exe:
        return 127, f"{cmd[0]} not found"
    try:
        r = subprocess.run([exe, *map(str, cmd[1:])], cwd=cwd, capture_output=True, text=True, encoding="utf-8", errors="replace", timeout=timeout,
                           env={**os.environ, "GIT_TERMINAL_PROMPT": "0"})
    except subprocess.TimeoutExpired:
        return 124, "timed out"
    return r.returncode, (r.stdout + r.stderr).strip()


def read(p):
    try:
        return Path(p).read_text(encoding="utf-8")
    except OSError:
        return ""


def read_json(p):
    """The file's content, {} when missing, None when it is not valid JSON."""
    t = read(p)
    if not t.strip():
        return {}
    try:
        d = json.loads(t)
    except ValueError:
        return None
    return d if isinstance(d, dict) else None


def write(p, text):
    tmp = Path(str(p) + ".tmp")
    with open(tmp, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)
    os.replace(tmp, p)


def is_kit(p):
    return (p / "kit" / "install.mjs").is_file() and (p / ".git").exists()


def unsafe(p):
    """Why a clone must stay where it is, or ''. Anything git cannot answer counts as a reason."""
    code, out = run("git", "-C", p, "status", "--porcelain")
    if code:
        return "git cannot read it"
    if out:
        n = len(out.splitlines())
        return f"{n} changed or new file(s): {out.splitlines()[0].strip()[:80]}"
    if run("git", "-C", p, "stash", "list")[1]:
        return "it has stashed work"
    code, out = run("git", "-C", p, "log", "--branches", "HEAD", "--not", "--remotes", "--tags", "--oneline")
    if code or out:
        return "it has commits that were never pushed"
    if len(run("git", "-C", p, "worktree", "list")[1].splitlines()) > 1:
        return "other worktrees use it"
    return ""


def claude_running():
    if WIN:
        return "claude.exe" in run("tasklist", "/FI", "IMAGENAME eq claude.exe")[1].lower()
    names = run("ps", "-axo", "comm=")[1].splitlines()
    return any(Path(n.strip()).name.lower() == "claude" for n in names)


def plan(target):
    cfg = read_json(CLAUDE / "mithtech-kit.local.json")
    man = read_json(CLAUDE / "mithtech-kit.manifest.json") or {}
    settings = read_json(CLAUDE / "settings.json")
    if cfg is None or settings is None:
        bad = "mithtech-kit.local.json" if cfg is None else "settings.json"
        sys.exit(f"STOP: {CLAUDE / bad} is not valid JSON. Fix it first; nothing was changed.")
    coding = Path(cfg["codingRoot"]).resolve() if cfg.get("codingRoot") else None
    p = {"settings": settings, "keep": [], "stop": []}

    # old kit folders: the known places in the home folder, and the one the settings name; never a copy among the projects
    seen, p["clones"] = set(), []
    for c in [cfg.get("kitPath"), HOME / "mithtech-claude-kit", HOME / "mithtech-kit"]:
        if not c or not Path(c).is_dir():
            continue
        c = Path(c).resolve()
        if c in seen or c == target or not is_kit(c):
            continue
        seen.add(c)
        if coding and coding in c.parents:
            continue
        p["clones"].append((c, unsafe(c)))

    md = read(CLAUDE / "CLAUDE.md")
    p["blocks"] = md.count(START)
    if p["blocks"] != md.count(END):
        p["stop"].append(f"{CLAUDE / 'CLAUDE.md'} has a broken kit block (start and end markers do not match)")
    p["md"] = re.sub(re.escape(START) + r".*?" + re.escape(END) + r"\n?", "", md, flags=re.S).strip()

    # permission rules: those the kit recorded, and those that name a kit folder
    folders = [str(c).replace("\\", "/") for c in {*seen, target, HOME / "mithtech-claude-kit", HOME / "mithtech-kit"}]
    added = man.get("added") or {}
    p["rules"] = {}
    for k in ("allow", "ask", "deny"):
        have = (settings.get("permissions") or {}).get(k) or []
        p["rules"][k] = [r for r in have if r in (added.get(k) or []) or any(f"{f}/kit/" in str(r).replace("\\", "/") for f in folders)]
        own = len(have) - len(p["rules"][k])
        if own:
            p["keep"].append(f"{own} of your own '{k}' permission rule(s)")
    line = (settings.get("statusLine") or {}).get("command", "") if isinstance(settings.get("statusLine"), dict) else ""
    p["statusline"] = bool(re.search(r"mithtech[\w-]*/kit/scripts/statusline\.mjs", line.replace("\\", "/")))
    if p["md"]:
        p["keep"].append(f"{len(p['md'].splitlines())} line(s) of your own in CLAUDE.md")
    if cfg:
        p["keep"].append("mithtech-kit.local.json (this computer's kit settings)")
    mem = list(CLAUDE.glob("projects/*/memory/*.md"))
    if mem:
        p["keep"].append(f"{len(mem)} memory file(s)")

    p["files"] = [CLAUDE / f for f in LEFTOVERS if (CLAUDE / f).exists()]
    p["jobs"] = [j for j in JOBS if (HOME / "Library/LaunchAgents" / f"{j}.plist").exists()] if sys.platform == "darwin" else []
    cache = CLAUDE / "plugins/cache/mithtech-kit/mithtech"
    p["cache"] = sorted(d for d in cache.iterdir() if d.is_dir()) if cache.is_dir() else []

    if target.exists():
        if not is_kit(target):
            if any(target.iterdir()):
                p["stop"].append(f"{target} exists and is not a kit folder; choose another with --dir")
        else:
            why = unsafe(target)
            branch = run("git", "-C", target, "rev-parse", "--abbrev-ref", "HEAD")[1]
            if why:
                p["stop"].append(f"{target}: {why}")
            elif branch != "main":
                p["stop"].append(f"{target} is on '{branch}', not 'main'")
    return p


def show(p, target):
    print("\nWill remove (a copy is kept):")
    out = []
    if p["blocks"]:
        out.append("the kit's rules in CLAUDE.md")
    n = sum(map(len, p["rules"].values()))
    if n:
        out.append(f"{n} kit permission rule(s) in settings.json")
    if p["statusline"]:
        out.append("the kit's status line setting")
    out += [f"old sync job {j}" for j in p["jobs"]] + [f"leftover {f.name}" for f in p["files"]]
    out += [f"old kit folder {c}" for c, why in p["clones"] if not why]
    if p["cache"]:
        out.append("old plugin versions: " + ", ".join(d.name for d in p["cache"]) + " (the installed one stays)")
    print("\n".join(f"  - {x}" for x in out) or "  - nothing")
    held = [(c, why) for c, why in p["clones"] if why]
    if held:
        print("\nWill leave alone, because work in it could be lost:")
        print("\n".join(f"  - {c}: {why}" for c, why in held))
    print("\nWill keep:")
    print("\n".join(f"  - {x}" for x in p["keep"]) or "  - nothing of your own was found")
    print(f"\nWill install: the current kit in {target}, with its rules, hooks and developer tools")


def fetch(target, repos):
    """A fresh clone next to the target, or the target fast-forwarded. Runs before anything is removed."""
    if is_kit(target):
        for url in repos:
            if run("git", "-C", target, "fetch", "--quiet", url, "main")[0] == 0:
                code, out = run("git", "-C", target, "merge", "--ff-only", "--quiet", "FETCH_HEAD")
                return None if code == 0 else f"cannot update {target}: {out.splitlines()[0] if out else 'not a fast-forward'}"
        return "cannot reach the kit's git server"
    tmp = target.with_name(target.name + ".new")
    if tmp.exists():
        return f"{tmp} is left from an earlier run; delete it and try again"
    target.parent.mkdir(parents=True, exist_ok=True)
    for url in repos:
        if run("git", "clone", "--quiet", "--branch", "main", url, tmp, timeout=900)[0] == 0 and is_kit(tmp):
            if target.exists():
                target.rmdir()  # plan() made sure that it is empty
            tmp.rename(target)
            return None
        shutil.rmtree(tmp, ignore_errors=True)
    return "cannot download the kit (check your network and your git login)"


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--dir", default=str(HOME / "mithtech-kit"))
    ap.add_argument("--repo")
    ap.add_argument("--no-tools", action="store_true")
    a = ap.parse_args()
    target, repos = Path(a.dir).expanduser().resolve(), [a.repo] if a.repo else REPOS

    need = []
    if not shutil.which("git"):
        need.append("git: https://git-scm.com/downloads")
    node = run("node", "--version")[1]
    m = re.match(r"v(\d+)", node)
    if not m or int(m.group(1)) < 20:
        need.append(f"Node.js 20 or newer (found: {node or 'none'}): https://nodejs.org")
    if need:
        sys.exit("STOP: install these first, then run this again:\n  - " + "\n  - ".join(need))

    p = plan(target)
    show(p, target)
    if p["stop"]:
        sys.exit("\nSTOP, nothing was changed:\n  - " + "\n  - ".join(p["stop"]))
    if not a.apply:
        print("\nNothing was changed. To do it: python3 clean-install.py --apply")
        return
    try:
        ok = input("\nDo this now? Type yes: ").strip().lower() == "yes"
    except EOFError:
        ok = False
    if not ok:
        sys.exit("Nothing was changed.")

    print("\nGetting the current kit ...")
    err = fetch(target, repos)
    if err:
        sys.exit(f"STOP: {err}. Your current setup was not changed.")

    old = CLAUDE / "mithtech-kit-old" / time.strftime("%Y%m%d-%H%M%S")
    old.mkdir(parents=True)
    for f in ("CLAUDE.md", "settings.json", "mithtech-kit.local.json", "mithtech-kit.manifest.json"):
        if (CLAUDE / f).exists():
            shutil.copy2(CLAUDE / f, old / f)
    print(f"Copies are in {old}")

    for j in p["jobs"]:
        plist = HOME / "Library/LaunchAgents" / f"{j}.plist"
        run("launchctl", "bootout", f"gui/{os.getuid()}/{j}")
        shutil.move(str(plist), str(old / plist.name))
    for f in p["files"]:
        shutil.move(str(f), str(old / f.name))
    if p["blocks"]:
        write(CLAUDE / "CLAUDE.md", p["md"] + "\n" if p["md"] else "")
    s = p["settings"]
    for k, rules in p["rules"].items():
        if rules:
            s["permissions"][k] = [r for r in s["permissions"][k] if r not in rules]
    if p["statusline"]:
        s.pop("statusLine", None)
    if any(p["rules"].values()) or p["statusline"]:
        write(CLAUDE / "settings.json", json.dumps(s, indent=2, ensure_ascii=False) + "\n")

    print("Installing. The first time can take several minutes ...")
    cmd = [shutil.which("node"), str(target / "kit" / "install.mjs")] + (["--no-tools"] if a.no_tools else [])
    if subprocess.run(cmd).returncode:
        for f in ("CLAUDE.md", "settings.json"):
            if (old / f).exists():
                shutil.copy2(old / f, CLAUDE / f)
        sys.exit(f"\nThe install failed. CLAUDE.md and settings.json are back as they were; the old kit folders were not moved.\nCopies: {old}")

    # old folders go last: until here, the old setup could still be restored
    for c, why in p["clones"]:
        if why:
            continue
        pending = c / "inbox" / "pending"
        for f in pending.glob("*.json") if pending.is_dir() else []:  # lessons that were not sent yet
            (target / "inbox" / "pending").mkdir(parents=True, exist_ok=True)
            shutil.copy2(f, target / "inbox" / "pending" / f.name)
        try:
            shutil.move(str(c), str(old / c.name))
            print(f"moved {c}")
        except OSError as e:
            print(f"could not move {c}: {e}")
    now = read(target / "kit" / "VERSION").strip()
    rest = [d for d in p["cache"] if d.name != now]
    if rest and claude_running():
        print("Old plugin versions stay for now: Claude Code is open and may use them. Close it and run this again to remove them.")
    else:
        for d in rest:
            shutil.rmtree(d, ignore_errors=True)
            print(f"removed plugin version {d.name}")
    print(f"\nDone: kit {now}. Restart Claude Code.")


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        sys.exit("\nStopped.")
