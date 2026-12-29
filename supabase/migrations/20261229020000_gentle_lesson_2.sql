-- A gentle lesson 2: one small web page, live in about 10 minutes, with no account.
--
-- The Docker setup that used to be lesson 2 moves to the start of lesson 6, where it is used.
-- Lesson 4 gets its own setup step, because it relied on lesson 2 having started everything.

begin;

-- Stop if any of these was edited after this was written.
do $guard$
begin
  if exists (
    select 1 from (values
      ('M2', '540160ce501d3df4e7d600e38408ca0d'),
      ('M4', 'a1e89bc5b48a8de26ad2bd4c7301009f'),
      ('M6', 'f92c36b6ab2658aae7e05d4b39ad9892')
    ) as v(code, content_md5)
    left join public.hv_modules m on m.code = v.code
    where md5(m.content) is distinct from v.content_md5
  ) or not exists (
    select 1 from public.hv_quizzes q join public.hv_modules m on m.id = q.module_id
    where m.code = 'M2' and md5(q.payload::text) = '5de2ce0c4b63470669c2e5af157e5402'
  ) then
    raise exception 'A lesson or quiz has changed since this migration was written';
  end if;
end
$guard$;

update public.hv_modules set content = $hv$# 🌱 Your First Vibe

**Module:** M2 | **Level:** Beginner | **XP:** 50 | **Coins:** 20 BROski$

> The biggest win in coding is getting your first thing LIVE. Not perfect. LIVE. In about 10 minutes, you'll have a real web page with a real link you can send to a friend.

---

## 🎯 What You'll Learn

- Make a real web page from one small file
- See it on your own computer
- Change it with a little help from AI
- Put it on the internet, for free, with no account

---

## 🧠 The Big Idea

A web page is just a text file that your browser knows how to read.

It has three parts. Think of a body:

- **HTML** = the bones. What's on the page.
- **CSS** = the clothes. How it looks.
- **JavaScript** = the muscles. What it does when you press things.

**You don't need to remember any of that today.** You only need to change some words and see what happens.

---

## 🛠️ What You Need

| Thing | Why |
|-------|-----|
| VS Code (from M1) | To make your file |
| Any web browser | To see your page |
| Any AI chat | To help you change it |

That's it. Nothing else to install.

---

## ⚡ Step-by-Step

### Step 1 — Make your file

1. Make a new folder called `my-first-page`.
2. In VS Code, choose **File → New Text File**.
3. Copy all of this and paste it in:

```html
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>My first page</title>
  <style>
    body {
      font-family: sans-serif;
      text-align: center;
      padding: 3rem 1rem;
      background: #14102b;
      color: white;
    }
    button {
      font-size: 1.25rem;
      padding: 1rem 2rem;
      border: none;
      border-radius: 1rem;
      background: #7ef0c1;
      color: #14102b;
      cursor: pointer;
    }
  </style>
</head>
<body>
  <main>
    <h1>Hello, I made this!</h1>
    <p>This is my very first web page.</p>
    <button id="magic">Press me</button>
    <p id="message" aria-live="polite"></p>
  </main>
  <script>
    const button = document.getElementById('magic');
    const message = document.getElementById('message');
    button.addEventListener('click', () => {
      message.textContent = '🎉 It works! I am a builder now.';
    });
  </script>
</body>
</html>
```

4. Save it in your folder. Call it exactly `index.html`.

### Step 2 — See it

Open your folder and **double-click** `index.html`.

Your page opens in your browser. Press the button. 🎉

**You just built a web page.** Only you can see it for now, because it's on your computer.

*Seeing a page full of code instead? The file probably has the wrong name. Check that it ends in `.html`, not `.txt`.*

### Step 3 — Make it yours

In VS Code, find `Hello, I made this!` and change it to anything you like. Save. Then refresh your browser.

That's the whole loop of building: **change → save → look.**

Now try a bigger change with AI. Copy this into any AI chat, then paste your whole file underneath:

```
This is my first web page. Please change it so that:
- the page is about [something you love]
- the button says something funny when I press it
Keep it in one file. Keep the text easy to read.
Give me the whole file back so I can copy it.
```

Paste what it gives you over your old code. Save. Refresh.

*Did it break? Press `Ctrl + Z` (or `Cmd + Z` on a Mac) to go back. Nothing is lost.*

### Step 4 — Put it on the internet

**Anyone with the link can see your page.** So leave out your full name, address, phone number and passwords.

1. Go to [vercel.com/drop](https://vercel.com/drop).
2. Drag your `index.html` onto the page.
3. Wait a moment. You get a **live link**.

Open the link on your phone. Send it to someone. **You're live.** 🚀

### Step 5 — Keep it (only if you want to)

Your link has a countdown. When it runs out, the page disappears from the internet. The file on your computer is still safe.

- **Happy with that?** You're done. You can drop it again any time.
- **Want to keep it?** Press **Claim Project** and make a free account.

Don't share the claim link with anyone. Whoever has it can take over your page.

---

## 🌟 The Neurodivergent Edge

Lots of courses make you install things for hours before anything happens. That's how you get **instruction freeze**.

Here, you saw something work after two steps. A quick win gives your brain a reason to come back.

---

## ✨ Practical Task

Make your page, change at least one thing, and put it live. Then send the link to one person.

**When it opens on their screen, you're officially a builder.** 🚀

---

## 📊 XP Check

- [ ] My page opens on my computer
- [ ] I changed something and saw it change
- [ ] My page has a live link
- [ ] I showed it to someone

**Complete all 4 → Claim your 50 XP + 20 BROski$ 🤑**
$hv$ where code = 'M2';

update public.hv_modules set content = $hv$# 🏗️ Build Your First App

**Module:** M4 | **Level:** Beginner | **XP:** 40 | **Coins:** 15 BROski$

> You've put a page live and you know how to talk to AI. Now let's BUILD something real. A working app. Your app. Shipped.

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

### Step 1 — Get set up (you only do this once)
Install these two first, if you don't have them:
- [Node.js](https://nodejs.org) (pick the LTS version). It runs your frontend.
- [Python](https://www.python.org/downloads/). It runs your backend. On Windows, tick **Add Python to PATH**.

Then open a terminal in a new folder and make your frontend:
```bash
npx create-next-app@latest frontend --yes
```
And get your backend ready:
```bash
mkdir backend
cd backend
python -m pip install "fastapi[standard]"
```
On a Mac, type `python3` instead of `python`. **Got an error?** Copy the whole message into your AI chat and ask what to do. That's what builders do every day.

### Step 2 — Create the FastAPI endpoint
Prompt:
```
Create a FastAPI endpoint POST /tasks that accepts { title: string } 
and returns { id: uuid, title: string, created_at: datetime }.
No auth needed. Allow requests from http://localhost:3000 (CORS),
so my Next.js page can call it from the browser.
```

Save what it gives you as `main.py` in your `backend` folder.

### Step 3 — Create the Next.js component
Prompt:
```
Create a React component <TaskWidget /> that:
- Has a text input and a submit button
- On submit, POST to http://localhost:8000/tasks
- Shows the returned task in a list below
- Uses Tailwind CSS
- Shows a loading state while the request runs
```

### Step 4 — Wire them together
Drop the component into your Next.js app (`frontend/app/page.tsx`). Then start both. You need two terminals:
```bash
# Terminal 1, in the backend folder
python -m fastapi dev main.py
```
```bash
# Terminal 2, in the frontend folder
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) and press the button.

### Step 5 — Celebrate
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

update public.hv_modules set content = $hv$# 🔥 HyperCode The Hyper Way

**Module:** M6 | **Level:** Advanced | **XP:** 75 | **Coins:** 30 BROski$

> You've built apps and wired databases. Now you step into the living, breathing AI architecture that runs itself. Welcome to the Advanced tier.

---

## 🎯 What You'll Learn

- Start the whole HyperCode stack with Docker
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

### Step 1 — Start the engine
Docker is like a **shipping container for software**. Each service comes packed with everything it needs, and one command starts them all.

**Check your computer first.** This is a big system. With 8 GB of memory or less, it will be very slow. You can read along instead and still pass the quiz.

1. Install [Docker Desktop](https://docker.com/products/docker-desktop) and open it. Wait for the whale icon 🐳.
2. Get the code:
```bash
git clone https://github.com/welshDog/HyperCode-V2.4.git
cd HyperCode-V2.4
cp .env.example .env
```
3. Open `.env` and fill in your own keys. **Never share this file. Never commit it.**
4. Close anything still running from M4 (it uses the same port, 8000). Then start it:
```bash
docker compose up -d
```
The first time takes a while, because it has a lot to download.

5. Check it's alive: [http://localhost:8088](http://localhost:8088) should show Mission Control.

When you're finished, `docker compose stop` turns it all off again.

### Step 2 — Read the swarm from the top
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

### Step 3 — Trigger the Healer
```bash
# Simulate a service failure (this one runs the local AI models)
docker stop hypercode-ollama
# Watch the Healer detect and restart it
docker logs healer-agent --follow
```
**Be patient.** The Healer waits for 3 failed checks in a row before it acts, and longer if your computer is busy. Press `Ctrl + C` to stop watching. If it never comes back, run `docker start hypercode-ollama`.

### Step 4 — Deploy a new agent via Agent X
Give this to Agent X. If Agent X isn't running, any AI chat can do the design part:
```
Design and deploy a new agent called "course-tracker-agent".
It should: watch the hv_modules table in Supabase for status changes
and post a Discord notification when a module goes from 'recorded' to 'published'.
Manifest + Dockerfile + registration in the swarm.
```

### Step 5 — Wire SRE Observability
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

- [ ] Mission Control visible at localhost:8088
- [ ] Full container map understood (can explain each agent's role)
- [ ] Healer Agent triggered and recovery observed
- [ ] New agent deployed via Agent X (or designed via prompt)
- [ ] Grafana dashboard showing swarm health

**Complete all 5 → Claim your 75 XP + 30 BROski$ 🤑**
$hv$ where code = 'M6';

update public.hv_quizzes set payload = $hv${"module_code": "M2", "questions": [{"answer_index": 1, "choices": ["Upload it to a server", "Double-click the file", "Install Docker Desktop", "Restart the computer"], "explanation": "Your browser can open an .html file straight from your folder. Nothing to install.", "id": "m2q1", "prompt": "What is the quickest way to see your page on your own computer?", "type": "multiple_choice"}, {"answer_index": 3, "choices": ["The clothes: how it looks", "The muscles: what it does", "The shadow: what it hides", "The bones: what's on the page"], "explanation": "HTML is the bones, CSS is the clothes, and JavaScript is the muscles.", "id": "m2q2", "prompt": "If a web page is a body, what is the HTML?", "type": "multiple_choice"}, {"answer_index": 0, "choices": ["It leaves the internet, but your file is safe", "It gets deleted from your computer as well", "It stays online, but nobody can change it", "It starts to cost you money every month"], "explanation": "The live copy disappears when the countdown ends. Your file stays in your folder, so you can drop it again.", "id": "m2q3", "prompt": "Your live page has a countdown. What happens if you don't claim it?", "type": "multiple_choice"}, {"answer_index": 1, "choices": ["True", "False"], "explanation": "False. Anyone with the link can see your page, so keep private things off it.", "id": "m2q4", "prompt": "It is safe to put your home address on your live page.", "type": "true_false"}, {"answer_index": null, "explanation": "You made something real, and other people can see it. That makes you a builder.", "id": "m2q5", "prompt": "Make index.html, change at least one thing, and put it live. Did your page open from its live link?", "type": "practical"}], "title": "Quiz: 🌱 Your First Vibe"}$hv$::jsonb where module_id = (select id from public.hv_modules where code = 'M2');

commit;
