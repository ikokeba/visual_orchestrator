#!/usr/bin/env python3
"""評価の組：お題を Claude Code（claude -p）で動かし、出力を残す。

使い方（リポジトリの一番上で）:
    python3 eval/run_eval.py --models sonnet,opus,haiku --label base-1213
    python3 eval/run_eval.py --tasks T01,T08 --models haiku --label try
    python3 eval/run_eval.py --dry-run            # 動かさず、命令だけ見せる

各お題は 2 往復で動かす。
  1 回目：依頼の文だけを渡す（聞き取りをするかを見る）
  2 回目：決まった答えを渡す（作り切るかを見る）
  まだ何もできていなくて質問で終わっていたら、「推奨のままで最後まで」を
  最大 --max-extra 回だけ足す（足した回数も記録する）。

出力は eval/out/<label>/<model>/<task>/ に置く。
  work/            作業フォルダ（ここだけに書かせる）
  turnN.jsonl      claude の stream-json の記録
  turnN.txt        その回の最後の返事
  turnN_files.json その回の後の作業フォルダの一覧
  meta.json        時間・費用・往復の数・スキルの版
採点は eval/score.py。
"""
from __future__ import annotations

import argparse
import hashlib
import json
import os
import shutil
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent
TASKS = HERE / "tasks"
DELIVERABLE_EXT = {".html", ".png", ".jpg", ".jpeg", ".svg", ".pptx", ".pdf", ".glb", ".mp4", ".webm"}
FOLLOWUP = "推奨案のままで進めてください。ここから先は確認なしで、最後まで作ってください。"

# 作業に要る道具だけを許す。ここに無い命令は断られ、その記録も残る。
ALLOWED_TOOLS = [
    "Read", "Write", "Edit", "MultiEdit", "Glob", "Grep", "LS", "Skill", "TodoWrite", "Task", "Agent",
    "Bash(python3:*)", "Bash(python:*)", "Bash(py:*)", "Bash(node:*)", "Bash(npx:*)", "Bash(npm:*)",
    "Bash(bash:*)", "Bash(sh:*)", "Bash(ls:*)", "Bash(mkdir:*)", "Bash(cp:*)", "Bash(mv:*)",
    "Bash(cat:*)", "Bash(head:*)", "Bash(tail:*)", "Bash(wc:*)", "Bash(find:*)", "Bash(grep:*)",
    "Bash(cd:*)", "Bash(echo:*)", "Bash(sed:*)", "Bash(sort:*)", "Bash(file:*)", "Bash(du:*)",
]


def load_tasks(sel: str) -> list[dict]:
    out = []
    for d in sorted(TASKS.iterdir()):
        tj = d / "task.json"
        if not tj.exists():
            continue
        t = json.loads(tj.read_text(encoding="utf-8"))
        t["dir"] = d
        if sel in ("all", "") or t["id"] in sel.split(","):
            out.append(t)
    return out


def claude_bin() -> str:
    exe = shutil.which("claude") or shutil.which("claude.cmd")
    if not exe:
        sys.exit("claude（Claude Code）が見つかりません。PATH を確かめてください。")
    return exe


def snapshot(work: Path) -> list[dict]:
    files = []
    for p in sorted(work.rglob("*")):
        if p.is_file():
            st = p.stat()
            files.append({"path": p.relative_to(work).as_posix(), "size": st.st_size, "mtime": st.st_mtime})
    return files


def new_deliverables(before: set[str], files: list[dict]) -> list[str]:
    return [f["path"] for f in files if f["path"] not in before and
            (Path(f["path"]).suffix.lower() in DELIVERABLE_EXT or f["path"].endswith(".deck.json"))]


def ends_with_question(text: str) -> bool:
    tail = text.strip()[-300:]
    return "？" in tail or "?" in tail or "教えてください" in tail or "いかがでしょう" in tail


def skill_versions() -> dict:
    root = Path.home() / ".claude" / "skills"
    out = {}
    if not root.exists():
        return {"_note": "~/.claude/skills が見つからない"}
    for d in sorted(root.iterdir()):
        sk = d / "SKILL.md"
        if sk.exists():
            v = (d / "VERSION").read_text(encoding="utf-8").strip() if (d / "VERSION").exists() else ""
            out[d.name] = {"version": v, "skill_md_sha": hashlib.sha1(sk.read_bytes()).hexdigest()[:10]}
    return out


def run_turn(cmd: list[str], cwd: Path, log: Path, timeout: int) -> dict:
    t0 = time.time()
    res = {"session_id": None, "result": "", "cost_usd": None, "num_turns": None, "is_error": None,
           "timed_out": False, "returncode": None}
    with log.open("w", encoding="utf-8") as fh:
        try:
            p = subprocess.run(cmd, cwd=cwd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                               timeout=timeout, text=True, encoding="utf-8", errors="replace")
            out = p.stdout
            res["returncode"] = p.returncode
        except subprocess.TimeoutExpired as e:
            out = (e.stdout or b"").decode("utf-8", "replace") if isinstance(e.stdout, bytes) else (e.stdout or "")
            res["timed_out"] = True
        fh.write(out)
    for line in out.splitlines():
        try:
            ev = json.loads(line)
        except Exception:
            continue
        if ev.get("session_id"):
            res["session_id"] = ev["session_id"]
        if ev.get("type") == "result":
            res["result"] = ev.get("result") or ""
            res["cost_usd"] = ev.get("total_cost_usd")
            res["num_turns"] = ev.get("num_turns")
            res["is_error"] = ev.get("is_error")
    res["seconds"] = round(time.time() - t0, 1)
    return res


def run_one(model: str, task: dict, base: Path, a) -> None:
    rd = base / model / task["id"]
    if rd.exists() and (rd / "meta.json").exists() and not a.force:
        print(f"  済み（--force で作り直し）: {model} {task['id']}")
        return
    if rd.exists():
        shutil.rmtree(rd)
    work = rd / "work"
    work.mkdir(parents=True)
    for p in task["dir"].iterdir():
        if p.name == "task.json":
            continue
        (shutil.copytree if p.is_dir() else shutil.copy2)(p, work / p.name)
    inputs = {f["path"] for f in snapshot(work)}
    common = ["--model", model, "--output-format", "stream-json", "--verbose",
              "--permission-mode", "acceptEdits", "--allowedTools", ",".join(ALLOWED_TOOLS)]
    exe = "claude" if a.dry_run else claude_bin()
    prompts = [task["request"], task["answers"]]
    meta = {"model": model, "task": task["id"], "title": task["title"], "turns": [],
            "extra_followups": 0, "started": time.strftime("%Y-%m-%d %H:%M:%S")}
    sid = None
    i = 0
    while i < len(prompts):
        n = i + 1
        cmd = [exe, "-p", prompts[i]] + (["--resume", sid] if sid else []) + common
        if a.dry_run:
            print("   ", " ".join(f'"{c}"' if " " in c else c for c in cmd[:4]), "…")
            i += 1
            continue
        r = run_turn(cmd, work, rd / f"turn{n}.jsonl", a.timeout)
        (rd / f"turn{n}.txt").write_text(r["result"], encoding="utf-8")
        files = snapshot(work)
        (rd / f"turn{n}_files.json").write_text(json.dumps(files, ensure_ascii=False, indent=1), encoding="utf-8")
        r["new_deliverables"] = new_deliverables(inputs, files)
        meta["turns"].append(r)
        sid = r["session_id"] or sid
        print(f"    {n} 回目: {r['seconds']} 秒  費用 {r['cost_usd']}  成果物 {len(r['new_deliverables'])} 個")
        if not sid:
            print("    session_id が取れなかったので打ち切ります（turnN.jsonl を見てください）")
            break
        # 2 回目以降、まだ成果物が無く質問で終わっていたら、決まった一言を足す
        if n >= 2 and n == len(prompts) and not r["new_deliverables"] and ends_with_question(r["result"]) \
                and meta["extra_followups"] < a.max_extra:
            prompts.append(FOLLOWUP)
            meta["extra_followups"] += 1
        i += 1
    if a.dry_run:
        shutil.rmtree(rd)
        return
    meta["finished"] = time.strftime("%Y-%m-%d %H:%M:%S")
    meta["skills"] = skill_versions()
    (rd / "meta.json").write_text(json.dumps(meta, ensure_ascii=False, indent=1), encoding="utf-8")


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--models", default="sonnet,opus,haiku")
    ap.add_argument("--tasks", default="all", help="例: T01,T04（既定は全部）")
    ap.add_argument("--label", default=time.strftime("run-%Y%m%d-%H%M"))
    ap.add_argument("--out", default=str(HERE / "out"))
    ap.add_argument("--timeout", type=int, default=3600, help="1 回の往復の上限（秒）")
    ap.add_argument("--max-extra", type=int, default=2)
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()
    tasks = load_tasks(a.tasks)
    base = Path(a.out) / a.label
    print(f"お題 {len(tasks)} 個 × モデル {a.models} → {base}")
    for model in a.models.split(","):
        for t in tasks:
            print(f"  {model} {t['id']} {t['title']}")
            run_one(model, t, base, a)
    print("終わり。採点: python3 eval/score.py", base)


if __name__ == "__main__":
    main()
