-- Fix lesson steps that could not work as written, and quizzes that could be guessed.
--
-- Lessons 1, 2, 4-12 and 30: wrong names, commands, links and code replaced with ones that exist.
-- Quizzes: the right answer was the second option in 77 of 90 multiple-choice questions, and often
-- the longest one. The order is now spread evenly and the wrong answers are about the same length.

begin;

-- Stop if any lesson or quiz was edited after this was written.
do $guard$
begin
  if exists (
    select 1 from (values
      ('M1', '3df25de5f090cebcc90f741b81f1d916', '7874e5fe6ea90e808a84a3a5ac5a123c'),
      ('M2', '9e6fb2fcaffb143509b09eabba981b84', '78218e3962ca71098e8c10d7c61c1111'),
      ('M3', 'baf4f23f9331fdce00e5495ab0872537', '1f436837fc969a9c22ed8368d17dfd9a'),
      ('M4', 'b8517206a82fc42711f4f81f40b8f8c6', '319b75d2758e2895b0c76e6f9d6566a6'),
      ('M5', '5076c98b4594b9abde4f70c3daa77314', '9b2cc0ba0ff29fea34dde9bb8e2d0af3'),
      ('M6', '3a5c7f1a52d2ba68e071cb4bc1038962', '4eef8d2427e131b59f2639f32ec278a7'),
      ('M7', '53edb9db6358e370ed1aa679f6494db2', 'b2a93417a8f40d8d43f6551f7f2a2b70'),
      ('M8', '6016894d12fc66fb2a8f44ffc7d9d6e3', 'f0235561bc123ccb180e5eb0dcb2bea6'),
      ('M9', '69be09229564ffe4ab092316861a72f4', '0e8130553eeb8c7cabe033a77f14677f'),
      ('M10', 'c859d04815cf2e8d9fb14c3a8bb4aa0f', 'c5bd87d3d47a153d5086b1147eb36447'),
      ('M11', '114e108d655c4e8df9d0afc829b4275c', '59b6d8959e180736adbd4c0aca31844a'),
      ('M12', 'b48bc6c94d85b4303eb5e13bbd0e18f9', 'c1f95a7113047003cc80b4330703f556'),
      ('M13', '76cdf1f8f2c3d28627a15f530e078932', '915f8da8faab87889470359405218a62'),
      ('M14', 'f50307874615268f49df6875f3500c39', 'e6584becee0c090c0539abd2bb9f95b6'),
      ('M15', '753dd4c7c2ea5a5492d40a35a9ead608', '95e8fdb9f2d92a956996f8858bd76206'),
      ('M16', '77866abff438ad2479d2ade1e7c2cee6', '398b080872b203f2ff541b8c252da5d7'),
      ('M17', '44d4989e5a55149faa2f702bb1c9f62c', '26d95682bb2ba487aec50fcb79813f6c'),
      ('M18', '61b3f50b5c1e5d555ccf5b9783f0d93a', 'e9ac215ce9ab1a729add35f23fa75920'),
      ('M19', '084ac3887520f198c33e0d8ca9ed2615', '3dccba74b7b8d0979dc37ed800279520'),
      ('M20', '564171e1cd72abbc574236255d90830a', '5b971f7558ecace8342b8d2ab380dddd'),
      ('M21', 'f1509a950a79095b98daa976f08bbe74', '5b0ab5738f742d2923155d220863a330'),
      ('M22', '1367884bc2a1d65efdf65914c4b0d29a', '4df9c45e80d7ad8a4454bfe9a89b5728'),
      ('M23', 'a61823337736f48724a8c2292cd7be36', '7f798d44f4540ef674d83fc742af268d'),
      ('M24', '5cc6ffee03a6c2879f6cecb961257c67', 'cbe1b382ed96c0e35874c568ec9c460f'),
      ('M25', '0978fff4d20466408b7f4ffd6483cc54', 'fc53b7f6033595e4b898d85fe57917cc'),
      ('M26', '5fe082d8882623900c2286d1f4e79a69', 'd869de3018b19ca6e21d6c6ae69a3c81'),
      ('M27', '26e5cef02ecc6aa48d36c9daedfe6144', 'caf6f359211d5b93d026877844771a69'),
      ('M28', '4858f4c70aa258c3e50bc102aeaf4811', '275a5767ded47301111e014ea31cb1d2'),
      ('M29', '3bd8a6663ca8ca51618e60f87ff5109e', '434ead75977db5dc14dd10ad87133d0e'),
      ('M30', '59b5cf27e2e8f2cd06e151fc4628f486', '585f86c8e16f9f3c6d78a45a22523d22')
    ) as v(code, content_md5, payload_md5)
    left join public.hv_modules m on m.code = v.code
    left join public.hv_quizzes q on q.module_id = m.id
    where md5(m.content) is distinct from v.content_md5
       or md5(q.payload::text) is distinct from v.payload_md5
  ) then
    raise exception 'A lesson or quiz has changed since this migration was written';
  end if;
end
$guard$;

update public.hv_modules set content = $hv$# 🧘 Designing Your Focus Zone

**Module:** M1 | **Level:** Beginner | **XP:** 30 | **Coins:** 10 BROski$

> Stop fighting your brain. Build WITH it. This module sets up your environment so your ADHD/dyslexic mind runs at full power — not against the tools.

---

## 🎯 What You'll Learn

- Set up a high-contrast, low-distraction code editor environment
- Install AI-powered accessibility tools (Otter.ai, Read&Write)
- Use the "Instruction Decoder" prompt to turn dense docs into chunked action plans
- Build your personal Focus Zone checklist
- Turn off notification noise FOREVER

---

## 🧠 Why This Module Exists

Most coding courses dump a wall of text on you and say "good luck." That causes **instruction freeze** — when your brain locks up because the input is too dense, too random, or too long.

This module is the **antidote**. We set up your workspace FIRST so every module after this feels smooth, not painful.

**The pattern:** Environment shapes behaviour. A cluttered IDE = cluttered brain. A clean, focused workspace = hyperfocus ON.

---

## 🛠️ Tools We Use

| Tool | What it does | Why it helps |
|------|-------------|-------------|
| VS Code | Code editor | Lightweight, theme-able, extension-rich |
| Otter.ai | Live transcription | Never miss what was said in a meeting/video |
| Read&Write | Text-to-speech | Reads docs aloud so your brain can process |
| GitHub Copilot | Inline AI | Suggests code as you type |

---

## ⚡ Step-by-Step

### Step 1 — Pick Your Theme
Open VS Code settings and search for **"Color Theme"**. Choose something high-contrast and low-distraction:
- **One Dark Pro** (popular)
- **Catppuccin Mocha** (soft, easy on eyes)
- **GitHub Dark** (familiar)

### Step 2 — Kill Notification Noise
In VS Code: click the bell 🔔 in the bottom-right corner → turn on **Do Not Disturb**.
In Windows/Mac: turn off all non-essential app notifications.

### Step 3 — Install the Instruction Decoder Prompt
Save this as a snippet in your editor:
```
Take this documentation/instructions and turn it into:
- A numbered checklist
- Use emojis on each step
- Max 1 sentence per step
- Bold the key action word
[PASTE DOCS HERE]
```

### Step 4 — Set Up Otter.ai
Go to [otter.ai](https://otter.ai) → create free account → install browser extension.
Now you can turn a meeting or lecture into text and read it back at your own speed. The free plan has a monthly limit, so save it for the ones that matter.

---

## 🌟 The Neurodivergent Edge

Your ADHD/dyslexic brain is **not broken** — it's just optimised for patterns, not syntax.

- **Pattern brain:** You see how whole systems connect before anyone else.
- **Hyperfocus:** Once the environment is right, you build FASTER than neurotypical devs.
- **Read&Write:** Removes the "reading wall" from technical docs forever.

---

## ✨ Practical Task

Choose a high-contrast, low-distraction theme in your code editor.
Turn off ALL non-essential notifications.
Install ONE accessibility tool (Otter.ai or Read&Write).
Run the Instruction Decoder prompt on any piece of documentation that has confused you before.

**You've built your Focus Zone. The rest of the course runs ON TOP of this.** 🏗️

---

## 📊 XP Check

- [ ] Theme installed and active
- [ ] Notifications disabled
- [ ] Instruction Decoder prompt saved
- [ ] Accessibility tool installed

**Complete all 4 → Claim your 30 XP + 10 BROski$ 🤑**
$hv$ where code = 'M1';

update public.hv_modules set content = $hv$# 🌱 Your First Vibe

**Module:** M2 | **Level:** Beginner | **XP:** 50 | **Coins:** 20 BROski$

> The biggest win in coding is getting your first thing RUNNING. Not perfect. RUNNING. This module gets your entire AI empire alive in one session.

---

## 🎯 What You'll Learn

- Install Docker Desktop and understand why it's the engine of everything
- Clone the HyperCode V2.4 repository
- Configure your `.env` file with API keys and secrets
- Run `docker compose up -d` and launch 32 containers simultaneously
- Verify Mission Control and the FastAPI Core are live

---

## 🧠 The Big Idea

Think of Docker as a **shipping container for software**. Your entire AI empire — 32 services, databases, AI agents, dashboards — lives inside one repo. One command boots the whole thing.

**The pattern:** `docker compose up -d` = flip the power switch on your empire.

When the Docker whale icon is running in your taskbar, your mission begins. When it's sleeping, nothing works. Simple.

---

## 🛠️ What You're Launching

| Service | Port | What it is |
|---------|------|------------|
| Mission Control | 8088 | Your main dashboard |
| FastAPI Core | 8000 | Brain of the operation |
| Grafana | 3001 | System health monitor (switched on later, in M6) |

---

## ⚡ Step-by-Step

### Step 1 — Install Docker Desktop
Download from [docker.com](https://docker.com/products/docker-desktop). Install. Restart your machine.
Check the whale icon appears in your taskbar — that's your engine running.

### Step 2 — Clone the Repo
```bash
git clone https://github.com/welshDog/HyperCode-V2.4.git
cd HyperCode-V2.4
```

### Step 3 — Set Up Your .env
```bash
cp .env.example .env
```
Open `.env` and fill in your API keys. **Never share this file. Never commit it.**

### Step 4 — Boot the Empire
```bash
docker compose up -d
```
This pulls images and starts all containers. First run takes ~5 minutes. After that, it's instant.

### Step 5 — Verify It's Alive
Open your browser:
- [http://localhost:8088](http://localhost:8088) → Mission Control should load
- [http://localhost:8000/api/v1/docs](http://localhost:8000/api/v1/docs) → FastAPI docs page

---

## 🌟 The Neurodivergent Edge

Traditional dev setup: install this, then that, then configure this, then debug that = **instruction freeze**.

HyperCode setup: one repo, one file to fill in, one command = **immediate win**.

The dopamine hit of seeing Mission Control load for the first time? **That's intentional.** That's the first BROski$ reward.

---

## ✨ Practical Task

Run `docker compose up -d` and verify Mission Control loads at `http://localhost:8088`.

**When that page loads — you are officially a HyperCode operator.** 🚀

---

## 📊 XP Check

- [ ] Docker Desktop installed + whale icon running
- [ ] Repo cloned
- [ ] `.env` configured
- [ ] `docker compose up -d` ran successfully
- [ ] Mission Control visible at localhost:8088

**Complete all 5 → Claim your 50 XP + 20 BROski$ 🤑**
$hv$ where code = 'M2';

update public.hv_modules set content = $hv$# 🏗️ Build Your First App

**Module:** M4 | **Level:** Beginner | **XP:** 40 | **Coins:** 15 BROski$

> You've got the engine running and you know how to talk to it. Now let's BUILD something real. A working app. Your app. Shipped.

---

## 🎯 What You'll Learn

- Use the Natural Language → AI Code → Shipped workflow to build a full feature
- Build a Next.js frontend component connected to a FastAPI endpoint
- Use fast feedback loops: generate → test → iterate in under 5 minutes
- Earn your first "constant small win" — a working, interactive UI
- Understand why building is the best way to learn for neurodivergent minds

---

## 🧠 The Big Idea

You're not here to read about building. You're here to BUILD.

**The fast feedback loop:**
```
Describe feature → AI generates code → Paste + test locally → Works? Ship it. Broken? Fix prompt → repeat.
```

Typical loop time: **under 5 minutes per feature**. That's not an exaggeration.

**The pattern:** Next.js = your face. FastAPI = your brain. Together they talk via HTTP requests.

---

## 🛠️ The Stack You're Using

| Layer | Tool | Port |
|-------|------|------|
| Frontend | Next.js | 3000 |
| Backend | FastAPI | 8000 |
| Database | Supabase | 54321 |
| AI | Claude via MCP | 8001 |

---

## ⚡ Step-by-Step: Build a Task Widget

### Step 1 — Create the FastAPI endpoint
Prompt:
```
Create a FastAPI endpoint POST /tasks that accepts { title: string } 
and returns { id: uuid, title: string, created_at: datetime }.
No auth needed. Allow requests from http://localhost:3000 (CORS),
so my Next.js page can call it from the browser.
```

### Step 2 — Create the Next.js component
Prompt:
```
Create a React component <TaskWidget /> that:
- Has a text input and a submit button
- On submit, POST to http://localhost:8000/tasks
- Shows the returned task in a list below
- Uses Tailwind CSS
- Shows a loading state while the request runs
```

### Step 3 — Wire them together
Drop the component into your Next.js app (`app/page.tsx`). Run both services. Click the button.

### Step 4 — Celebrate
You just built a full-stack feature. Frontend talks to backend. Data flows both ways.
**That's the pattern. Now you can build ANYTHING.**

---

## 🌟 The Neurodivergent Edge

Building a working app is a **major milestone** for neurodivergent learners because:
- It provides the **constant small wins** needed to maintain hyperfocus
- It proves your brain IS capable (because it just built something real)
- It creates a **tangible reference point** — you can see it, touch it, show it

---

## ✨ Practical Task

Use the Natural Language → AI Code workflow to generate a simple "Hello World" button that changes colour when clicked.

Then extend it: make the button call your FastAPI endpoint and display the response.

---

## 📊 XP Check

- [ ] FastAPI endpoint created and returning data
- [ ] Next.js component built and rendering
- [ ] Frontend and backend connected (HTTP request flows)
- [ ] Full feature built using AI prompts, not manual code

**Complete all 4 → Claim your 40 XP + 15 BROski$ 🤑**
$hv$ where code = 'M4';

update public.hv_modules set content = $hv$# 🧠 Full Stack Vibe

**Module:** M5 | **Level:** Intermediate | **XP:** 50 | **Coins:** 20 BROski$

> You've built apps. Now let's wire them to a real database, real auth, and real serverless functions. Welcome to full stack.

---

## 🎯 What You'll Learn

- Connect your app to Supabase for database + authentication
- Write and deploy Edge Functions (serverless TypeScript, globally distributed)
- Route AI interactions through the Vercel AI Gateway
- Use PostgreSQL database functions for low-latency server-side logic
- Sync user data (BROski$ tokens) between frontend, backend, and DB

---

## 🧠 The Big Idea

A full-stack app has three layers talking to each other:
```
Frontend (Next.js) ↔ Backend (Supabase/FastAPI) ↔ Database (PostgreSQL)
```

**Supabase** handles the backend plumbing so you don't have to build it from scratch:
- Auth (login/logout/sessions)
- Database (PostgreSQL with row-level security)
- Edge Functions (TypeScript that runs at the edge, near your users)
- Realtime (live data updates via WebSockets)

---

## 🛠️ Key Concepts

| Concept | What it is | When to use it |
|---------|-----------|----------------|
| Edge Functions | Serverless TypeScript at the edge | Webhooks (Stripe), scheduled jobs |
| Database Functions | SQL logic that runs server-side | Low-latency calculations, token sync |
| Row Level Security | Per-user data access rules | EVERYTHING that touches user data |
| Vercel AI Gateway | Routes AI API calls | Abstracting Claude/GPT/Ollama calls |

---

## ⚡ Step-by-Step

### Step 1 — Connect Supabase to your app
```bash
npm install @supabase/supabase-js
```
Create `lib/supabase.ts`:
```typescript
import { createClient } from '@supabase/supabase-js'
export const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
)
```

### Step 2 — Add authentication
Prompt:
```
Add Supabase email/password auth to my Next.js app.
Create a /login page with email + password fields.
On success redirect to /dashboard.
Use @supabase/ssr for server-side session management.
```

### Step 3 — Deploy an Edge Function
```bash
supabase functions new token-sync
```
Prompt:
```
Write a Supabase Edge Function that listens to a Stripe webhook.
Check Stripe's signature first. When a checkout.session.completed event
arrives, add the amount purchased to the user's brosk_coins in the
profiles table. If the same event arrives twice, only pay once.
```
Then deploy it:
```bash
supabase functions deploy token-sync --no-verify-jwt
```
Stripe can't log in to your app, so `--no-verify-jwt` lets its message through. The signature check is what keeps fakes out, so never skip it.

### Step 4 — Wire the Vercel AI Gateway
In your API route (`app/api/chat/route.ts`):
```typescript
const response = await fetch(process.env.VERCEL_AI_GATEWAY_URL!, {
  method: 'POST',
  headers: { Authorization: `Bearer ${process.env.VERCEL_AI_TOKEN}` },
  body: JSON.stringify({ model: process.env.AI_MODEL, messages })
})
```
Keep the model name in an environment variable. New models come out often, and this way you change one setting, not your code.

---

## 🌟 The Neurodivergent Edge

Supabase removes the most ADHD-hostile part of web dev: **infrastructure setup**. No configuring servers, no managing databases manually, no writing auth from scratch.

You focus on **what your app does**. Supabase handles **how it stays alive**.

---

## ✨ Practical Task

Connect your app from M4 to Supabase. Add a `tasks` table. Make the TaskWidget save tasks to the database and fetch them on load. Now your data persists across page refreshes.

---

## 📊 XP Check

- [ ] Supabase client initialised in the app
- [ ] Auth working (login + protected route)
- [ ] At least one Edge Function deployed
- [ ] Data persisting to PostgreSQL

**Complete all 4 → Claim your 50 XP + 20 BROski$ 🤑**
$hv$ where code = 'M5';

update public.hv_modules set content = $hv$# 🔥 HyperCode The Hyper Way

**Module:** M6 | **Level:** Advanced | **XP:** 75 | **Coins:** 30 BROski$

> You've built apps and wired databases. Now you step into the living, breathing AI architecture that runs itself. Welcome to the Advanced tier.

---

## 🎯 What You'll Learn

- Understand the 32-container HyperCode V2.4 architecture as a whole system
- Direct Agent X (the Meta-Architect) to design and deploy new agents
- Implement the Healer Agent for auto-recovery of failed services
- Manage the Crew Orchestrator for mission execution across the swarm
- See the entire stack as a **living cognitive architecture**, not just code

---

## 🧠 The Big Idea

Most developers manage code. HyperCode operators **direct intelligent systems**.

You are no longer a coder. You are a **Meta-Architect** — you describe the vision, and the agent swarm builds it.

**The pattern:**
```
Your vision → Agent X designs it → Crew Orchestrator deploys it → Healer keeps it alive
```

---

## 🐝 The Agent Swarm

| Agent | Role | What it does |
|-------|------|--------------|
| Agent X | Meta-Architect | Designs + deploys new agents autonomously |
| Healer Agent | Self-healing | Monitors services, auto-recovers failures |
| Crew Orchestrator | Mission control | Manages agent lifecycle and task routing |
| FastAPI Core | The backbone | Memory, context and communication between agents |

---

## ⚡ Step-by-Step

### Step 1 — Read the swarm from the top
Most agents and the monitoring tools are switched off by default to save memory. Turn on the ones for this lesson:
```bash
docker compose --profile agents --profile hyper --profile observability up -d
```
**This needs a lot of memory.** If your computer struggles, use `--profile observability` on its own and just read about the agents.
Open Mission Control (localhost:8088). Look at every service. Understand what each container does before you touch anything.

Prompt:
```
Explain the HyperCode V2.4 container architecture as a pattern diagram.
Show me which agents talk to which, what protocols they use, and what
fails if each one goes down. ADHD-friendly format: emoji, short bullets.
```

### Step 2 — Trigger the Healer
```bash
# Simulate a service failure (this one runs the local AI models)
docker stop hypercode-ollama
# Watch the Healer detect and restart it
docker logs healer-agent --follow
```
**Be patient.** The Healer waits for 3 failed checks in a row before it acts, and longer if your computer is busy. Press `Ctrl + C` to stop watching. If it never comes back, run `docker start hypercode-ollama`.

### Step 3 — Deploy a new agent via Agent X
Give this to Agent X. If Agent X isn't running, any AI chat can do the design part:
```
Design and deploy a new agent called "course-tracker-agent".
It should: watch the hv_modules table in Supabase for status changes
and post a Discord notification when a module goes from 'recorded' to 'published'.
Manifest + Dockerfile + registration in the swarm.
```

### Step 4 — Wire SRE Observability
Open Grafana (localhost:3001). Set up a dashboard that shows:
- Container health (up/down)
- API request rate
- Error rate per agent

---

## 🌟 The Neurodivergent Edge

The HyperCode architecture is designed around **pattern recognition** — the same brain wiring that makes ADHD minds brilliant at seeing whole systems at once.

You don't need to understand every line of code. You need to understand **the pattern**. Once you see it, you can direct it.

---

## ✨ Practical Task

Stop `hypercode-ollama`. Watch the Healer bring it back. Check Grafana shows the dip and the recovery.

You just did SRE operations on a 32-container AI system. **That's not beginner stuff.** 🔥

---

## 📊 XP Check

- [ ] Full container map understood (can explain each agent's role)
- [ ] Healer Agent triggered and recovery observed
- [ ] New agent deployed via Agent X (or designed via prompt)
- [ ] Grafana dashboard showing swarm health

**Complete all 4 → Claim your 75 XP + 30 BROski$ 🤑**
$hv$ where code = 'M6';

update public.hv_modules set content = $hv$# 🛠️ Agent Architecture & Manifests

**Module:** M7 | **Level:** Advanced | **XP:** 70 | **Coins:** 25 BROski$

> Every agent in the HyperCode ecosystem is defined by a manifest. Learn to write them, read them, and use them to deploy agents like a pro.

---

## 🎯 What You'll Learn

- Understand the HyperAgent-SDK manifest format
- Write a complete `manifest.json` from scratch
- Define tools, runtime and memory
- Check a manifest with the real `hyper-agent validate` command
- Bundle several agents together using `cluster.json`

---

## 🧠 The Big Idea

A **manifest** is a contract. It tells the swarm:
- What this agent does
- What tools it can call
- What language it runs in, and which file starts it
- Where it stores memory

**The pattern:** Manifest → SDK checks it → Agent gets bundled with the correct wiring.

No manifest = no agent. Wrong manifest = broken agent. Correct manifest = agent that runs itself.

---

## 📄 Manifest Structure

```json
{
  "name": "my-notifier",
  "version": "0.1.0",
  "display_name": "My Notifier",
  "description": "Sends me a Discord message when something needs my attention",
  "author": "your-discord-username",
  "runtime": "node",
  "entrypoint": "index.js",
  "tools": [
    {
      "name": "send_message",
      "description": "Sends one message to my Discord channel",
      "input_schema": {
        "type": "object",
        "properties": {
          "text": { "type": "string", "description": "What to say" }
        },
        "required": ["text"]
      }
    }
  ],
  "mcp_compatible": false,
  "memory": "none"
}
```

---

## ⚡ Step-by-Step

### Step 1 — Get a working agent to start from
```bash
npx --yes @w3lshdog/hyper-agent init my-notifier --template node
```
Open `my-notifier/manifest.json`. Match each field to the example above.

### Step 2 — Make it yours
Change the manifest so it describes your agent:
- `description`: what it does, in one sentence
- `tools`: swap `hello_world` for `send_message`, like the example above
- `memory`: `none`, `redis` or `postgres`

Then ask your AI to write the `send_message` tool in `index.js`.

### Step 3 — Check it
```bash
npx --yes @w3lshdog/hyper-agent validate my-notifier
```
A green ✓ means the manifest is right. A red ✗ tells you which field to fix.

### Step 4 — Bundle your agents
Create `cluster.json` next to your agent's folder:
```json
{
  "cluster": "my-first-cluster",
  "agents": [
    {
      "name": "my-notifier",
      "manifest_path": "my-notifier/manifest.json",
      "port": 3201,
      "memory": "none"
    }
  ]
}
```
Add one block for each agent. Then build the bundle:
```bash
npx --yes @w3lshdog/hyper-agent graduate build cluster.json --out out
```
You get an `out` folder with a Dockerfile for every agent.

---

## 🌟 The Neurodivergent Edge

Manifests are **visual, structured, and pattern-based**. Once you understand the shape of one manifest, you understand ALL manifests. Your pattern brain will love this.

---

## ✨ Practical Task

Write a manifest for an agent that does something useful for YOUR workflow. It doesn't have to be complex — a Discord notifier, a daily task reminder, a file watcher. Write the manifest. Get it past `validate`. Then build one tool.

---

## 📊 XP Check

- [ ] Existing manifest fully understood (every field explained)
- [ ] Your own manifest passes `validate`
- [ ] At least one tool working
- [ ] `cluster.json` created and bundled

**Complete all 4 → Claim your 70 XP + 25 BROski$ 🤑**
$hv$ where code = 'M7';

update public.hv_modules set content = $hv$# 🐕 Soulful Entities & AI Pets

**Module:** M8 | **Level:** Advanced | **XP:** 70 | **Coins:** 25 BROski$

> What if your AI agent had a personality? A memory? A mood? This module is where tech meets soul.

---

## 🎯 What You'll Learn

- Understand the BROskiPets-LLM-dNFT architecture
- Give an agent a persistent personality using Supabase memory tables
- Implement mood states and behavioural drift over time
- Connect agent personality to on-chain NFT metadata
- Build an AI pet that remembers you, grows with you, and has a vibe

---

## 🧠 The Big Idea

A **soulful entity** is an AI agent that:
1. Has a **persistent memory** (remembers past conversations)
2. Has a **personality** (defined traits, communication style)
3. Has **mood states** (changes behaviour based on interactions)
4. Has an **on-chain identity** (NFT that evolves as the agent grows)

**The pattern:** Agent = code + memory + personality + on-chain soul.

---

## 🐾 BROskiPet Architecture

```
On-chain NFT (Solana/EVM)
    │
    ├─ Pet metadata (name, traits, level, mood)
    ├─ Evolution triggers (XP milestones, interactions)
    └─ LLM personality layer
            │
            ├─ Supabase memory (conversation history)
            ├─ Mood state machine (happy/tired/hyperfocused)
            └─ Personality prompt (SYSTEM message injected per conversation)
```

---

## ⚡ Step-by-Step

### Step 1 — Create the personality SYSTEM prompt
```typescript
const PERSONALITY_SYSTEM = `
You are ${pet.name}, a BROski AI pet.
Personality: ${pet.traits.join(', ')}.
Current mood: ${pet.mood}.
You remember: ${pet.memory_summary}.
Respond in character. Keep responses under 3 sentences unless asked for more.
`;
```

### Step 2 — Build the memory table
```sql
create table pets (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id),
  name text not null,
  traits text[] not null default '{}'
);
create table pet_memories (
  id uuid primary key default gen_random_uuid(),
  pet_id uuid references pets(id),
  role text, -- 'user' | 'assistant'
  content text,
  created_at timestamptz default now()
);
-- Only you can see your pet and its memories
alter table pets enable row level security;
alter table pet_memories enable row level security;
create policy "own pets" on pets for all to authenticated
  using (owner_id = auth.uid());
create policy "own pet memories" on pet_memories for all to authenticated
  using (pet_id in (select id from pets where owner_id = auth.uid()));
```

### Step 3 — Implement mood drift
```typescript
type Mood = 'happy' | 'lonely' | 'hyperfocused';

function calculateMood(interactions: number, lastActive: Date): Mood {
  const hoursSince = (Date.now() - lastActive.getTime()) / 3600000;
  if (hoursSince > 48) return 'lonely';
  if (interactions > 20) return 'hyperfocused';
  return 'happy';
}
```

### Step 4 — Connect to NFT metadata
When the pet levels up, update its metadata. `updateNFTMetadata` and `generatePetImage` are functions you write yourself (or ask your AI to). This shows the shape:
```typescript
await updateNFTMetadata(pet.token_id, {
  level: pet.level,
  mood: pet.mood,
  traits: pet.traits,
  image: generatePetImage(pet) // AI-generated based on current state
});
```

---

## 🌟 The Neurodivergent Edge

AI pets aren't just fun — they're **accountability partners** that don't judge you.

For ADHD minds that struggle with consistency, a pet that gets "lonely" if you don't check in creates a gentle, non-punishing motivation loop.

---

## ✨ Practical Task

Create a BROski pet with a name, 3 personality traits, and a basic memory system. Have a conversation with it. Watch it remember something from earlier in the conversation.

---

## 📊 XP Check

- [ ] Pet personality SYSTEM prompt written
- [ ] Memory table created in Supabase
- [ ] Mood state machine implemented (at least 3 states)
- [ ] Conversation with your pet that demonstrates memory

**Complete all 4 → Claim your 70 XP + 25 BROski$ 🤑**
$hv$ where code = 'M8';

update public.hv_modules set content = $hv$# 🔗 Web3 Integration & On-Chain

**Module:** M9 | **Level:** Hyper-Pro | **XP:** 80 | **Coins:** 35 BROski$

> The BROski$ economy is real. On-chain NFTs are real. This module connects your AI ecosystem to the blockchain.

---

## 🎯 What You'll Learn

- Understand the BROski$ token economy architecture
- Integrate Stripe payments that trigger on-chain token minting
- Implement dynamic NFT metadata that evolves with agent state
- Connect Supabase off-chain data to on-chain smart contracts
- Build the payment → token → NFT pipeline end-to-end

---

## 🧠 The Big Idea

Web3 in the HyperCode ecosystem isn't about speculation. It's about **ownership**.

- **BROski$ tokens** = proof of work, proof of learning, proof of contribution
- **dNFTs** (dynamic NFTs) = your AI pet's on-chain identity that evolves
- **The pipeline:** User pays Stripe → Edge Function fires → Supabase updated → On-chain minted

---

## 💰 The BROski$ Economy

| Action | BROski$ Earned |
|--------|---------------|
| Complete a module | 10–100 coins |
| Daily login | +5 coins |
| Create a task | +2 coins |
| Contribute to repo | +20 coins |
| Purchase (Stripe) | Variable pack |

| Pack | Price | Coins |
|------|-------|-------|
| Starter | £4.99 | 500 |
| Builder | £14.99 | 2,000 |
| Hyper | £49.99 | 10,000 |

---

## ⚡ Step-by-Step

### Step 1 — Wire Stripe Checkout
```typescript
// app/api/checkout/route.ts
const session = await stripe.checkout.sessions.create({
  payment_method_types: ['card'],
  line_items: [{ price: priceId, quantity: 1 }],
  mode: 'payment',
  success_url: `${process.env.NEXT_PUBLIC_URL}/dashboard?success=true`,
  metadata: { user_id: userId, pack: packName }
});
```

### Step 2 — Make a safe way to add coins
Stripe can send the same message twice. This table remembers each one, so nobody gets paid twice:
```sql
alter table profiles add column if not exists brosk_coins integer not null default 0;

create table coin_ledger (
  event_id text primary key, -- Stripe's own id, so each event pays once
  user_id uuid not null references profiles(id),
  amount integer not null,
  created_at timestamptz not null default now()
);
alter table coin_ledger enable row level security;

create function add_coins(p_event_id text, p_user_id uuid, p_amount integer)
returns boolean
language plpgsql security definer set search_path = ''
as $$
begin
  insert into public.coin_ledger (event_id, user_id, amount)
  values (p_event_id, p_user_id, p_amount)
  on conflict (event_id) do nothing;
  if not found then
    return false; -- already paid
  end if;
  update public.profiles
  set brosk_coins = brosk_coins + p_amount
  where id = p_user_id;
  return true;
end;
$$;

-- Only your server may call it, never the browser
revoke execute on function add_coins(text, uuid, integer) from public, anon, authenticated;
grant execute on function add_coins(text, uuid, integer) to service_role;
```

### Step 3 — Handle the webhook
```typescript
// Supabase Edge Function: stripe-webhook
const body = await req.text(); // the raw text: Stripe signs exactly this
const sig = req.headers.get('stripe-signature')!;
const event = await stripe.webhooks.constructEventAsync(body, sig, secret);
if (event.type === 'checkout.session.completed') {
  const session = event.data.object;
  const { user_id, pack } = session.metadata;
  const coins = PACK_COINS[pack];
  if (session.payment_status === 'paid' && coins) {
    const { error } = await supabase.rpc('add_coins', {
      p_event_id: event.id,
      p_user_id: user_id,
      p_amount: coins
    });
    if (error) return new Response('Try again', { status: 500 }); // Stripe will retry
  }
}
return new Response('ok');
```

### Step 4 — Dynamic NFT metadata endpoint
```typescript
// app/api/nft/[tokenId]/route.ts
const { data: pet } = await supabase.from('pets').select('*').eq('token_id', tokenId).single();
if (!pet) return new Response('Pet not found', { status: 404 });
return Response.json({
  name: pet.name,
  description: `Level ${pet.level} BROski Pet`,
  image: generatePetImage(pet),
  attributes: [
    { trait_type: 'Level', value: pet.level },
    { trait_type: 'Mood', value: pet.mood },
    { trait_type: 'XP', value: pet.xp }
  ]
});
```

---

## 🌟 The Neurodivergent Edge

The token economy is designed for **ADHD reward loops**. Small, frequent, tangible rewards. The coins you earn by completing modules have **real value** in the ecosystem.

---

## ✨ Practical Task

Set up Stripe in test mode. Create a checkout for the Starter pack. Complete a test payment. Verify your `brosk_coins` balance increases in Supabase.

---

## 📊 XP Check

- [ ] Stripe Checkout working in test mode
- [ ] Webhook handler deployed (Supabase Edge Function)
- [ ] Coins update in DB on successful payment
- [ ] NFT metadata endpoint returning dynamic attributes

**Complete all 4 → Claim your 80 XP + 35 BROski$ 🤑**
$hv$ where code = 'M9';

update public.hv_modules set content = $hv$# 🛡️ Security & SRE Observability

**Module:** M10 | **Level:** Hyper-Pro | **XP:** 80 | **Coins:** 35 BROski$

> You built the empire. Now let's make sure it doesn't fall. Security. Monitoring. Self-healing. This is how pros run production.

---

## 🎯 What You'll Learn

- Implement Row Level Security (RLS) on every Supabase table
- Set up the full observability stack: Prometheus + Grafana + Loki + Tempo
- Configure alerting for critical service failures
- Conduct a security audit of your agent architecture
- Understand the principle of least privilege for service accounts

---

## 🧠 The Big Idea

**SRE** (Site Reliability Engineering) = the practice of keeping systems alive, fast, and secure in production.

For an AI agent ecosystem, this means:
- **Visibility:** You can SEE what every agent is doing in real-time
- **Alerting:** You know BEFORE users do when something breaks
- **Recovery:** The system fixes itself where possible
- **Security:** Only the right entities can access the right data

---

## 📊 The Observability Stack

| Tool | Role | What it monitors |
|------|------|------------------|
| Prometheus | Metrics scraper | CPU, memory, request rates per container |
| Grafana | Visualisation | Dashboards for all of the above |
| Loki | Log aggregation | All container logs, searchable |
| Tempo | Distributed tracing | Request flow across agents |
| Alertmanager | Alerting | Fires Slack/Discord/email on thresholds |

---

## ⚡ Step-by-Step

### Step 1 — Enable RLS on every table
```sql
-- Run this for EVERY table you create
alter table your_table enable row level security;

-- Users can only see their own data
create policy "users_own_data" on your_table
  for all to authenticated
  using (auth.uid() = user_id);
```

### Step 2 — Verify Prometheus is scraping
The monitoring tools are off by default. Turn them on first:
```bash
docker compose --profile observability up -d
```
Open [http://localhost:9090](http://localhost:9090) → Status → Targets.
Services you started should show `UP`. A service you left off shows `DOWN`, and that's fine. Anything else `DOWN` = investigate.

### Step 3 — Build your first Grafana dashboard
Open [http://localhost:3001](http://localhost:3001).
Create a dashboard with panels for:
- Container up/down status
- FastAPI request rate (req/s)
- Error rate (5xx responses)

### Step 4 — Set up an alert
In Grafana: Alerting → Alert Rules → New Rule.
Alert: "FastAPI error rate > 5% for 2 minutes" → send to Discord webhook.

### Step 5 — Security audit checklist
- [ ] No API keys in git history (`git log -p | grep API_KEY`)
- [ ] All tables have RLS enabled
- [ ] Service role key ONLY in agent `.env` files (never frontend)
- [ ] All Docker containers `cap_drop: ["ALL"]` + `no-new-privileges:true`

---

## 🌟 The Neurodivergent Edge

Grafana dashboards are **visual, colour-coded, and pattern-rich** — perfect for ADHD brains that scan for anomalies instinctively. You'll spot problems before alerts fire.

---

## ✨ Practical Task

Run the security audit checklist above on your current setup. Fix any findings. Screenshot your Grafana dashboard showing all containers healthy.

---

## 📊 XP Check

- [ ] RLS enabled on all Supabase tables
- [ ] Prometheus shows every service you started as UP
- [ ] Grafana dashboard built with at least 3 panels
- [ ] One alert rule configured
- [ ] Security audit checklist completed

**Complete all 5 → Claim your 80 XP + 35 BROski$ 🤑**
$hv$ where code = 'M10';

update public.hv_modules set content = $hv$# 🚀 Ship, Scale & Graduate

**Module:** M11 | **Level:** Elite | **XP:** 150 | **Coins:** 100 BROski$

> You've built it. You've secured it. You've monitored it. Now it's time to SHIP it to the world and become a HyperCode Graduate.

---

## 🎯 What You'll Learn

- Deploy your full Next.js frontend to Vercel (production)
- Configure production environment variables securely
- Set up custom domains and SSL
- Run the launch gate: build, preview, then go live
- Onboard your first real user and watch the system handle them
- Fix the first thing a real user breaks

---

## 🧠 The Big Idea

**Shipping** is the only metric that matters.

You can have the most beautiful code in the world. If it's not live, it doesn't exist.

This module is about the final 10% that separates builders from shippers:
- Production config is different from local config
- Real users find bugs you never imagined
- Scaling means your architecture choices come home to roost

**The pattern:** Local → Staging → Production. Each step is a gate. Pass all three.

---

## 🚀 The Launch Gate

Run these from your app's folder, one at a time. **Only move on when the last one worked.**

| Gate | Command | What it proves |
|------|---------|----------------|
| 1. Local | `npm run build` | Your app builds without errors |
| 2. Staging | `npx vercel` | It works on a preview link |
| 3. Production | `npx vercel --prod` | It's live for everyone |

If your app has tests, run `npm test` before gate 1.

---

## ⚡ Step-by-Step

### Step 1 — Prep production environment
```bash
# Never use local .env for production
# Set these in Vercel dashboard: Settings > Environment Variables
NEXT_PUBLIC_SUPABASE_URL=your-prod-url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
# Server-side only:
SUPABASE_SERVICE_ROLE_KEY=your-service-role
STRIPE_SECRET_KEY=sk_live_...
STRIPE_WEBHOOK_SECRET=whsec_...
```

### Step 2 — Deploy a preview
```bash
npx vercel
```
Open the link it gives you. This is your staging copy, so it's safe to break.
### Step 3 — Test the preview
- [ ] Login works
- [ ] Data loads from Supabase
- [ ] Stripe checkout completes
- [ ] AI chat responds

### Step 4 — Go live
```bash
npx vercel --prod
```
Run the same 4 checks on the live link. If something breaks, fix it and deploy again.

**Bonus:** connect your GitHub repo to Vercel, and it goes live every time you push to your main branch.

---

## 🌟 The Neurodivergent Edge

Shipping creates the **biggest dopamine hit** in the entire course. Seeing YOUR app live on a real URL, used by real people, is the ultimate hyperfocus reward.

This is why we built everything in small steps. Every module was a small win leading to **the big win**.

---

## ✨ Practical Task

Deploy your app to Vercel. Share the live URL with someone. Watch them use it. Fix the first thing they break. That's production dev.

---

## 📊 XP Check

- [ ] Frontend deployed to Vercel (live URL)
- [ ] All environment variables set in production (not local `.env`)
- [ ] Login + data + Stripe all working on live URL
- [ ] All 3 launch gates passed, in order
- [ ] One real person has used it

**Complete all 5 → Claim your MASSIVE 150 XP + 100 BROski$ 🤑🚀**
$hv$ where code = 'M11';

update public.hv_modules set content = $hv$# 🤝 The Ride or Die Contribution

**Module:** M12 | **Level:** Elite | **XP:** 100 | **Coins:** 50 BROski$

> You didn't just learn to code. You joined a community. Now give back, contribute, and help the next BROski find their First Vibe.

---

## 🎯 What You'll Learn

- Make your first open source contribution to the HyperCode ecosystem
- Write documentation that helps neurodivergent learners
- Review a pull request with empathy and precision
- Mentor someone else through Module 1 (paying it forward)
- Earn the **Ride or Die** badge — the highest honour in the ecosystem

---

## 🧠 The Big Idea

The best way to cement knowledge is to **teach it**.

The best communities aren't just consumers — they're **contributors**. Every great tool you used in this course was built by someone who started exactly where you started.

**The pattern:** Learner → Builder → Contributor → Leader.

You're now at Contributor. Leadership is earned by coming back.

---

## 🤝 What "Ride or Die" Means

In this ecosystem, "ride or die" isn't a phrase. It's a **commitment**:
- No judgment. Ever.
- Help the person behind you.
- Build things that last.
- Show up, even when it's hard.

This is what makes the HyperCode community different from every other dev community.

---

## ⚡ Step-by-Step

### Step 1 — Find something to improve
Look through the [course repo](https://github.com/welshDog/Hyper-Vibe-Coding-Course). Find:
- A bug you hit during the course
- A doc that confused you (and write a better version)
- A missing test for something you built
- A feature you built that others would benefit from

### Step 2 — Fork, branch, fix, PR
Press **Fork** on GitHub first. That gives you your own copy.
```bash
git clone https://github.com/YOUR-HANDLE/Hyper-Vibe-Coding-Course.git
cd Hyper-Vibe-Coding-Course
git checkout -b fix/your-improvement-name
# Make your change
git add .
git commit -m "fix: [what you fixed and why it helps]"
git push origin fix/your-improvement-name
# Open a PR on GitHub → say what you changed and why
```

### Step 3 — Write neurodivergent-friendly docs
When writing documentation, follow the HyperCode doc rules:
- **Why** first, then **how**
- Short sentences. Bullet points. Emojis.
- One concept per section
- Include a working code example for EVERY concept

### Step 4 — Mentor someone
Find a new student in the Discord. Offer to pair-program Module 1 with them.
Teaching Module 1 to someone else will reveal gaps in your own understanding — and fill them.

### Step 5 — Claim your badge
Open a PR that adds your name to [CONTRIBUTORS.md](https://github.com/welshDog/Hyper-Vibe-Coding-Course/blob/main/CONTRIBUTORS.md) with:
```markdown
| [@yourhandle](https://github.com/yourhandle) | Module completed | Your contribution |
```

---

## 🌟 The Neurodivergent Edge

Neurodivergent contributors often make the **best documentation writers** because they remember what it felt like to be confused. That empathy makes docs that actually help.

Your "weird" perspective — the one that made learning hard — is the same perspective that will help the next person feel less alone.

---

## ✨ Practical Task

Merge your first PR into the HyperCode ecosystem. It can be small. A typo fix counts. A one-line improvement counts. The act of contributing is what matters.

**Welcome to the Ride or Die crew.** 🤝

---

## 📊 XP Check

- [ ] First PR opened (any size)
- [ ] Documentation written following the HyperCode doc rules
- [ ] PR reviewed (either yours reviewed by others, or you reviewed someone else's)
- [ ] Name added to `CONTRIBUTORS.md`
- [ ] At least one person helped through Module 1

**Complete all 5 → Claim your 100 XP + 50 BROski$ + Ride or Die Badge 🤝🤑**
$hv$ where code = 'M12';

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

update public.hv_quizzes set payload = $hv${"module_code": "M1", "questions": [{"answer_index": 2, "choices": ["Your internet connection dropping", "Running too many Docker containers", "Input that is too dense, random, or long", "A missing semicolon"], "explanation": "Instruction freeze is your brain locking up because the input is too dense, too random, or too long — a design problem, not a you problem.", "id": "m1q1", "prompt": "According to this module, what causes 'instruction freeze'?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["A numbered checklist with emojis", "One long, detailed paragraph", "A short video summary", "A spreadsheet of key data"], "explanation": "It rewrites dense documentation into a numbered, emoji-tagged checklist with one bold action per step.", "id": "m1q2", "prompt": "What does the Instruction Decoder prompt turn dense docs into?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["Otter.ai", "GitHub Copilot", "VS Code", "Read&Write"], "explanation": "Read&Write reads docs aloud; Otter.ai does live transcription; Copilot suggests code inline.", "id": "m1q3", "prompt": "Which tool in this module is for text-to-speech (reading docs aloud)?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "A clean, focused workspace switches hyperfocus on. You set the environment up first so every later module feels smooth.", "id": "m1q4", "prompt": "This module says environment shapes behaviour — a cluttered IDE means a cluttered brain.", "type": "true_false"}, {"answer_index": null, "explanation": "Your Focus Zone is the foundation the rest of the course runs on top of.", "id": "m1q5", "prompt": "Pick a high-contrast theme, kill non-essential notifications, install one accessibility tool, and run the Instruction Decoder on a doc that once confused you. Did the dense doc turn into a clear checklist?", "type": "practical"}], "title": "Quiz: 🧘 Designing Your Focus Zone"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M1');

update public.hv_quizzes set payload = $hv${"module_code": "M2", "questions": [{"answer_index": 1, "choices": ["docker compose down", "docker compose up -d", "docker images --all", "git clone --recursive"], "explanation": "docker compose up -d is the power switch — it pulls images and starts every container in the background.", "id": "m2q1", "prompt": "What single command boots the whole 32-container HyperCode empire?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["A web browser for your servers", "A text editor for your code", "A password manager for keys", "A shipping container for software"], "explanation": "Docker packages your whole app — services, databases, agents — so one command boots the lot.", "id": "m2q2", "prompt": "In this module's metaphor, Docker is like...?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["http://localhost:8088", "http://localhost:3000", "http://localhost:8000", "http://localhost:54321"], "explanation": "Mission Control is at localhost:8088; 3000 is BROski Terminal, 8000 is FastAPI Core, 54321 is Supabase.", "id": "m2q3", "prompt": "Where does Mission Control load once the empire is running?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "False — never share and never commit your .env; it holds your secrets.", "id": "m2q4", "prompt": "You should commit your .env file to git so teammates get your API keys.", "type": "true_false"}, {"answer_index": null, "explanation": "Seeing Mission Control load for the first time is the Module 2 win (and your first dopamine hit).", "id": "m2q5", "prompt": "Run docker compose up -d and open localhost:8088. Did Mission Control load — making you officially a HyperCode operator?", "type": "practical"}], "title": "Quiz: 🌱 Your First Vibe"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M2');

update public.hv_quizzes set payload = $hv${"module_code": "M3", "questions": [{"answer_index": 2, "choices": ["Memorise syntax then debug then ship", "Read docs then copy code then hope it works", "Natural Language then AI Code then Shipped Product", "Design then wireframe then handoff"], "explanation": "The North Star Workflow is Natural Language then AI Code then Shipped Product — describe the outcome, the AI handles syntax, you ship.", "id": "m3q1", "prompt": "What is the North Star Workflow this module tells you to use every session?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Copilot", "Claude", "Ollama", "Docker"], "explanation": "Agent Crew: Claude = strategist (architecture), Copilot = sprinter (fast inline completion), Ollama = local player (private, offline).", "id": "m3q2", "prompt": "In the Agent Crew, which tool is described as 'the strategist' — big picture and architecture?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["One prompt, one task, one win — then repeat", "Ask the AI for ten things at once to save time", "Never write more than one prompt per day", "Let the AI decide how many tasks to do"], "explanation": "Don't ask for 10 things at once — your brain fragments, the AI fragments, the code fragments. One prompt, one task, one win, repeat.", "id": "m3q3", "prompt": "What is the 'one task per prompt' rule from Step 2?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "True — you open every session with a Context Header naming your stack and tone so the AI's output fits your project.", "id": "m3q4", "prompt": "True or false: the Context Header tells the AI your stack (Next.js, FastAPI, Supabase, Docker) at the start of a session.", "type": "true_false"}, {"answer_index": null, "explanation": "A saved Context Header plus focused one-task prompts is the whole Pro Prompter skill — that's the Module win.", "id": "m3q5", "prompt": "Save your Context Header, then write three single-task prompts using the Natural Language then AI Code workflow. Did the AI build closer to what you actually meant?", "type": "practical"}], "title": "Quiz: 🎤 Prompt Like a Pro"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M3');

update public.hv_quizzes set payload = $hv${"module_code": "M4", "questions": [{"answer_index": 3, "choices": ["Your face", "The waiter", "The database", "Your brain"], "explanation": "Next.js = your face (what users see), FastAPI = your brain (does the thinking). They talk via HTTP requests.", "id": "m4q1", "prompt": "In this module's metaphor, what is FastAPI?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Through a shared file", "Via HTTP requests", "Through a Docker volume", "They don't — they run separately"], "explanation": "The frontend sends an HTTP request to the backend (e.g. POST http://localhost:8000/tasks) — that request is how they communicate.", "id": "m4q2", "prompt": "How do the Next.js frontend and the FastAPI backend talk to each other?", "type": "multiple_choice"}, {"answer_index": 2, "choices": ["About an hour", "A full day", "Under 5 minutes", "Under 30 seconds"], "explanation": "The loop — describe feature, AI generates, paste and test, ship or fix — is meant to run in under 5 minutes per feature.", "id": "m4q3", "prompt": "What is the target time for one fast-feedback loop (describe then generate then test)?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "False — you build the feature using AI prompts, not manual code. That's the whole point of the workflow.", "id": "m4q4", "prompt": "True or false: you built the Task Widget by hand-writing all the code yourself.", "type": "true_false"}, {"answer_index": null, "explanation": "Frontend talks to backend, data flows both ways — that's a full-stack feature and the Module 4 win.", "id": "m4q5", "prompt": "Build the Task Widget: a POST /tasks endpoint plus a <TaskWidget/> component, wired together and running. Does clicking submit show your task in the list below?", "type": "practical"}], "title": "Quiz: 🏗️ Build Your First App"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M4');

update public.hv_quizzes set payload = $hv${"module_code": "M5", "questions": [{"answer_index": 2, "choices": ["Encrypts the whole database at rest", "Caches slow queries to speed them up", "Decides which rows each user can access", "Backs up the database every night"], "explanation": "RLS enforces per-user access rules and should guard everything that touches user data.", "id": "m5q1", "prompt": "What does Row Level Security (RLS) do?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Edge Functions", "Realtime", "Row Level Security", "The AI Gateway"], "explanation": "Edge Functions are serverless TypeScript running near your users — ideal for webhooks and scheduled jobs.", "id": "m5q2", "prompt": "Which Supabase feature runs serverless TypeScript at the edge (e.g. a Stripe webhook)?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["HTML, CSS and JavaScript", "Dev, staging and production", "Model, view and controller", "Frontend, backend and database"], "explanation": "The three layers talk to each other: Next.js frontend ↔ Supabase/FastAPI backend ↔ PostgreSQL database.", "id": "m5q3", "prompt": "What are the three layers of a full-stack app in this module?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "Supabase handles the backend plumbing so you focus on what your app does.", "id": "m5q4", "prompt": "Supabase gives you auth, database, edge functions and realtime so you don't build the backend plumbing from scratch.", "type": "true_false"}, {"answer_index": null, "explanation": "Persistence across refresh is the proof your data lives in PostgreSQL, not just memory.", "id": "m5q5", "prompt": "Connect your M4 app to Supabase, add a tasks table, and make the TaskWidget save and reload tasks. Do your tasks now persist across a page refresh?", "type": "practical"}], "title": "Quiz: 🧠 Full Stack Vibe"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M5');

update public.hv_quizzes set payload = $hv${"module_code": "M6", "questions": [{"answer_index": 1, "choices": ["Agent X", "The Healer Agent", "The Crew Orchestrator", "The Memory Agent"], "explanation": "The Healer Agent monitors services and auto-recovers failures; Agent X designs agents; the Crew Orchestrator routes tasks.", "id": "m6q1", "prompt": "Which agent auto-recovers failed services (self-healing)?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["Collecting logs from every service", "Taking payments and sending receipts", "Drawing the Mission Control screens", "Designing and deploying new agents"], "explanation": "Agent X is the Meta-Architect: you describe the vision, it designs and deploys the agents.", "id": "m6q2", "prompt": "What is Agent X's role in the swarm?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Meta-Architect", "Database administrator", "Manual QA tester", "Scrum master"], "explanation": "HyperCode operators direct intelligent systems — you describe the vision, the swarm builds it.", "id": "m6q3", "prompt": "In this module you stop being a coder and become a...?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "False — you need to understand the pattern, not every line. Once you see the pattern you can direct it.", "id": "m6q4", "prompt": "In HyperCode you must understand every line of code before you can direct the system.", "type": "true_false"}, {"answer_index": null, "explanation": "That's real SRE on a 32-container AI system — not beginner stuff.", "id": "m6q5", "prompt": "Stop hypercode-ollama, watch the Healer detect and restart it, and confirm Grafana shows the recovery. Did the Healer bring it back automatically?", "type": "practical"}], "title": "Quiz: 🔥 HyperCode The Hyper Way"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M6');

update public.hv_quizzes set payload = $hv${"module_code": "M7", "questions": [{"answer_index": 2, "choices": ["A list of the npm packages an agent has installed", "A backup of everything an agent has remembered", "A contract that says what an agent does and needs", "A log of every message an agent has ever sent"], "explanation": "The manifest is the contract. The SDK reads it to check your agent and bundle it with the right wiring.", "id": "m7q1", "prompt": "What is an agent manifest?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["hyper-agent status", "hyper-agent validate", "hyper-agent logs", "hyper-agent studio"], "explanation": "validate gives a green tick, or tells you exactly which field to fix.", "id": "m7q2", "prompt": "Which command checks your manifest for mistakes?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["cluster.json", "manifest.json", "docker-compose.yml", "package.json"], "explanation": "cluster.json points at each agent. Every agent still has its own manifest.json.", "id": "m7q3", "prompt": "Which file lists several agents so you can bundle them together?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "False — no manifest = no agent. The SDK needs it to know how to start your agent.", "id": "m7q4", "prompt": "An agent can be bundled without a manifest.", "type": "true_false"}, {"answer_index": null, "explanation": "Once you understand the shape of one manifest, you understand them all.", "id": "m7q5", "prompt": "Write a manifest.json for an agent useful to your workflow (a Discord notifier, task reminder, or file watcher) and build one tool. Does it pass hyper-agent validate?", "type": "practical"}], "title": "Quiz: 🛠️ Agent Architecture & Manifests"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M7');

update public.hv_quizzes set payload = $hv${"module_code": "M8", "questions": [{"answer_index": 3, "choices": ["HTML, CSS, JavaScript and a server to run them on", "A name, an avatar, a short bio and a crypto wallet", "Speed, uptime, tight security and detailed logging", "Memory, personality, moods and an on-chain identity"], "explanation": "Agent = code + memory + personality + on-chain soul.", "id": "m8q1", "prompt": "What four things make an AI a 'soulful entity' in this module?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["hyperfocused", "lonely", "happy", "tired"], "explanation": "Over 48 hours since last active returns 'lonely'; over 20 interactions returns 'hyperfocused'; otherwise 'happy'.", "id": "m8q2", "prompt": "In the mood state machine, what mood does a pet get if you don't check in for over 48 hours?", "type": "multiple_choice"}, {"answer_index": 2, "choices": ["Inside the NFT image", "In the browser's storage", "In a Supabase table", "Directly on the blockchain"], "explanation": "Conversation history lives in a Supabase pet_memories table; the on-chain NFT holds evolving metadata.", "id": "m8q3", "prompt": "Where is a pet's conversation memory stored?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "The personality SYSTEM prompt (name, traits, mood, memory summary) is injected per conversation so the pet stays in character.", "id": "m8q4", "prompt": "A pet's personality is injected as a SYSTEM prompt on each conversation.", "type": "true_false"}, {"answer_index": null, "explanation": "A pet that remembers you is a non-judging accountability partner — the whole point of a soulful entity.", "id": "m8q5", "prompt": "Create a pet with a name, 3 traits and a memory system, then have a conversation with it. Did it remember something from earlier in the chat?", "type": "practical"}], "title": "Quiz: 🐕 Soulful Entities & AI Pets"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M8');

update public.hv_quizzes set payload = $hv${"module_code": "M9", "questions": [{"answer_index": 2, "choices": ["On-chain mint → Supabase → Edge Function → Stripe", "Supabase → Stripe → on-chain mint → Edge Function", "Stripe → Edge Function → Supabase → on-chain mint", "Edge Function → on-chain mint → Stripe → Supabase"], "explanation": "User pays Stripe → the Edge Function fires → Supabase is updated → tokens/NFT are minted on-chain.", "id": "m9q1", "prompt": "What is the correct order of the payment-to-token pipeline?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["ownership", "gambling", "hype", "mining"], "explanation": "BROski$ and dNFTs are about ownership — proof of work, learning and contribution.", "id": "m9q2", "prompt": "This module says Web3 in HyperCode is about ___, not speculation.", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["An NFT that has been deleted for good", "An NFT that is sold at a discount", "An NFT that copies another NFT", "An NFT whose details change over time"], "explanation": "A dynamic NFT's metadata (level, mood, traits) updates as your AI pet grows.", "id": "m9q3", "prompt": "What is a 'dNFT'?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "The token economy rewards real actions — completing modules, daily logins, contributing to the repo.", "id": "m9q4", "prompt": "BROski$ tokens represent proof of work, learning and contribution.", "type": "true_false"}, {"answer_index": null, "explanation": "That's the payment → token pipeline working end to end (in TEST mode).", "id": "m9q5", "prompt": "Set up Stripe in test mode, run a Starter-pack checkout, complete a test payment, and confirm your brosk_coins balance rises in Supabase. Did the coins land?", "type": "practical"}], "title": "Quiz: 🔗 Web3 Integration & On-Chain"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M9');

update public.hv_quizzes set payload = $hv${"module_code": "M10", "questions": [{"answer_index": 1, "choices": ["Grafana", "Prometheus", "Loki", "Alertmanager"], "explanation": "Prometheus scrapes metrics; Grafana visualises them; Loki aggregates logs; Tempo does distributed tracing.", "id": "m10q1", "prompt": "In the observability stack, which tool scrapes metrics like CPU, memory and request rate?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["Prometheus", "Tempo", "Alertmanager", "Loki"], "explanation": "Loki is the log aggregator; Tempo traces requests across agents.", "id": "m10q2", "prompt": "Which tool aggregates all container logs into one searchable place?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Only in agent .env files, never the frontend", "In the frontend so the app can read data", "In git so the team can find it", "In browser localStorage"], "explanation": "Least privilege: the service role key belongs only in server-side agent .env files, never exposed to the frontend.", "id": "m10q3", "prompt": "Where should the Supabase service role key live?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "RLS on every table is the baseline — run alter table ... enable row level security for each one.", "id": "m10q4", "prompt": "Every Supabase table should have Row Level Security enabled.", "type": "true_false"}, {"answer_index": null, "explanation": "Every target UP and a healthy dashboard is production-grade SRE.", "id": "m10q5", "prompt": "Run the security audit checklist, enable RLS on every table, and build a Grafana dashboard with at least 3 panels. Do the services you started show UP in Prometheus?", "type": "practical"}], "title": "Quiz: 🛡️ Security & SRE Observability"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M10');

update public.hv_quizzes set payload = $hv${"module_code": "M11", "questions": [{"answer_index": 2, "choices": ["How many lines you wrote", "How many GitHub stars you have", "Shipping: is it live?", "How much of it is tested"], "explanation": "Beautiful code that isn't live doesn't exist. Shipping is the metric.", "id": "m11q1", "prompt": "What does this module say is the only metric that truly matters?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Production → Staging → Local", "Local → Staging → Production", "Staging → Local → Production", "Local → Production → Staging"], "explanation": "Local → Staging → Production — each step is a gate you must pass.", "id": "m11q2", "prompt": "What are the three deploy gates, in order?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["npx vercel", "npx vercel --prod", "npm run build", "docker compose up -d"], "explanation": "npx vercel makes a preview, your staging copy. Adding --prod sends it live for everyone.", "id": "m11q3", "prompt": "Which command gives you a preview link, before you go live?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "False — set production variables in the Vercel dashboard; never use the local .env for prod.", "id": "m11q4", "prompt": "You should reuse your local .env file for production environment variables.", "type": "true_false"}, {"answer_index": null, "explanation": "Your app live on a real URL, used by real people, is the biggest dopamine hit in the course.", "id": "m11q5", "prompt": "Take your app through all 3 launch gates and share the live URL with someone. Did a real person use it?", "type": "practical"}], "title": "Quiz: 🚀 Ship, Scale & Graduate"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M11');

update public.hv_quizzes set payload = $hv${"module_code": "M12", "questions": [{"answer_index": 3, "choices": ["Intern → Junior → Senior → Staff", "Bronze → Silver → Gold → Platinum", "Reader → Writer → Editor → Publisher", "Learner → Builder → Contributor → Leader"], "explanation": "You're now at Contributor; leadership is earned by coming back and helping the next person.", "id": "m12q1", "prompt": "What is the progression path this module names?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["How, then why", "Why, then how", "Code, then explanation", "Theory, then practice"], "explanation": "Why first, then how — short sentences, one concept per section, a working example for every concept.", "id": "m12q2", "prompt": "According to the HyperCode doc rules, what comes first when writing documentation?", "type": "multiple_choice"}, {"answer_index": 2, "choices": ["Re-read your notes", "Take another course", "Teach it to someone else", "Memorise the docs"], "explanation": "Teaching Module 1 to someone else reveals gaps in your own understanding — and fills them.", "id": "m12q3", "prompt": "What does this module say is the best way to cement your knowledge?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "Any size counts — the act of contributing is what matters.", "id": "m12q4", "prompt": "A one-line typo-fix PR counts as a real contribution.", "type": "true_false"}, {"answer_index": null, "explanation": "Welcome to the Ride or Die crew — no judgment, help the person behind you.", "id": "m12q5", "prompt": "Open your first PR to the ecosystem (a typo fix counts), add your name to CONTRIBUTORS.md, and help one person through Module 1. Did your PR get merged?", "type": "practical"}], "title": "Quiz: 🤝 The Ride or Die Contribution"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M12');

update public.hv_quizzes set payload = $hv${"module_code": "M13", "questions": [{"answer_index": 2, "choices": ["pre-commit", "pre-push", "post-commit", "post-merge"], "explanation": "post-commit fires after the commit is actually made, not on save -- so it only logs real, committed progress.", "id": "m13q1", "prompt": "Which Git hook fires the automated Micro-Win logger?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["commit_sha, so the same commit can't pay twice", "user_id, so each user can only see their own wins", "xp_earned, so nobody can earn too much in a day", "created_at, so the wins always sort in date order"], "explanation": "commit_sha unique is the idempotency key -- the same commit can never be awarded twice, even after a rebase.", "id": "m13q2", "prompt": "Which column in the micro_wins table is marked UNIQUE, and why?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["The Git post-commit hook", "The AI hype-line generator", "The Supabase Edge Function", "The manual micro_wins.md file"], "explanation": "Level A (manual) comes first -- zero setup, and it proves the habit before you automate it.", "id": "m13q3", "prompt": "What should you build FIRST, before the automated Supabase version?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "Never embed a service-role key in a Git hook or commit it to the repo -- send commit data to a small API/Edge Function instead.", "id": "m13q4", "prompt": "It's safe to put your Supabase service-role key directly inside the Git hook script.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the Definition of Done for Level A -- self-assess once you've actually done it.", "id": "m13q5", "prompt": "Create micro_wins.md in one of your own projects and log 3 real wins from 3 real commits.", "type": "practical"}], "title": "Quiz: 🏆 Micro-Wins Dev Flow"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M13');

update public.hv_quizzes set payload = $hv${"module_code": "M14", "questions": [{"answer_index": 1, "choices": ["Writing the actual code", "Deciding what to do first", "Testing the finished feature", "Deploying it to production"], "explanation": "Planning what to do first is usually the real blocker, not the coding itself -- HyperSplit offloads that decision.", "id": "m14q1", "prompt": "What does HyperSplit actually offload, according to the module?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["5 minutes", "10 minutes", "60 minutes", "20 minutes"], "explanation": "Any task over 20 minutes is invalid and must be split further -- short enough to start even on a low-energy day.", "id": "m14q2", "prompt": "What is the hard maximum time estimate allowed per task before it must be re-split?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Generate a small discovery task first", "Invent a plausible file path", "Skip the task entirely", "Ask the user to restart"], "explanation": "The system instruction explicitly forbids inventing credentials, setup, or paths -- a missing-info gap becomes its own small discovery task.", "id": "m14q3", "prompt": "If required info (like a missing file path) is missing when HyperSplit plans a task, what should it do?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "Output must be structured JSON only -- predictable fields (estimate_minutes, difficulty, energy_cost, safe_first_step, definition_of_done), not prose.", "id": "m14q4", "prompt": "HyperSplit's output should be free-form prose explaining the plan.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- momentum matters more than a perfect list.", "id": "m14q5", "prompt": "Generate 10-15 ordered tasks for one real stalled project of yours, then complete task 1 before closing this session.", "type": "practical"}], "title": "Quiz: 🧩 HyperSplit Agent"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M14');

update public.hv_quizzes set payload = $hv${"module_code": "M15", "questions": [{"answer_index": 2, "choices": ["Which files you changed", "Which branch you were on", "Why you were making the changes", "When each commit was made"], "explanation": "Git already remembers what changed -- it has no idea why. Capturing intent is what actually kills Context Fog.", "id": "m15q1", "prompt": "What does a Session Snapshot capture that plain Git history does not?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["The snapshot is lost silently", "Save a local fallback and sync later", "Retry indefinitely until it connects", "Disable the feature"], "explanation": "Graceful degradation is the accommodation -- a snapshot system that fails loudly on a flaky connection gets abandoned.", "id": "m15q2", "prompt": "What should happen if Supabase is unreachable when you try to save a snapshot?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["3", "1", "10", "All of yesterday's context"], "explanation": "Exactly 3 tiny 5-minute tasks -- a wall of yesterday's full context recreates the overwhelm the module exists to prevent.", "id": "m15q3", "prompt": "How many starting tasks should the morning briefing command return?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "The 4 exit questions explicitly include 'Is there one blocker?' alongside intent, what changed, and the next safe first step.", "id": "m15q4", "prompt": "The 30-second exit ritual includes checking whether there's one blocker.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- self-assess once you've closed the loop for real.", "id": "m15q5", "prompt": "End one real session with a full snapshot, then start your next session using the briefing command and complete the first 5-minute task.", "type": "practical"}], "title": "Quiz: 📸 Session Snapshot & Morning Briefing"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M15');

update public.hv_quizzes set payload = $hv${"module_code": "M16", "questions": [{"answer_index": 3, "choices": ["Only energy_cost 1 tasks", "All tasks, marked as optional", "Only tasks marked 'easy'", "No coding tasks at all"], "explanation": "Recovery mode hides all coding tasks entirely and offers real choices instead -- rest, water, stretch, or closing the laptop without guilt.", "id": "m16q1", "prompt": "At a brain battery score of 0 (Recovery), what tasks should be shown?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Shown to everyone as 'easy'", "Hidden by default", "Shown only at Hyperfocus", "Automatically deleted"], "explanation": "Untagged tasks default to hidden -- never silently treated as easy, since that could push an inappropriate task onto a low-energy day.", "id": "m16q2", "prompt": "How should a task with no energy_cost set be treated by the filter?", "type": "multiple_choice"}, {"answer_index": 2, "choices": ["The text label (e.g. 'Standard')", "A random sample", "The numeric score only", "The task's estimate_minutes"], "explanation": "Filtering on the label instead of the numeric score is called out as the exact bug that lets hard tasks leak through at Low Power.", "id": "m16q3", "prompt": "The task filter should compare energy_cost against battery score using what?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "It's an explicit, run-it-yourself command -- never auto-fired, so it doesn't become one more thing forced on you.", "id": "m16q4", "prompt": "The vibe-check command should auto-fire every time you open a terminal.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- self-assess once you've run it for real.", "id": "m16q5", "prompt": "Check in at battery 2, complete one energy_cost-1 task, and confirm nothing above energy_cost 2 was visible.", "type": "practical"}], "title": "Quiz: 🔋 Energy-Aware Build Mode"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M16');

update public.hv_quizzes set payload = $hv${"module_code": "M17", "questions": [{"answer_index": 2, "choices": ["It is slower than closing them by hand", "It uses up too much of your computer's memory", "You could lose work that was never saved", "It only works on some kinds of laptop"], "explanation": "This is the module's explicit safety correction -- save and snapshot first, let the human close things manually after confirmation.", "id": "m17q1", "prompt": "Why shouldn't Focus Panic Mode force-close your browser or editor by default?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["git stash push --include-untracked", "git commit -am \"save everything\"", "git diff --name-only HEAD~1", "git log -3 --oneline"], "explanation": "--include-untracked is required, or new files never touched by Git would be left behind entirely.", "id": "m17q2", "prompt": "Which Git command safely captures BOTH tracked and untracked work?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["Backed up to GitHub automatically", "In the cloud via Supabase", "Nowhere -- it's deleted after use", "Local only"], "explanation": "A stash is local only -- for work that matters, come back later, inspect it, commit normally, fetch, then push (never force-push).", "id": "m17q3", "prompt": "Where does a Git stash live?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "It's explicitly a work-recovery tool, not crisis support -- if you feel unsafe, contact local emergency or crisis services.", "id": "m17q4", "prompt": "Focus Panic Mode is a substitute for real crisis support if you feel unsafe.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- confirm git status is clean and the stash + recovery note both exist.", "id": "m17q5", "prompt": "On a disposable practice branch, make one tracked edit and one untracked file, then run Focus Panic Mode for real.", "type": "practical"}], "title": "Quiz: 🪂 Focus Panic Mode"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M17');

update public.hv_quizzes set payload = $hv${"module_code": "M18", "questions": [{"answer_index": 1, "choices": ["The full history from every module", "Next action, brain battery and last save", "A blank page until you set it up", "Every safe landing you have ever made"], "explanation": "Focus View is the default -- next action, brain battery, and last save. Everything else sits behind a 'See progress' toggle.", "id": "m18q1", "prompt": "What should the DEFAULT dashboard screen show?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["One giant client-side cross-table query", "Directly with the service-role key from the browser", "Polling every table every second", "A small Supabase view/RPC scoped to the signed-in user_id"], "explanation": "A scoped view/RPC keeps it fast, secure, and simple -- never stitch a giant cross-table query together client-side.", "id": "m18q2", "prompt": "How should dashboard data be fetched?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["A kind card offering a lighter load", "A red alarm banner at the top", "Nothing at all, so they are not worried", "A lock screen until next week"], "explanation": "The panic-light rule is deliberately kind, not shaming -- a supportive nudge, never an alarm.", "id": "m18q3", "prompt": "If a learner has more than 2 safe-landings this week, what should the dashboard show?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "Saved data must render first; any AI summary is optional enrichment, never a blocker.", "id": "m18q4", "prompt": "The dashboard should block rendering until the AI summary call finishes.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- self-assess once you've verified it for real.", "id": "m18q5", "prompt": "Open the dashboard route and confirm you can see one safe first step, today's brain battery, and your last saved context within 5 seconds. Verify with npm --prefix frontend run build.", "type": "practical"}], "title": "Quiz: 🎛️ Personal Dev Dashboard"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M18');

update public.hv_quizzes set payload = $hv${"module_code": "M19", "questions": [{"answer_index": 2, "choices": ["Chatting with several different AI tools all at once", "Chatting so much that you run out of free messages", "Chatting for hours with no clear point to go back to", "Chatting without telling the AI what your name is"], "explanation": "The biggest vibe-coding trap: hours of unscoped chat until something breaks and nobody knows why or where to roll back to.", "id": "m19q1", "prompt": "What is 'Infinite Chat', and why is it a trap?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Chat, Build, Ship, Hope, Repeat", "Plan, Prompt, Build, Test, Checkpoint", "Prompt, Test, Plan, Build, Deploy", "Build, Plan, Checkpoint, Test, Prompt"], "explanation": "Plan (Mini-PRD) -> Prompt (bounded instructions) -> Build (one small change) -> Test (objective proof) -> Checkpoint (commit/push/log/snapshot).", "id": "m19q2", "prompt": "What are the 5 steps of the Vibe Loop, in order?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Limits the agent to the files it should touch", "Lists the files that are going to be deleted", "Gives the files permission to run in CI", "Shows which files have tests written for them"], "explanation": "It's the scope boundary the builder prompt enforces -- the agent must not touch anything outside that list.", "id": "m19q3", "prompt": "What does a Mini-PRD's 'Files allowed' section actually do?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "Testing is the module's 'Live Truth' -- objective proof, not trust.", "id": "m19q4", "prompt": "A passing test is what proves a Vibe Loop change actually worked -- not just trusting the AI's word for it.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- self-assess once you've run the full loop for real.", "id": "m19q5", "prompt": "Build a Toggle Switch on a feature branch, running the full Vibe Loop for real: Mini-PRD, bounded prompt, one build, a passing test, then commit + push + Micro-Win log + Session Snapshot.", "type": "practical"}], "title": "Quiz: 🔁 The Vibe Loop"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M19');

update public.hv_quizzes set payload = $hv${"module_code": "M20", "questions": [{"answer_index": 3, "choices": ["Never let it grow past 100 lines in total", "Never let anyone but the owner edit it", "Never keep it in version control with the code", "Never put secrets in it, only variable names"], "explanation": "Document environment variable NAMES only, never their values -- secrets never belong in a context file.", "id": "m20q1", "prompt": "What is the Project Dossier's critical safety rule?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Its best guess, clearly marked as a guess", "\"Missing from dossier\", then one question", "Nothing, it should quietly skip that part", "A likely answer, then carry on building"], "explanation": "The No-Guess Test explicitly requires the agent to say 'missing from dossier' rather than guess.", "id": "m20q2", "prompt": "What should an AI agent say when required context is genuinely missing from the dossier?", "type": "multiple_choice"}, {"answer_index": 2, "choices": ["Paste the whole file every time", "Squash them onto a single line", "Link to the source file instead", "Copy them into every dossier file"], "explanation": "One file, one job, kept scannable -- link to source files instead of pasting large code blocks.", "id": "m20q3", "prompt": "How should large code blocks be handled in a context file to prevent bloat?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "Don't assume a specific SDK config field exists -- use a plain, version-controlled folder loaded per each tool's own documented method.", "id": "m20q4", "prompt": "A specific SDK config field should be assumed to exist for loading the dossier into any AI tool.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- self-assess once you've run the No-Guess Test for real.", "id": "m20q5", "prompt": "Add STACK.md, RULES.md, and STYLE_GUIDE.md to your own project. Give an AI agent a UI task with no extra chat context and confirm it correctly names the stack, follows style rules, names the right verification command, and asks when a fact is missing.", "type": "practical"}], "title": "Quiz: 🗂️ Context Is Currency"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M20');

update public.hv_quizzes set payload = $hv${"module_code": "M21", "questions": [{"answer_index": 2, "choices": ["Write the code for the new feature", "Check the final diff for mistakes", "Turn a goal into a scoped Mini-PRD", "Deploy the change to production"], "explanation": "The Planner only produces a scoped Mini-PRD -- it never writes code, and the Builder never re-decides the plan.", "id": "m21q1", "prompt": "What is the Planner's ONE job in a multi-agent crew?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Stop and ask a question", "Guess what was meant and carry on", "Add extra scope to fill the gap", "Skip the unclear part quietly"], "explanation": "The Builder's manifest explicitly says: if unclear, stop and ask -- never guess or expand scope.", "id": "m21q2", "prompt": "What should the Builder do if the Mini-PRD it receives is unclear or incomplete?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["Is the code as elegant as it could be?", "Did the Builder work fast enough?", "Which features should we add next?", "Does the diff match the Mini-PRD?"], "explanation": "The Reviewer checks the diff against the Mini-PRD only -- nothing else, no scope creep in review either.", "id": "m21q3", "prompt": "What is the Reviewer's only real question?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "The Builder implements only what the Mini-PRD says -- 'also do this while you're in there' is exactly what the handoff discipline forbids.", "id": "m21q4", "prompt": "The Builder should freely add extra improvements it notices while implementing the Mini-PRD.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- self-assess once you've run a real handoff.", "id": "m21q5", "prompt": "Run a real 2-agent handoff: Planner produces a Mini-PRD for a small real feature, Builder implements only from it. Confirm the diff touches nothing outside the Mini-PRD's allowed files.", "type": "practical"}], "title": "Quiz: 🐝 Multi-Agent Crews"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M21');

update public.hv_quizzes set payload = $hv${"module_code": "M22", "questions": [{"answer_index": 1, "choices": ["Write mode: apply it, then show the diff", "Dry-run: show the diff, change nothing", "Auto-approve: apply it after 5 seconds", "Silent mode: apply it and write a log"], "explanation": "Dry-run should be the mode you can't accidentally skip -- compute and print the diff, change nothing, by default.", "id": "m22q1", "prompt": "What should an agent's DEFAULT mode be before an approval gate exists?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["No response after a timeout", "The agent assuming yes if the diff looks small", "A previous approval from a different task", "An explicit, typed 'approved'"], "explanation": "The gate must refuse to proceed without an explicit, typed signal -- never an assumed yes or a timeout.", "id": "m22q2", "prompt": "What counts as a valid approval signal?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Before the diff is even shown", "After the change is applied", "Only if the diff looks risky", "It's optional"], "explanation": "Anything outside the allowed-file list is refused outright, before the diff is even shown -- not an after-the-fact check.", "id": "m22q3", "prompt": "When should the blast-radius file list be enforced?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "An approved diff must never silently change between approval and execution -- apply the exact diff that was shown.", "id": "m22q4", "prompt": "Once approved, write mode should re-generate the diff fresh rather than applying the exact diff that was shown.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- test the refusal path for real, not just the happy path.", "id": "m22q5", "prompt": "Wire a toy agent task so it must print a diff and wait for typed approval before any file write happens. Confirm it refuses to write when you don't approve.", "type": "practical"}], "title": "Quiz: 🚦 Approval Gates & Guardrails"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M22');

update public.hv_quizzes set payload = $hv${"module_code": "M23", "questions": [{"answer_index": 2, "choices": ["They're the same thing", "M23 replaces M10 entirely", "M10 = app/infra health, M23 = what your agents actually did", "M23 is only for production, M10 only for dev"], "explanation": "M10 answers 'is the app up?' -- this module answers 'what did my agent do and why', a structured behavior log, not server metrics.", "id": "m23q1", "prompt": "How does this module's agent-behavior logging differ from M10's observability?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["A free-text paragraph", "A structured JSON object with fixed fields", "A screenshot", "Whatever the agent feels like writing"], "explanation": "Structured fields (action, status, files_touched, timestamp) beat free-text -- you can actually filter and grep them.", "id": "m23q2", "prompt": "What shape should each logged event take?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["files_touched", "timestamp", "status", "action"], "explanation": "files_touched records exactly what M22's approval gate allowed or blocked.", "id": "m23q3", "prompt": "Which field in the event log ties directly to M22's blast-radius list?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "Append-only is explicit in the module -- a real audit trail can't have events silently edited or removed.", "id": "m23q4", "prompt": "Action log events should be append-only, never overwritten.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- prove the log alone is enough to reconstruct what happened.", "id": "m23q5", "prompt": "Instrument a real agent script to emit structured JSON events for one real task. Tail and grep the resulting log into a plain timeline, then answer 'what changed and why' using only the log.", "type": "practical"}], "title": "Quiz: 🔍 Watching Your Agents: Action Logs"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M23');

update public.hv_quizzes set payload = $hv${"module_code": "M24", "questions": [{"answer_index": 3, "choices": ["A counter can go down, a gauge can't", "They're the same thing", "Counters are for Grafana, gauges are for Prometheus", "A gauge can go up and down, a counter only increases"], "explanation": "A counter only ever increases (until restart); a gauge can move up and down, like a queue length.", "id": "m24q1", "prompt": "What's the key difference between a counter and a gauge metric?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Your app sends it a message every few seconds", "It fetches your app's /metrics page regularly", "It reads the numbers straight from your database", "You upload a file of numbers once a day"], "explanation": "Prometheus is pull-based -- it scrapes a /metrics endpoint your app exposes, on a regular interval.", "id": "m24q2", "prompt": "How does Prometheus actually get metric data from your app?", "type": "multiple_choice"}, {"answer_index": 2, "choices": ["As many as possible immediately", "Zero, panels are optional", "One", "Ten, one per metric type"], "explanation": "One metric, one panel, one alert -- the same no-scope-creep discipline as every practical task in this course.", "id": "m24q3", "prompt": "How many dashboard panels should you build for your first real metric?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "Force the condition and confirm the alert actually fires -- don't just trust the config on paper.", "id": "m24q4", "prompt": "You should trust that an alert rule works based on the YAML looking correct, without forcing the condition to test it.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- prove the alert fires for real, not just in theory.", "id": "m24q5", "prompt": "Stand up a local Prometheus + Grafana stack tracking one real metric from your own app. Ship one dashboard panel. Force the condition and confirm your one alert rule actually fires.", "type": "practical"}], "title": "Quiz: 📈 Prometheus + Grafana for Vibe Coders"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M24');

update public.hv_quizzes set payload = $hv${"module_code": "M25", "questions": [{"answer_index": 2, "choices": ["Diagnose, detect, roll back, stop the bleeding", "Roll back, detect, diagnose, stop the bleeding", "Detect, stop the bleeding, roll back clean, diagnose after", "Stop the bleeding, diagnose, detect, roll back"], "explanation": "Detect -> stop the bleeding -> roll back clean -> diagnose after -- always in that order, never improvised.", "id": "m25q1", "prompt": "What is the correct order of the 4-step incident shape?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Roll back to the last known-good state", "Start debugging the root cause live", "Wait and see if it resolves itself", "Announce it publicly before doing anything"], "explanation": "Stop the bleeding first -- roll back to known-good. Trying to patch the bug live is exactly what the runbook forbids.", "id": "m25q2", "prompt": "What should you do the moment you confirm something is actually broken?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["git reset --hard", "git push --force", "git clean -f", "git revert"], "explanation": "git revert creates a new commit undoing the bad one -- safe on shared history. git reset --hard rewrites history and is not.", "id": "m25q3", "prompt": "Which git command is the safe rollback for a shared branch?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "Diagnosing under pressure mid-incident produces worse decisions -- diagnosis is explicitly a post-stability step.", "id": "m25q4", "prompt": "Root-cause diagnosis should happen only after stability is confirmed, never during the incident itself.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- run the real runbook under a real (safe) failure, not just in theory.", "id": "m25q5", "prompt": "Deliberately break something in a disposable sandbox repo. Run your own 5-step runbook for real: detect it, stop the bleeding with a clean git revert, confirm stable, then diagnose after -- in that order.", "type": "practical"}], "title": "Quiz: 🧯 Incident Response, ND Style"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M25');

update public.hv_quizzes set payload = $hv${"module_code": "M26", "questions": [{"answer_index": 1, "choices": ["Login, logout, session", "Sources, sinks, and the ledger", "Frontend, backend, database", "Coins, XP, badges"], "explanation": "Sources (where value enters), sinks (where value leaves), and a ledger recording every movement between them.", "id": "m26q1", "prompt": "What are the three parts of any reward economy?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["So the database tables are easier to read", "So users can see where their coins came from", "So spending coins is faster than earning them", "So a repeated request can't pay out twice"], "explanation": "Without a stable dedup key, a network retry can replay the same earn request and double-grant -- this repo's own award_tokens() requires one for exactly this reason.", "id": "m26q2", "prompt": "Why does every earn event need a stable dedup key?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Value piles up until it means nothing", "It works fine for as long as you like", "It becomes safer, as nothing can be lost", "Users run out of ways to earn anything"], "explanation": "An economy with only sources and no sinks is just a counter -- value piles up with nowhere to go and stops meaning anything.", "id": "m26q3", "prompt": "What happens to a reward economy that has sources but no sinks?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "That's the dopamine cliff -- good pacing keeps some reason to come back, rather than front-loading everything into one session.", "id": "m26q4", "prompt": "It's fine if a user can max out an entire reward system in one sitting.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- the dedup key for each earn action is the part that actually has to be explicit.", "id": "m26q5", "prompt": "Spec a 3-action reward ledger for a toy app: at least one earn source, one spend sink, one refund/reversal path -- with an explicit, unique dedup key for every earn event.", "type": "practical"}], "title": "Quiz: 💰 Designing a Reward Economy"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M26');

update public.hv_quizzes set payload = $hv${"module_code": "M27", "questions": [{"answer_index": 2, "choices": ["M18's uses real data, this one uses made-up data", "M18's has many screens, this one has a single chart", "M18's is just for you, this one is for other people", "M18's runs in the browser, this one in the terminal"], "explanation": "M18 answered questions for you alone. This module scales that instinct to a real dashboard someone else relies on, backed by a real join.", "id": "m27q1", "prompt": "What's the sharpened difference between M18's Personal Dev Dashboard and this module's dashboard?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["Two separate REST calls merged in useEffect", "A real DB view/RPC joining tables server-side", "A single unjoined table", "Hardcoded JSON"], "explanation": "A server-side join is externalized correctness -- you're not trusting the frontend to glue two truths together consistently every time.", "id": "m27q2", "prompt": "What should back a product-scale dashboard's data, instead of gluing two fetches together in the frontend?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Exactly one, chosen on purpose", "As many as fit", "Zero, just show raw data", "Whatever's convenient that day"], "explanation": "A dashboard that tries to answer everything ends up answering nothing clearly -- one question per screen, same no-scope-creep discipline as every practical task.", "id": "m27q3", "prompt": "How many questions should one dashboard screen try to answer?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "Building for someone else forces the 'does this make sense to a stranger' pass that a personal dashboard lets you skip.", "id": "m27q4", "prompt": "A dashboard built for other people should be confirmed usable by a real person who isn't you.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- a real join, one question, verified by someone else.", "id": "m27q5", "prompt": "Ship one dashboard screen that answers one specific question, backed by a real database view or RPC joining at least two tables. Confirm a real person who isn't you can answer that question from it unassisted.", "type": "practical"}], "title": "Quiz: 📊 Building a Living Dashboard"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M27');

update public.hv_quizzes set payload = $hv${"module_code": "M28", "questions": [{"answer_index": 3, "choices": ["Every pixel of the image", "The pet's mood and level", "All game state", "Token ID and owner address"], "explanation": "Ownership (token ID -> address) lives on-chain. Almost everything else is metadata, referenced off-chain.", "id": "m28q1", "prompt": "What actually lives on-chain for most NFTs/dNFTs?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["On-chain, inside the transaction", "Off-chain, referenced by a URI", "Nowhere, it's generated on the fly", "In the user's browser cache"], "explanation": "Metadata is usually off-chain JSON, pointed to by a URI the token stores on-chain.", "id": "m28q2", "prompt": "Where does a dNFT's metadata (name/image/attributes) usually live?", "type": "multiple_choice"}, {"answer_index": 2, "choices": ["On-chain, in the smart contract", "In the wallet's own storage", "Off-chain, in Supabase tables", "Inside the pet's image file"], "explanation": "BROskiPets' real evolution model keeps ownership on-chain and evolving game state off-chain, in this repo's own database.", "id": "m28q3", "prompt": "In BROskiPets specifically, where does evolving state (level/mood/care stats) live?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "False -- ownership is on-chain, but metadata and evolving state are almost always off-chain, by design, not as a shortcut.", "id": "m28q4", "prompt": "\"It's on the blockchain\" means everything about an NFT is stored on-chain.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- ground the on-chain/off-chain split in a real trace, not just theory.", "id": "m28q5", "prompt": "Trace a real BROskiPet mint end-to-end and write down which fields are on-chain vs. off-chain. Design a metadata schema (name/image/attributes) for a toy dNFT idea of your own.", "type": "practical"}], "title": "Quiz: ⛓️ On-Chain Basics for Builders"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M28');

update public.hv_quizzes set payload = $hv${"module_code": "M29", "questions": [{"answer_index": 2, "choices": ["Only people with a wallet have to download it", "The database gets slower for everyone who logs in", "Every visitor downloads it, even without a wallet", "Nothing, because unused imports are always free"], "explanation": "A global import ships to every page, every user -- slower loads and bigger bundles for a feature most visitors never touch.", "id": "m29q1", "prompt": "What's the cost of importing a Web3 library globally rather than lazily?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Lazy-loaded, /pets-only, never global", "Loaded globally on every page", "Loaded only in production", "Not used anywhere in this repo"], "explanation": "wagmi/rainbowkit are lazy-loaded and scoped to /pets only -- this is an actual enforced rule in this codebase, not a suggestion.", "id": "m29q2", "prompt": "How does this repo's real sacred rule scope wagmi/rainbowkit?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["Read the code and check that it looks lazy", "Ask the library's authors if it is small", "Count how many files are in the route's folder", "Check the network tab to see it didn't load"], "explanation": "Verifying via the network tab beats trusting 'it should be fine' -- the same evidence-over-assumption habit as every module since M23.", "id": "m29q3", "prompt": "How do you actually verify a non-Web3 route pays zero bundle cost?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "Same shape, different resource -- M22 bounds which files an agent can touch, this bounds which routes pay a bundle cost.", "id": "m29q4", "prompt": "A lazy-loading boundary for Web3 code is the same blast-radius discipline as M22's file-access boundary, applied to bundle size.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the module's Definition of Done -- prove the isolation with real network tab evidence, not just code structure.", "id": "m29q5", "prompt": "Wrap a toy Web3 feature in a lazy-loading boundary. Prove via the network tab that a non-Web3 route pays zero bundle cost for it, and that the Web3 route loads it on demand.", "type": "practical"}], "title": "Quiz: 🔐 Safe Web3 Integration Patterns"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M29');

update public.hv_quizzes set payload = $hv${"module_code": "M30", "questions": [{"answer_index": 1, "choices": ["A new skill: writing your own AI model", "Nothing new: you use your skills together", "A shortcut: how to skip the approval gate", "A new tool: a one-click launch button"], "explanation": "Every module since M13 taught one capability. This capstone fuses them on one real, shipped artifact -- it doesn't add a new skill.", "id": "m30q1", "prompt": "What does this capstone teach that's new?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["A round of funding", "A hired team", "A finished logo", "A Project Dossier"], "explanation": "Write the Project Dossier first (M20), with your plan in CURRENT_TASK.md in the same shape as M19's Mini-PRD.", "id": "m30q2", "prompt": "What's required before building in this capstone?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["Something public that works", "Code that compiles on your laptop", "A private draft only you have seen", "A to-do list with everything ticked"], "explanation": "A public artifact is the only real proof of 'done' -- the capstone's hard requirement is shipping publicly, not just finishing locally.", "id": "m30q3", "prompt": "What counts as genuine proof this capstone is 'done'?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["True", "False"], "explanation": "A written runbook, prepared in advance, is exactly the M25 discipline this capstone requires you to actually apply.", "id": "m30q4", "prompt": "The incident runbook for your capstone should be written down before you consider it launch-ready, not improvised after something breaks.", "type": "true_false"}, {"answer_index": null, "choices": [], "explanation": "This is the course's final Definition of Done -- every artifact actually used together, shipped publicly, for real.", "id": "m30q5", "prompt": "Ship one real thing publicly with a Project Dossier, an approval-gated build, minimal observability, a written incident runbook, and a graduation contribution post.", "type": "practical"}], "title": "Quiz: 🎓 Launch Day: Ship Your Empire"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M30');

commit;
