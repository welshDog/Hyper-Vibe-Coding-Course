-- Real worked examples ("See It Done") for lessons 21 to 30. Also lets one lesson 28 table wrap on phones.

begin;

-- Stop if any of these lessons was edited after this was written.
do $guard$
begin
  if exists (
    select 1 from (values
      ('M21', 'f1509a950a79095b98daa976f08bbe74'),
      ('M22', '1367884bc2a1d65efdf65914c4b0d29a'),
      ('M23', 'a61823337736f48724a8c2292cd7be36'),
      ('M24', '5cc6ffee03a6c2879f6cecb961257c67'),
      ('M25', '0978fff4d20466408b7f4ffd6483cc54'),
      ('M26', '5fe082d8882623900c2286d1f4e79a69'),
      ('M27', '26e5cef02ecc6aa48d36c9daedfe6144'),
      ('M28', '4858f4c70aa258c3e50bc102aeaf4811'),
      ('M29', '3bd8a6663ca8ca51618e60f87ff5109e'),
      ('M30', '6a08cd7b39f9a2a6bb61047a4f70f935')
    ) as v(code, content_md5)
    left join public.hv_modules m on m.code = v.code
    where md5(m.content) is distinct from v.content_md5
  ) then
    raise exception 'A lesson has changed since this migration was written';
  end if;
end
$guard$;

update public.hv_modules set content = $hv$# 🐝 Multi-Agent Crews

**Module:** M21 | **Level:** Hyper-Pro | **XP:** 160 | **Coins:** 85 BROski$

> One agent doing everything is one agent losing context. This module builds a small crew of specialized agents — each with a narrow job — that hand work to each other cleanly instead of one do-everything chat drowning in scope.

---

## 🎯 What You'll Learn

- Why one agent handling planning + building + reviewing loses focus fast
- How to give each agent a single, named role
- How to design a real handoff protocol between agents
- Why an agent should only consume what the previous one produced — never freelance outside it
- How this builds directly on M7's Agent Architecture & Manifests

---

## 🧠 The Big Idea

A single agent juggling "plan this, build it, review it, fix it" behaves like a person context-switching every 30 seconds — it drops threads. A crew of narrow-role agents doesn't have that problem, because each one only ever has to hold *its own* job in its head. The planner never touches code. The builder never re-decides the plan. The handoff between them is the discipline that makes this work.

---

## 🛠️ The Crew

| Role | Job | Never does |
|---|---|---|
| Planner | Turns a goal into a scoped Mini-PRD | Write implementation code |
| Builder | Implements only what the Mini-PRD says | Change the plan mid-build |
| Reviewer | Checks the diff against the Mini-PRD | Add new scope |

---

## ⚡ Step-by-Step

### Step 1 — Give the Planner its manifest
Role: "Planner — turns one goal into one scoped Mini-PRD (Goal / Non-goals / Done means / Files allowed). Never writes code."

### Step 2 — Give the Builder its manifest
Role: "Builder — implements only the attached Mini-PRD, touching only its allowed files. If the Mini-PRD is unclear or incomplete, stop and ask — never guess or expand scope."

### Step 3 — Define the handoff artifact
The Planner's *only* output is a Mini-PRD (same shape as M19's). The Builder's *only* input is that Mini-PRD — no side-channel context, no "also do this while you're in there."

### Step 4 — Run a real 2-agent handoff
Use two separate chat sessions or CLI agent instances as the harness. Feed the Planner a real goal. Paste its Mini-PRD output, unedited, into the Builder. Watch whether the Builder stays inside the lines.

### Step 5 — Add the Reviewer
Feed the Reviewer the Mini-PRD and the Builder's diff. Its only question: does the diff match the Mini-PRD, file for file? Nothing else.

---

## 👀 See It Done

**The goal:** count how many times someone presses the button on the page from M2.

### What the Planner hands over
```md
# Mini-PRD: Count the presses

## Goal
Show how many times the button has been pressed.

## Non-goals
Do not change the colours or the heading. Do not save the number.

## Done means
Press the button 3 times. The page says "Pressed 3 times".

## Files allowed
index.html
```
No code. Just a clear, small job.

### What the Builder changes
```diff
+    let presses = 0;
     button.addEventListener('click', () => {
-      message.textContent = '🎉 It works! I am a builder now.';
+      presses += 1;
+      message.textContent = `Pressed ${presses} times`;
     });
```
One file. Only what the plan asked for.

### What the Reviewer says
```text
Files changed: index.html (allowed)
Goal met: yes, the number goes up on each press
Non-goals respected: yes, colours and heading are the same
Extra changes: none
Verdict: matches the Mini-PRD

Note for the Planner: it says "Pressed 1 times" after the first press.
The plan didn't cover that, so it belongs in a new Mini-PRD.
```
**That last note is the whole lesson.** The Reviewer spotted something, but didn't sneak it in. It went back to the Planner.

---

## 🌟 The Neurodivergent Edge

- **Narrow roles reduce your own context-holding load too** — you're not tracking "did the plan change" AND "is the code right" at once, you check one handoff at a time.
- **A clean handoff is a checkpoint you can trust** — if the Builder went off-script, it's visible immediately, not buried in a huge diff later.
- **This scales your own HyperSplit Agent (M14) habit** — from one task list to a real division of labor.

---

## ✨ Practical Task

Run a real 2-agent handoff: Planner produces a Mini-PRD for a small real feature, Builder implements only from it. Confirm the Builder's diff touches nothing outside the Mini-PRD's allowed files.

---

## 📊 XP Check

- [ ] Planner and Builder each given a narrow, single-purpose manifest
- [ ] A real Mini-PRD handed off unedited between them
- [ ] Builder's diff matches the Mini-PRD's allowed files exactly

**Complete all 3 → Claim your 160 XP + 85 BROski$ 🤑**
$hv$ where code = 'M21';

update public.hv_modules set content = $hv$# 🚦 Approval Gates & Guardrails

**Module:** M22 | **Level:** Hyper-Pro | **XP:** 170 | **Coins:** 90 BROski$

> Nothing an agent builds should ship unreviewed. This module builds a real "propose → wait for approval → execute" gate, so an agent's write actions never happen without your explicit yes.

---

## 🎯 What You'll Learn

- The difference between dry-run/read-only mode and write mode
- Why "diff-before-apply" matters more than "trust the agent"
- How to bound an agent's blast radius with an explicit allowed-file list
- How to build a real approval checkpoint that blocks execution without a signal
- Why this is the missing piece between M14's task-splitting and actually shipping

---

## 🧠 The Big Idea

An agent that can both propose AND execute a change is an agent that can also execute a *bad* change, unsupervised. An approval gate breaks that pairing apart: the agent proposes (shows you exactly what it would do), and only a real, explicit human signal lets it actually do it. This isn't about distrust — it's the same discipline M20's RULES.md already teaches ("never guess, ask"), applied to execution instead of just planning.

---

## 🛠️ Concepts

| Mode | What it does |
|---|---|
| Dry-run | Shows the diff, touches nothing |
| Write mode | Actually applies the change |
| Blast-radius limit | A hard list of files the agent may ever touch (from M20's RULES.md) |

---

## ⚡ Step-by-Step

### Step 1 — Build dry-run mode first
Whatever your agent task is, make its default behavior "compute and print the diff, change nothing." This should be the mode you can't accidentally skip.

### Step 2 — Add the approval checkpoint
The script/prompt contract should refuse to proceed past the diff until it receives an explicit, typed "approved" — not an assumed yes, not a timeout.

### Step 3 — Bound the blast radius
List the exact files the agent may touch, same shape as M19's Mini-PRD "Files allowed." Anything outside that list is refused outright, before the diff is even shown.

### Step 4 — Wire write mode
Only once "approved" is received does the agent apply the change for real — using the exact diff that was shown, not a re-generated one (an approved diff should never silently change between approval and execution).

### Step 5 — Test the refusal path
Try to get the agent to write without approval. It should refuse every time, cleanly, not just "usually."

---

## 👀 See It Done

This is a complete approval gate. Put it in the same folder as your `index.html` from M2, and call it `gate.py`:

```python
import difflib
import json
import sys
from datetime import datetime, timezone
from pathlib import Path

ALLOWED = {"index.html"}          # the only file this agent may touch


def log(action, status, files):
    event = {
        "action": action,
        "status": status,
        "files_touched": files,
        "timestamp": datetime.now(timezone.utc).isoformat(timespec="seconds"),
    }
    with open("agent-log.jsonl", "a", encoding="utf-8") as f:
        f.write(json.dumps(event) + "\n")


def propose(action, filename, old, new, write=False):
    # 1. Wrong file? Stop before showing anything.
    if filename not in ALLOWED:
        log(action, "rejected", [])
        return print(f"REFUSED: {filename} is not on the allowed list.")

    before = Path(filename).read_text(encoding="utf-8")
    after = before.replace(old, new)
    if after == before:
        return print("Nothing to change.")

    # 2. Show exactly what would change.
    for line in difflib.unified_diff(
        before.splitlines(), after.splitlines(), "now", "proposed", n=0, lineterm=""
    ):
        print(line)
    log(action, "proposed", [filename])

    # 3. Dry run is the default. It stops here.
    if not write:
        return print("\nDry run. Nothing was changed.")

    # 4. Only the exact word counts as a yes.
    if input("\nType approved to apply this: ") != "approved":
        log(action, "rejected", [])
        return print("Not approved. Nothing was changed.")
    log(action, "approved", [filename])

    # 5. Write the same text you just saw.
    Path(filename).write_text(after, encoding="utf-8")
    log(action, "executed", [filename])
    print("Done.")


if __name__ == "__main__":
    propose(
        "Make the heading friendlier",
        "index.html",
        "Hello, I made this!",
        "Welcome to my corner of the internet",
        write="--write" in sys.argv,
    )
```

### Run it with nothing extra
```bash
python gate.py
```
```text
-    <h1>Hello, I made this!</h1>
+    <h1>Welcome to my corner of the internet</h1>

Dry run. Nothing was changed.
```
*(If it says "Nothing to change", your heading is different. Put your own heading in the `propose` part at the bottom.)*

### Run it for real, but say the wrong thing
```bash
python gate.py --write
```
```text
Type approved to apply this: yes
Not approved. Nothing was changed.
```
Even `yes` isn't enough. Only the exact word works, so you can't agree by accident.

### Now approve it
Run it again and type `approved`. It says `Done.` Refresh your page to see the new heading.

**Try this too:** change `"index.html"` in the `propose` part to `".env"`. It refuses straight away, before showing you anything.

---

## 🌟 The Neurodivergent Edge

- **You review one diff, not a wall of trust-based assumptions** — a small, concrete decision beats an open-ended "did that go okay?"
- **The gate is calm, not adversarial** — it's not "the agent might betray you," it's "nothing executes without a clear yes," the same energy as M17's Focus Panic Mode's permission-to-stop.
- **Bounded blast radius means a bad diff is small and safe to reject** — never a sprawling, scary mess to untangle.

---

## ✨ Practical Task

Wire a toy agent task so it must print a diff and wait for typed approval before any file write happens. Confirm it refuses to write when you don't approve.

---

## 📊 XP Check

- [ ] Dry-run mode built and confirmed as the default
- [ ] Approval checkpoint refuses to proceed without an explicit signal
- [ ] Blast-radius file list enforced before the diff is even shown

**Complete all 3 → Claim your 170 XP + 90 BROski$ 🤑**
$hv$ where code = 'M22';

update public.hv_modules set content = $hv$# 🔍 Watching Your Agents: Action Logs

**Module:** M23 | **Level:** Hyper-Pro | **XP:** 180 | **Coins:** 95 BROski$

> M10 taught you to watch whether your app is healthy. This module teaches you to watch whether your agents behaved — a structured log of exactly what ran, what changed, and what was approved.

---

## 🎯 What You'll Learn

- The real difference between app observability (M10) and agent behavior logging (this module)
- How to instrument an agent script to emit structured events, not free-text logs
- What's actually worth capturing per agent action
- How to turn a raw event stream into a real timeline you can answer questions from
- Why this is the evidence layer behind M22's approval gate

---

## 🧠 The Big Idea

M10's observability answers "is the app up?" It says nothing about "what did my agent actually do an hour ago, and why?" That's a different question, and it needs a different log: not server metrics, but a structured record of every agent action — proposed, approved, executed, rejected — that you can actually reconstruct a session from.

---

## 🛠️ What Gets Logged

| Field | Why it matters |
|---|---|
| `action` | What the agent proposed or did |
| `status` | proposed / approved / executed / rejected |
| `files_touched` | Ties directly to M22's blast-radius list |
| `timestamp` | Reconstructs the real order of events |

---

## ⚡ Step-by-Step

### Step 1 — Define the event shape
One JSON object per action: `{action, status, files_touched, timestamp}`. Nothing free-text or vague — structured fields you can actually filter and grep.

### Step 2 — Instrument the agent script
Every time your M22 approval gate proposes, approves, executes, or rejects something, emit one of these events. Append-only, never overwritten.

### Step 3 — Store it somewhere durable
A flat JSONL file is enough to start — one event per line, easy to tail and grep.

### Step 4 — Build the timeline
Turn a real session's event stream into a plain-English sequence: what was proposed, what got approved, what actually executed, in order.

### Step 5 — Answer a real question from it
Pick a real past agent session and answer "what exactly changed and why" using *only* the log — no memory, no guessing.

---

## 👀 See It Done

Good news: the `gate.py` from M22 **already writes a log**. Look for its `log()` function. Each time something happens, it adds one line to `agent-log.jsonl`:

```json
{"action": "Make the heading friendlier", "status": "proposed", "files_touched": ["index.html"], "timestamp": "2026-12-29T01:35:31+00:00"}
```

### Turn the log into a story
Save this next to it as `timeline.py`:

```python
import json

with open("agent-log.jsonl", encoding="utf-8") as f:
    for line in f:
        e = json.loads(line)
        files = ", ".join(e["files_touched"]) or "no files"
        print(f"{e['timestamp'][11:19]}  {e['status']:<9} {e['action']} ({files})")
```

Run `python timeline.py`. Here's what one session looks like:

```text
01:35:31  proposed  Make the heading friendlier (index.html)
01:36:10  rejected  Make the heading friendlier (no files)
01:37:02  proposed  Make the heading friendlier (index.html)
01:37:09  approved  Make the heading friendlier (index.html)
01:37:09  executed  Make the heading friendlier (index.html)
01:38:20  rejected  Read my secrets (no files)
```

### Answer the question from the log
**What changed, and why?**

> `index.html` changed once, at 01:37, to make the heading friendlier. I said no the first time and yes the second time. Something also tried to read a file it wasn't allowed to, and it was refused.

Every word of that comes from the log. Nobody had to remember anything.

*The times are in UTC, so they may not match your clock.*

---

## 🌟 The Neurodivergent Edge

- **Externalized memory again, one level up from M13's Micro-Wins** — you don't have to remember what an agent did, the log remembers for you.
- **Structured beats free-text** — a field you can grep beats a paragraph you have to re-read to understand.
- **This is the evidence an approval gate needs to actually mean something** — "I approved that" is provable, not just remembered.

---

## ✨ Practical Task

Instrument a real agent script to emit structured JSON events for one real task. Tail and grep the resulting log into a plain timeline, then answer "what changed and why" using only the log.

---

## 📊 XP Check

- [ ] Structured event shape defined and used consistently
- [ ] A real session logged, append-only
- [ ] Produced a plain-English timeline from the raw log
- [ ] Answered "what changed and why" using only the log

**Complete all 4 → Claim your 180 XP + 95 BROski$ 🤑**
$hv$ where code = 'M23';

update public.hv_modules set content = $hv$# 📈 Prometheus + Grafana for Vibe Coders

**Module:** M24 | **Level:** Hyper-Pro | **XP:** 190 | **Coins:** 100 BROski$

> M23 gave you a log of what your agents did. This module gives you a log of what your *systems* are doing — the same Prometheus + Grafana stack this ecosystem's own production services run, brought down to one metric you actually care about.

---

## 🎯 What You'll Learn

- The difference between a counter (only goes up) and a gauge (goes up and down)
- How Prometheus actually gets data — it scrapes, it isn't pushed to
- How to stand up a local Prometheus + Grafana pair with docker-compose
- How to write one alert rule that fires on a real condition
- How to build one dashboard panel you'd actually look at

---

## 🧠 The Big Idea

Logs (M23) tell you what happened, one event at a time. Metrics tell you the *shape* of what's happening over time — is this number trending up, is it spiking, did it cross a line you care about. You don't need a fleet of services to learn this: one small app, one real metric, one panel, one alert. The habit transfers directly to production scale later.

---

## 🛠️ Metric Types

| Type | Behavior | Example |
|---|---|---|
| Counter | Only increases (until restart) | Total requests served |
| Gauge | Goes up and down | Current queue length |
| Histogram | Buckets of observed values | Request latency distribution |

---

## ⚡ Step-by-Step

### Step 1 — Pick one real metric
Not five, not "everything" — one number from your own app that would actually tell you something (requests handled, jobs queued, errors seen).

### Step 2 — Expose it
Add a `/metrics` endpoint to your app that Prometheus can scrape (most languages have a client library for this — the format is plain text, not magic).

### Step 3 — Stand up Prometheus + Grafana locally
A docker-compose file with two services: `prometheus` scraping your app's `/metrics` endpoint on an interval, `grafana` pointed at Prometheus as a data source.

### Step 4 — Build one panel
In Grafana, one panel graphing your one metric over time. Resist the urge to build a wall of panels before you've earned the first one.

### Step 5 — Write one alert rule
Pick a real threshold ("if this gauge stays above X for 5 minutes") and confirm it actually fires — force the condition, don't just trust the YAML.

---

## 👀 See It Done

**The one metric:** how many jobs are waiting in a queue. You type the number yourself, so you can **make the alert fire on purpose**.

*You need Docker for this one. Short on memory? Close other big apps first.*

### 1. The app
Make a new folder. Save this as `app.py`:
```python
from prometheus_client import Gauge, start_http_server

waiting = Gauge("jobs_waiting", "Jobs waiting in the queue")
start_http_server(8001, addr="127.0.0.1")
print("Metrics are at http://localhost:8001/metrics")

while True:
    waiting.set(float(input("How many jobs are waiting? ")))
```
```bash
python -m pip install prometheus-client
python app.py
```
Type `3` and press Enter. Leave it running.

### 2. Tell Prometheus where to look
Save this as `prometheus.yml`:
```yaml
global:
  scrape_interval: 5s
  evaluation_interval: 5s

rule_files:
  - alerts.yml

scrape_configs:
  - job_name: my-app
    static_configs:
      - targets: ["host.docker.internal:8001"]
```

### 3. The one alert
Save this as `alerts.yml`. It means: more than 10 jobs, for 30 seconds.
```yaml
groups:
  - name: my-app
    rules:
      - alert: TooManyJobsWaiting
        expr: jobs_waiting > 10
        for: 30s
```

### 4. Start both tools
Save this as `docker-compose.yml`:
```yaml
services:
  prometheus:
    image: prom/prometheus:v2.55.1
    ports: ["127.0.0.1:9091:9090"]
    volumes:
      - ./prometheus.yml:/etc/prometheus/prometheus.yml:ro
      - ./alerts.yml:/etc/prometheus/alerts.yml:ro
  grafana:
    image: grafana/grafana:13.0.1
    ports: ["127.0.0.1:3002:3000"]
```
In a second terminal, in the same folder:
```bash
docker compose up -d
```

### 5. Make it fire
Go back to your app and type `25`. Then open [localhost:9091/alerts](http://localhost:9091/alerts) and refresh now and then.

You'll see the alert go **inactive → pending → firing**. Type `3` again and it calms down.

### 6. The one panel
1. Open [localhost:3002](http://localhost:3002). It can take a minute to wake up. Sign in with `admin` and `admin`, then choose a new password.
2. Add a **Prometheus** data source. For the address, use `http://prometheus:9090`.
3. Make a new dashboard with one panel, and use `jobs_waiting` as the query.

When you're done, `docker compose down` removes both tools.

---

## 🌟 The Neurodivergent Edge

- **One metric, one panel, one alert** — the same "don't scope-creep the practical task" discipline as every module before this, applied to observability instead of code.
- **A graph is a external memory for "is this normal?"** — you don't have to hold "was this always like this" in your head, the trend line answers it.
- **An alert that actually fires beats a dashboard nobody checks** — passive dashboards get ignored; a real, tested alert is the part that catches you off-guard less.

---

## ✨ Practical Task

Stand up a local Prometheus + Grafana stack tracking one real metric from your own app. Ship one dashboard panel. Force the condition and confirm your one alert rule actually fires.

---

## 📊 XP Check

- [ ] One real metric exposed via a `/metrics` endpoint
- [ ] Local Prometheus + Grafana stack running via docker-compose
- [ ] One dashboard panel shipped
- [ ] One alert rule confirmed to actually fire

**Complete all 4 → Claim your 190 XP + 100 BROski$ 🤑**
$hv$ where code = 'M24';

update public.hv_modules set content = $hv$# 🧯 Incident Response, ND Style

**Module:** M25 | **Level:** Hyper-Pro | **XP:** 200 | **Coins:** 105 BROski$

> M17's Focus Panic Mode gave you permission to stop when your own build spirals. This module extends that same calm-under-pressure discipline to a *production* incident — something is broken, people are affected, and panic makes it worse, not better.

---

## 🎯 What You'll Learn

- The 4-step shape every real incident follows: detect → stop the bleeding → roll back clean → diagnose after
- Why "stash, don't improvise" beats trying to fix-forward mid-incident
- Why `git revert` is the safe rollback and `git reset --hard` is not
- Why diagnosis belongs *after* the bleeding stops, never during
- How this scales M17's personal panic-mode habit to something other people depend on

---

## 🧠 The Big Idea

M17 taught you to notice your own spiral and hit pause. A production incident is the same nervous-system event, except now the clock is running for other people too, which makes the pull to "just try something" stronger — and more dangerous. The fix is the same discipline, formalized into an order of operations you follow *every time*, so you're never improvising decisions under the worst possible conditions to make good decisions in.

---

## 🛠️ The 4 Steps

| Step | What it means | What it's not |
|---|---|---|
| Detect | Confirm it's actually broken, not a flake | Guessing from a gut feeling |
| Stop the bleeding | Roll back to the last known-good state | Trying to patch the bug live |
| Roll back clean | `git revert`, redeploy the previous good commit | `git reset --hard` on shared history |
| Diagnose after | Root-cause once things are stable | Debugging mid-incident under pressure |

---

## ⚡ Step-by-Step

### Step 1 — Write your own 5-step runbook, before you need it
A short, personal checklist: how you confirm something's actually broken, who/what you check, and the exact rollback command you'll run. Written calm, for you-in-a-panic to follow.

### Step 2 — Detect for real
Confirm the break with evidence (an error rate, a failed health check, M23's action log, M10's dashboard) — not vibes.

### Step 3 — Stop the bleeding first
`git revert` the bad commit and redeploy. Do not attempt a live fix. The goal is "stable," not "correct" — correct comes later.

### Step 4 — Confirm stable
Check the same evidence source from Step 2 again. Don't move on until it's actually green.

### Step 5 — Diagnose after, not during
Only once things are stable do you dig into *why* it broke — with the pressure off, you'll do it better anyway.

---

## 👀 See It Done

Here's a real incident, on purpose, using the page from M2.

### The runbook, written first
```md
# If my page breaks

1. CHECK: run `python check.py`. Does it say BROKEN?
2. LOOK: run `git log --oneline`. What went in last?
3. UNDO: run `git revert --no-edit HEAD`
4. CHECK AGAIN: run `python check.py`. Don't move on until it says OK.
5. ONLY NOW, find out why: run `git show HEAD~1`
```

### The setup
Make a new folder with a copy of your `index.html`, and save this as `check.py`:
```python
from pathlib import Path

page = Path("index.html").read_text(encoding="utf-8")
if 'id="magic"' in page and "getElementById('magic')" in page:
    print("OK: the button is wired up")
else:
    print("BROKEN: the button does nothing")
```
```bash
git init
git add .
git commit -m "Working page"
python check.py
```
```text
OK: the button is wired up
```

### Break it
In `index.html`, change `<button id="magic">` to `<button id="sparkle">`. It looks harmless! Save it, then:
```bash
git add .
git commit -m "Rename the button"
```

### Follow the runbook
```text
> python check.py
BROKEN: the button does nothing

> git log --oneline
96ca948 Rename the button
ab75ef0 Working page

> git revert --no-edit HEAD

> python check.py
OK: the button is wired up
```
**The page works again, and nobody knows why it broke yet. That's fine.**

### Now find out why
`git show HEAD~1` shows the bad change:
```diff
-    <button id="magic">Press me</button>
+    <button id="sparkle">Press me</button>
```
The button got a new name, but the JavaScript was still looking for the old one. Next time, change both together.

---

## 🌟 The Neurodivergent Edge

- **A pre-written runbook is an externalized decision** — panic-you doesn't have to invent a plan from scratch, panic-you just follows the one calm-you already wrote.
- **"Stop the bleeding" is permission to not fix it perfectly right now** — same energy as M17's Focus Panic Mode, aimed outward this time.
- **Splitting rollback from diagnosis protects your focus** — you're never trying to hold "is it stable" and "why did it break" in your head at the same time.

---

## ✨ Practical Task

Deliberately break something in a disposable sandbox repo. Run your own 5-step runbook for real: detect it, stop the bleeding with a clean `git revert`, confirm stable, then diagnose after — in that order, not improvised.

---

## 📊 XP Check

- [ ] A personal 5-step runbook written before the practical task
- [ ] A real break detected using actual evidence, not a guess
- [ ] Rolled back clean via `git revert`, confirmed stable
- [ ] Diagnosis done only after stability was confirmed

**Complete all 4 → Claim your 200 XP + 105 BROski$ 🤑**
$hv$ where code = 'M25';

update public.hv_modules set content = $hv$# 💰 Designing a Reward Economy

**Module:** M26 | **Level:** Hyper-Pro | **XP:** 210 | **Coins:** 110 BROski$

> Every XP/coin number you've earned through M1-M25 came from a reward economy someone had to design. This module opens Track B by teaching you that design, using this course's own real `award_tokens()` dedup rule as the worked example.

---

## 🎯 What You'll Learn

- The three parts of any reward economy: sources, sinks, and the ledger between them
- Why every earn event needs a stable dedup key, not just a good intention
- What the "dopamine cliff" failure mode looks like and why badly-paced rewards cause it
- How to spec a reward ledger before writing a line of code for it
- Why this is the mechanic behind the XP/coins you've been earning this whole course

---

## 🧠 The Big Idea

A reward economy is just three things: **sources** (where value enters — completing a module, a quiz pass), **sinks** (where value leaves — spending coins in the shop), and a **ledger** recording every movement between them. The part people skip, and the part that actually matters, is the dedup key: if a network retry can replay the same "earn" request twice, your economy just handed out free money. This repo's own `award_tokens()` requires a stable `p_source_id` for exactly this reason — without it, a retried request double-grants.

---

## 🛠️ The Three Parts

| Part | What it is | Failure if missing |
|---|---|---|
| Source | Where value enters (earn) | No reward exists — nobody engages |
| Sink | Where value leaves (spend) | Value only accumulates — inflation, no meaning |
| Dedup key | A stable id tied to the exact earn event | Retries double-grant — the economy silently breaks |

---

## ⚡ Step-by-Step

### Step 1 — List your real sources
For a toy app of your choice, name 2-3 concrete actions that should earn value. Vague ("being active") doesn't count — each source needs a clear trigger.

### Step 2 — List your real sinks
Name at least one place that value can actually leave the system. An economy with only sources and no sinks isn't an economy, it's a counter.

### Step 3 — Design the dedup key for each source
For every earn action, decide *exactly* what makes one earn event unique (a module ID + user ID, an order ID, a quiz attempt ID) — this is what a retry has to match against to be rejected as a duplicate.

### Step 4 — Spec the ledger row shape
One row per movement: who, how much, source or sink, the dedup key, a timestamp. Nothing computed by summing scattered fields — the ledger is the single source of truth.

### Step 5 — Sanity-check the pacing
Look at your source values relative to how often a user hits them. If someone can max out the whole reward system in one sitting, that's the dopamine cliff — good pacing keeps *some* reason to come back.

---

## 👀 See It Done

**The toy app:** a tiny sticker shop that gives coins for finishing lessons.

### The plan
| What happens | Coins | Type | Dedup key |
|---|---|---|---|
| Finish a lesson | +50 | earn | `earn:lesson-1:u1` |
| Buy a sticker | -30 | spend | `spend:order-77` |
| Send it back | +30 | refund | `refund:order-77` |

Look at the keys. Each one names **exactly one event**: this lesson, this person, this order.

### Try it
This runs on Python alone, with nothing to install. Save it as `ledger.py`:
```python
import sqlite3

db = sqlite3.connect("shop.db")
db.executescript("""
create table if not exists people (id text primary key, name text not null);
create table if not exists ledger (
  id         integer primary key,
  person_id  text not null references people(id),
  amount     integer not null,          -- plus is earned, minus is spent
  kind       text not null,             -- earn, spend or refund
  dedup_key  text not null unique,      -- the same event can never be saved twice
  created_at text not null default current_timestamp
);
insert or ignore into people values ('u1', 'Sam'), ('u2', 'Ash');
""")


def move(person, amount, kind, key):
    row = db.execute(
        "insert or ignore into ledger (person_id, amount, kind, dedup_key) values (?, ?, ?, ?)",
        (person, amount, kind, key),
    )
    db.commit()
    print(f"{'saved  ' if row.rowcount else 'ignored'}  {amount:+4}  {key}")


move("u1", 50, "earn", "earn:lesson-1:u1")
move("u1", 50, "earn", "earn:lesson-1:u1")      # the same request, sent twice
move("u1", -30, "spend", "spend:order-77")
move("u1", 30, "refund", "refund:order-77")
move("u2", 10, "earn", "earn:lesson-1:u2")

print("Sam has", db.execute("select sum(amount) from ledger where person_id = 'u1'").fetchone()[0])
```
```bash
python ledger.py
```
```text
saved     +50  earn:lesson-1:u1
ignored   +50  earn:lesson-1:u1
saved     -30  spend:order-77
saved     +30  refund:order-77
saved     +10  earn:lesson-1:u2
Sam has 50
```
**See line 2?** The same request came in twice, and the second one was ignored. No free money.

Now run it again. Everything is ignored, and Sam still has 50.

*A real shop also needs to check that someone has enough coins before they spend them. That's a great next step.*

---

## 🌟 The Neurodivergent Edge

- **A dedup key is externalized trust** — you don't have to hope a retry "probably" won't double-pay, the key makes it structurally impossible.
- **Sources and sinks named explicitly beat a vague "points system"** — a concrete spec is something you can actually check your work against.
- **Avoiding the dopamine cliff protects long-term motivation, not just the first session** — the same principle behind M13's Micro-Wins, one level up: rewards that stay meaningful over time, not just at the start.

---

## ✨ Practical Task

Spec a 3-action reward ledger for a toy app: at least one earn source, one spend sink, one refund/reversal path — with an explicit, unique dedup key for every earn event.

---

## 📊 XP Check

- [ ] At least one concrete earn source named with its trigger
- [ ] At least one concrete spend sink named
- [ ] A dedup key defined for every earn action
- [ ] Ledger row shape specced with dedup key included

**Complete all 4 → Claim your 210 XP + 110 BROski$ 🤑**
$hv$ where code = 'M26';

update public.hv_modules set content = $hv$# 📊 Building a Living Dashboard

**Module:** M27 | **Level:** Hyper-Pro | **XP:** 220 | **Coins:** 115 BROski$

> M18 taught you to build a personal workflow view. This module takes that same instinct to product scale — a real dashboard other people can rely on, backed by a real multi-table join, not a single source dump.

---

## 🎯 What You'll Learn

- The sharpened difference between a personal view (M18) and a product-scale dashboard
- How to write a real aggregation query joining 2+ tables (a DB view or RPC)
- How to pick the one question a dashboard should actually answer
- How to avoid the "kitchen sink" dashboard that answers nothing well
- Why a dashboard serving other people carries different stakes than a personal one

---

## 🧠 The Big Idea

M18's Personal Dev Dashboard answered questions for you alone, on your own terms. This module scales that instinct to "what does someone else need to know at a glance" — answered by one real join across real tables, not five disconnected widgets bolted together. A dashboard that tries to answer everything ends up answering nothing clearly.

---

## 🛠️ Personal vs. Product-Scale

| Layer | Personal (M18) | Product-scale (this module) |
|---|---|---|
| Data source | One tool's local state | A real DB view/RPC joining 2+ tables |
| Audience | Just you | Someone else, relying on it |
| Question answered | Whatever's convenient | One specific question, chosen on purpose |

---

## ⚡ Step-by-Step

### Step 1 — Pick the one question
Before any query, write down exactly what question this screen answers. If you can't state it in one sentence, it's not scoped yet.

### Step 2 — Identify the 2+ tables
Name the real tables/sources that together answer it. A dashboard backed by one table is usually just a list view wearing a dashboard's clothes.

### Step 3 — Write the real join
A DB view or RPC (the same pattern this course's own `hv_modules` + `hv_quizzes` join uses to grade you) that actually joins them server-side — don't fetch two datasets and glue them together in the frontend.

### Step 4 — Build exactly one screen
Render the join's result. Resist adding a second question's worth of widgets.

### Step 5 — Hand it to someone else
Show it to a real person who isn't you and confirm they can answer the one question from it, unassisted.

---

## 👀 See It Done

**The one question:** *Who can buy a 40-coin sticker?*

It uses the `shop.db` file that M26's example made. The answer needs two tables: `people` has the names, and `ledger` has the coins.

Save this in the same folder as `dashboard.py`:
```python
import html
import sqlite3

db = sqlite3.connect("shop.db")
db.executescript("""
drop view if exists sticker_check;
create view sticker_check as
select p.name,
       coalesce(sum(l.amount), 0) as coins,
       coalesce(sum(l.amount), 0) >= 40 as can_buy
from people p
left join ledger l on l.person_id = p.id
group by p.id, p.name;
""")

rows = ""
for name, coins, can_buy in db.execute("select * from sticker_check order by name"):
    rows += f"<tr><td>{html.escape(name)}</td><td>{coins}</td><td>{'Yes' if can_buy else 'Not yet'}</td></tr>"

page = f"""<!DOCTYPE html>
<html lang="en">
<meta charset="utf-8">
<title>Sticker check</title>
<style>body {{ font-family: sans-serif; padding: 2rem; }} td, th {{ padding: .5rem 1rem; text-align: left; }}</style>
<main>
<h1>Who can buy a 40-coin sticker?</h1>
<table><tr><th>Name</th><th>Coins</th><th>Can buy?</th></tr>{rows}</table>
</main>
</html>"""
with open("dashboard.html", "w", encoding="utf-8") as f:
    f.write(page)
print("Open dashboard.html")
```
```bash
python dashboard.py
```

Open `dashboard.html`:

| Name | Coins | Can buy? |
|---|---|---|
| Ash | 10 | Not yet |
| Sam | 50 | Yes |

### Why it works
- **The database does the joining.** The page only shows the answer.
- **It uses `left join`,** so someone with no coins yet still appears, with 0.
- **There's no chart and no second table.** Those would answer other questions.

**The stranger test:** show it to someone and ask only, *"Who can buy a sticker?"* If they answer without your help, you're done.

*Using Supabase? Create your view `with (security_invoker = true)`. Without it, a view can show people rows that your security rules were meant to hide.*

---

## 🌟 The Neurodivergent Edge

- **One question per screen is the same "no scope creep" discipline as every practical task** — applied to product design instead of code.
- **A server-side join is externalized correctness** — you're not trusting the frontend to glue two truths together consistently every time.
- **Building for someone else forces the "does this make sense to a stranger" pass** a personal dashboard lets you skip.

---

## ✨ Practical Task

Ship one dashboard screen that answers one specific question, backed by a real database view or RPC joining at least two tables. Confirm a real person who isn't you can answer that question from it unassisted.

---

## 📊 XP Check

- [ ] The one question this screen answers is written down in one sentence
- [ ] Backed by a real join (DB view/RPC) across 2+ tables, not frontend-glued data
- [ ] Exactly one screen shipped, no scope creep into a second question
- [ ] A real person who isn't you confirmed they could answer the question from it

**Complete all 4 → Claim your 220 XP + 115 BROski$ 🤑**
$hv$ where code = 'M27';

update public.hv_modules set content = $hv$# ⛓️ On-Chain Basics for Builders

**Module:** M28 | **Level:** Hyper-Pro | **XP:** 230 | **Coins:** 120 BROski$

> Enough real Web3 literacy to understand what a BROskiPet dNFT actually is — no hype, just minting, metadata, and the on-chain/off-chain split, using this ecosystem's real pet-evolution model as the worked case study.

---

## 🎯 What You'll Learn

- What minting actually does at the contract level
- The difference between on-chain state and off-chain metadata, and why almost everything lives off-chain
- How a metadata schema is structured (name, image, attributes)
- How BROskiPets' real evolution model splits on-chain ownership from off-chain game state
- Why "it's on the blockchain" doesn't mean "everything about it is on the blockchain"

---

## 🧠 The Big Idea

A dNFT's image, level, and stats almost never live on-chain — token ID and owner do. Everything else is metadata, referenced by a URI, usually stored off-chain. Understanding that split is most of understanding Web3 at all — once you see it, "the blockchain" stops feeling like magic and starts feeling like a specific, small piece of a larger system.

---

## 🛠️ Where Things Actually Live

| Layer | Lives where | Example |
|---|---|---|
| Ownership (token ID → address) | On-chain | Wallet address holds token #4021 |
| Metadata (name, image, attributes) | Usually off-chain | JSON at a URI the token points to |
| Evolving game state (level, mood, care) | Off-chain, in this repo's real Supabase tables | A BROskiPet's live pet-state row |

---

## ⚡ Step-by-Step

### Step 1 — Trace a real mint
Follow one BROskiPet mint end-to-end conceptually: what transaction happens on-chain, what token ID gets assigned, what address becomes the owner.

### Step 2 — Find where the metadata actually lives
Identify the URI a token points to and what's actually inside it (name, image, attributes array).

### Step 3 — Separate on-chain from off-chain
For BROskiPets specifically, write down which fields are on-chain (ownership) vs. off-chain (evolution state, mood, care stats).

### Step 4 — Design a metadata schema
For a toy dNFT idea of your own, write the JSON shape: name, image, attributes — matching the standard shape real marketplaces expect.

### Step 5 — Explain the split to someone else
In your own words, explain why a pet's level living off-chain doesn't make the pet "less real" — it's a design choice, not a shortcut.

---

## 👀 See It Done

Let's look at a real pet: **SpiderEep #1**, on the Base Sepolia **test** network. You don't need a wallet or any money. This only reads.

Save this as `pet.py` and run it:
```python
import json
import urllib.request

CONTRACT = "0x8012AA2401e145e485BDcB8185F914708FCdAC9E"
TOKEN = 1


def ask(function):
    data = function + f"{TOKEN:064x}"
    body = {"jsonrpc": "2.0", "id": 1, "method": "eth_call",
            "params": [{"to": CONTRACT, "data": data}, "latest"]}
    request = urllib.request.Request(
        "https://sepolia.base.org",
        json.dumps(body).encode(),
        {"Content-Type": "application/json", "User-Agent": "Mozilla/5.0"},
    )
    with urllib.request.urlopen(request, timeout=15) as reply:
        return json.load(reply)["result"]


owner = ask("0x6352211e")                    # ownerOf
raw = bytes.fromhex(ask("0xc87b56dd")[2:])   # tokenURI
uri = raw[64:64 + int.from_bytes(raw[32:64], "big")].decode()

print("Owner:   ", "0x" + owner[-40:])
print("Metadata:", uri)
print("Open:    ", uri.replace("ipfs://", "https://gateway.pinata.cloud/ipfs/"))
```
```text
Owner:    0x8080b16315e33bf2ae26e132e8ff645293949532
Metadata: ipfs://QmWbsqkwRJjbTMQ16nBH7YYZ2AM9GQRJBc2hHkLDFrz183
```
That's what the blockchain knows: **who owns it, and where to find the rest.** (If the pet has changed since this was written, your answer may be different.)

### Now open the metadata
Open the link it prints. Here's part of it:
```json
{
  "name": "SpiderEep #1",
  "image": "ipfs://bafybeiebdzvo3u624m4r5dojp5sw6gek3yupqbeem6ga7edqthjqb4xb6u",
  "attributes": [
    { "trait_type": "Species", "value": "Spider" },
    { "trait_type": "Rarity", "value": "Legendary" },
    { "trait_type": "Evolution Stage", "value": "Young" }
  ]
}
```

### The split
| Fact | Where it lives |
|---|---|
| Token number and owner | On-chain |
| Link to the metadata | On-chain |
| Evolution stage number | On-chain too, in this contract |
| Name, picture, species | Off-chain, in the metadata file |
| Mood and daily care | Off-chain, in the database |

**Surprise:** the stage is in two places. The contract keeps the number, and the file keeps the friendly word. Each project chooses what's worth putting on-chain.

### A toy schema
```json
{
  "name": "Sleepy Cloud #1",
  "description": "A cloud that naps when you take breaks.",
  "image": "ipfs://YOUR-IMAGE-LINK",
  "attributes": [
    { "trait_type": "Mood", "value": "Dozy" },
    { "trait_type": "Naps Taken", "value": 12 }
  ]
}
```

---

## 🌟 The Neurodivergent Edge

- **The on-chain/off-chain split is a concrete mental model, not vague "blockchain magic"** — once you see it clearly, Web3 stops being mysterious.
- **Using this repo's own real BROskiPets as the case study** means you're learning from a system you can actually go look at, not a hypothetical.
- **Designing a metadata schema is the same "spec before you build" discipline as M26's reward ledger**, one level up.

---

## ✨ Practical Task

Trace a real BROskiPet mint end-to-end and write down which fields are on-chain vs. off-chain. Design a metadata schema (name/image/attributes) for a toy dNFT idea of your own.

---

## 📊 XP Check

- [ ] A real mint traced end-to-end, token ID and owner identified
- [ ] Metadata URI and its contents identified for a real token
- [ ] On-chain vs. off-chain fields written down explicitly for BROskiPets
- [ ] A toy metadata schema designed with name/image/attributes

**Complete all 4 → Claim your 230 XP + 120 BROski$ 🤑**
$hv$ where code = 'M28';

update public.hv_modules set content = $hv$# 🔐 Safe Web3 Integration Patterns

**Module:** M29 | **Level:** Hyper-Pro | **XP:** 240 | **Coins:** 125 BROski$

> This repo has a real sacred rule: wagmi/rainbowkit lazy-loaded, /pets-only, never global. This module teaches you why that rule exists and how to apply it yourself — adding Web3 features without taxing every non-Web3 user for it.

---

## 🎯 What You'll Learn

- Why a global Web3 provider silently costs every visitor, even ones who never touch a wallet
- What a lazy-loading boundary actually does to a bundle
- How this repo's own real isolation rule (wagmi/rainbowkit, /pets-only) implements that principle
- How to verify the cost is actually zero for non-Web3 users, not just assume it
- Why this is a direct extension of M22's "bounded blast radius" applied to bundle size instead of file access

---

## 🧠 The Big Idea

Every Web3 library you import globally ships to every visitor, whether they ever connect a wallet or not — slower loads, bigger bundles, for a feature most users never touch. The fix isn't "don't use Web3," it's the same boundary discipline as everywhere else in this course: scope the blast radius, this time to a route.

---

## 🛠️ Import Patterns

| Pattern | What it does | Where this repo uses it |
|---|---|---|
| Global import | Ships to every page, every user | Never — explicitly forbidden by this repo's rules |
| Route-scoped lazy import | Only loads when that route is visited | wagmi/rainbowkit, `/pets` only |
| Bundle verification | Proves the cost is actually zero elsewhere | Network tab / bundle check on a non-`/pets` route |

---

## ⚡ Step-by-Step

### Step 1 — Pick a toy Web3 feature
Something small (a "connect wallet" button is enough) for a toy app or route of your choosing.

### Step 2 — Wrap it in a lazy boundary
Use your framework's lazy-loading/code-splitting mechanism so the Web3 library only loads on the route that needs it.

### Step 3 — Check a non-Web3 route's bundle
Open the network tab on a route that never touches Web3 and confirm the Web3 library isn't in what loaded.

### Step 4 — Check the Web3 route's bundle
Confirm it does load there, on demand, when that route is actually visited.

### Step 5 — Compare against this repo's real pattern
Look at how wagmi/rainbowkit are wired to `/pets` only in this codebase and confirm your toy version follows the same shape.

---

## 👀 See It Done

Two small files. The wallet code lives in its own file, and **only the Pets page asks for it**.

Save this as `index.html` in a new folder:
```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Lazy wallet</title>
</head>
<body>
  <nav><a href="#home">Home</a> <a href="#pets">Pets</a></nav>
  <main id="page"></main>
  <script type="module">
    const page = document.getElementById('page');

    async function show() {
      if (location.hash === '#pets') {
        const { walletPage } = await import('./wallet.js');  // only fetched here
        walletPage(page);
      } else {
        page.innerHTML = '<h1>Home</h1><p>No wallet code on this page.</p>';
      }
    }

    window.addEventListener('hashchange', show);
    show();
  </script>
</body>
</html>
```
Save this next to it as `wallet.js`:
```js
export function walletPage(page) {
  page.innerHTML = '<h1>Pets</h1><button>Look for a wallet</button><p aria-live="polite"></p>';
  page.querySelector('button').addEventListener('click', () => {
    page.querySelector('p').textContent = window.ethereum
      ? 'Found a wallet in this browser.'
      : 'No wallet here. That is fine for this test.';
  });
}
```
Start a tiny local server in that folder:
```bash
npx serve
```

### Prove it
1. Open the address it shows you.
2. Press `F12`, open the **Network** tab, and refresh.
3. On **Home**, `wallet.js` isn't in the list. ✅
4. Click **Pets**. `wallet.js` appears. ✅

That's your proof. Home visitors download no wallet code at all.

*This toy only looks for a wallet. It never connects to one or asks for anything.*

### The same idea in this course
This is how the real site does it, in `App.tsx`:
```tsx
const Web3Provider = lazy(() => import('./components/Web3Provider'));
```
Only the `/pets` page is wrapped in it. A note in the code says the wallet part is about **540 kB**, even squashed down. Everyone else skips it.

---

## 🌟 The Neurodivergent Edge

- **A lazy boundary is a blast-radius limit for bundle size** — same shape as M22's file-access boundary, different resource.
- **Verifying via the network tab beats trusting "it should be fine"** — same evidence-over-assumption habit as every module since M23.
- **Protecting non-Web3 users' load time by default** means you're not silently taxing people who never opted into the feature.

---

## ✨ Practical Task

Wrap a toy Web3 feature in a lazy-loading boundary. Prove via the network tab that a non-Web3 route pays zero bundle cost for it, and that the Web3 route loads it on demand.

---

## 📊 XP Check

- [ ] A toy Web3 feature built and wrapped in a lazy boundary
- [ ] Network tab confirms a non-Web3 route loads zero Web3 code
- [ ] Network tab confirms the Web3 route loads it on demand
- [ ] Compared against this repo's real wagmi/rainbowkit `/pets`-only pattern

**Complete all 4 → Claim your 240 XP + 125 BROski$ 🤑**
$hv$ where code = 'M29';

update public.hv_modules set content = $hv$# 🎓 Launch Day: Ship Your Empire

**Module:** M30 | **Level:** Elite | **XP:** 280 | **Coins:** 160 BROski$

> M11 and M12 were the capstone for your first 12 modules. This is the capstone for all thirty. Bring every skill from M13-M29 together — Vibe Loop discipline, a Project Dossier, an approval gate, an observability dashboard, an incident runbook ready — and ship something real, publicly, today.

---

## 🎯 What You'll Learn

- How to fuse 17 modules' worth of separate skills into one real shipped artifact
- What "ready to launch" actually means beyond "the code works"
- How to write a graduation contribution post in M12's spirit, but for the full course
- Why a public artifact (a URL, a repo, a share) is the only real proof of "done"
- What you now have that you didn't at M12: crews, guardrails, logs, metrics, incident readiness, a reward economy, a dashboard, Web3 literacy

---

## 🧠 The Big Idea

Every module since M13 taught you one real capability. This capstone doesn't teach a new one — it makes you actually use the ones you have, together, on one real thing you ship today. "Launch day" isn't a lesson, it's the moment all of it either holds up or it doesn't.

---

## 🛠️ What You're Bringing

| Bring from | What it proves |
|---|---|
| M19 Vibe Loop | You worked in scoped, checkpointed passes, not one giant push |
| M22 Approval Gates | Nothing shipped without you actually reviewing the diff |
| M24 Observability | You have a dashboard that would tell you if this breaks |
| M25 Incident Runbook | You have a written plan for when — not if — something goes wrong |

---

## ⚡ Step-by-Step

### Step 1 — Pick the real thing you're shipping
A real feature, tool, or small app — something with a genuine "done" state, not open-ended.

### Step 2 — Write a Project Dossier for it
Use the files from M20. Put your plan in `CURRENT_TASK.md`, in the same shape as M19's Mini-PRD: goal, non-goals, done means, files allowed.

### Step 3 — Build it with an approval gate live
Every write action gets a diff you actually review before it applies — M22's discipline, for real this time.

### Step 4 — Wire minimal observability
At least one real metric or log (M23/M24-scale, doesn't need to be elaborate) that would tell you if this breaks after launch.

### Step 5 — Write your incident runbook for it
A short M25-style plan: how you'd detect a problem, how you'd roll back.

### Step 6 — Ship it publicly and post your graduation contribution
A real, working URL, public repo, or public share — plus a short post in M12's spirit: what you built, what you learned across all 30 modules.

---

## 👀 See It Done

You don't need a big idea. Here's a whole launch for **the little page from M2**.

### 1. The plan (`CURRENT_TASK.md`)
```md
# Mini-PRD: My links page

## Goal
One page with my name for the internet and 3 links I like.

## Non-goals
No sign-in, no contact form, no tracking.

## Done means
The live page opens on my phone and all 3 links work.

## Files allowed
index.html
```

### 2. The build
Ask your AI for the change, but read the diff before you accept it. Use your `gate.py` from M22, or the review screen in your AI tool.

### 3. The health check (`check_live.py`)
```python
import json
import sys
import urllib.request
from datetime import datetime, timezone

url, must_contain = sys.argv[1], sys.argv[2]

try:
    with urllib.request.urlopen(url, timeout=10) as reply:
        ok = must_contain in reply.read().decode("utf-8")
        note = "page is up" if ok else "page loaded, but the text is missing"
except OSError as error:
    ok, note = False, str(error)

event = {"time": datetime.now(timezone.utc).isoformat(timespec="seconds"), "ok": ok, "note": note}
with open("health-log.jsonl", "a", encoding="utf-8") as f:
    f.write(json.dumps(event) + "\n")
print("OK" if ok else "BROKEN", "-", note)
```
```bash
python check_live.py https://YOUR-PAGE.vercel.app "links I like"
```
```text
OK - page is up
```
Give it some words that should be on your page. It checks they're really there, and adds a line to `health-log.jsonl` every time.

### 4. The runbook
```md
# If my links page breaks

1. CHECK: run check_live.py. Does it say BROKEN?
2. UNDO: git revert --no-edit HEAD
3. PUT IT BACK: deploy the page again
4. CHECK AGAIN: wait for OK
5. ONLY NOW, find out why
```

### 5. The post
```text
I shipped my links page! 🚀
It's tiny, and it's live: [your link]
I planned it, checked every change, and I know what to do if it breaks.
Biggest thing I learned: small and finished beats big and nearly.
```

**Small and finished counts.** Your launch can be this size.

---

## 🌟 The Neurodivergent Edge

- **A capstone with a hard "ship publicly" requirement is an externally-verifiable finish line** — no ambiguity about whether you're actually done.
- **Reusing exact artifacts from earlier modules** (Dossier shape, runbook shape) means you're not inventing new formats under launch-day pressure.
- **Closing the loop from M12's contribution post to this one** gives you a real before/after of your own growth across the whole course.

---

## ✨ Practical Task

Ship one real thing publicly — a Project Dossier, an approval-gated build process, minimal observability, and a written incident runbook, all actually used, not just described. Post your graduation contribution.

---

## 📊 XP Check

- [ ] A real Project Dossier written before building
- [ ] Build happened behind a real approval gate (diffs reviewed before applying)
- [ ] At least one real metric or log wired for post-launch observability
- [ ] A written incident runbook exists for this specific thing
- [ ] Shipped publicly (real URL/repo/share) with a graduation contribution post

**Complete all 5 → Claim your 280 XP + 160 BROski$ 🤑🎓**
$hv$ where code = 'M30';

commit;
