-- Moves the "make it now" box to the very first part of lesson 1. It was part 5 of 14.
-- The words are the same, apart from the box's first line. The steps after it are renumbered.

begin;

-- Stop if the lesson was edited after this was written.
do $guard$
begin
  if (select md5(content) from public.hv_modules where code = 'M1') is distinct from '4046f8364f8d51ae3aa3f0051bcb608a' then
    raise exception 'Lesson 1 is not the version this was written for. Nothing was changed.';
  end if;
end
$guard$;

update public.hv_modules set content = $hv$# 🧘 Designing Your Focus Zone

**Module:** M1 | **Level:** Beginner | **XP:** 30 | **Coins:** 10 BROski$

**Let's make a web page first.** Right here, before you set anything up. It takes about 2 minutes.

1. Find `Hello, I made this!` in the code. Change it to any words you like.
2. Find `purple`. Change it to another colour, like `teal` or `crimson`.
3. Press the button on your page.

```make-it-now
<h1>Hello, I made this!</h1>
<p>My first web page.</p>
<button onclick="say.textContent = '🎉 It works!'">Press me</button>
<p id="say"></p>

<style>
  body {
    background: purple;
    color: white;
  }
</style>
```

You can't break anything. **Start again** puts it all back. Press **Save my page** if you want to keep it.

---

## 🎯 What You'll Learn

> Stop fighting your brain. Build WITH it. This module sets up your environment so your ADHD/dyslexic mind runs at full power — not against the tools.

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

### Step 1 — Get VS Code

VS Code is a free app for writing code. Think of it as a notebook that understands code.

Already have it? Go to the next step.

1. Go to [code.visualstudio.com/download](https://code.visualstudio.com/download).
2. Press the big button for your computer: Windows, Mac or Linux.
3. Open the file it downloads.
   - **Windows:** choose **I accept the agreement**, keep pressing **Next**, then press **Install**. The choices it makes for you are fine.
   - **Mac:** drag **Visual Studio Code** into your **Applications** folder.
4. Open VS Code.

It looks busy the first time. That's normal. You only need two or three parts of it. If it asks you to sign in, you can skip that.

### Step 2 — Pick Your Theme

A theme changes the colours.

1. In VS Code, press `Ctrl + K`, then `Ctrl + T`. On a Mac, press `Cmd + K`, then `Cmd + T`.
2. A list opens. Press the up and down arrows to try each one.
3. Press **Enter** on the one that feels calm to you.

Good ones to try first:
- **Dark Modern** (calm and simple)
- **Dark High Contrast** (the easiest to see)
- **Solarized Dark** (softer colours)

### Step 3 — Kill Notification Noise
In VS Code: click the bell 🔔 in the bottom-right corner → turn on **Do Not Disturb**.
In Windows/Mac: turn off all non-essential app notifications.

### Step 4 — Save the Instruction Decoder Prompt

This is a message you give to an AI chat when some instructions are too much.

In VS Code, choose **File → New Text File**. Paste this in, then save it as `decoder.txt`:
```
Take this documentation/instructions and turn it into:
- A numbered checklist
- Use emojis on each step
- Max 1 sentence per step
- Bold the key action word
[PASTE DOCS HERE]
```

### Step 5 — Otter.ai (only if you want it)

**You can skip this step.** It needs another account, and you can come back to it any time.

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
If you want to, install ONE accessibility tool (Otter.ai or Read&Write).
Run the Instruction Decoder prompt on any piece of documentation that has confused you before.

**You've built your Focus Zone. The rest of the course runs ON TOP of this.** 🏗️

---

## 📊 XP Check

- [ ] I made my first web page
- [ ] VS Code installed, with a theme I like
- [ ] Notifications disabled
- [ ] Instruction Decoder prompt saved

**Complete all 4 → Claim your 30 XP + 10 BROski$ 🤑**
$hv$, updated_at = now()
where code = 'M1';

do $check$
begin
  if (select md5(content) from public.hv_modules where code = 'M1') is distinct from '6a77369716a02ac083a46c0bee19dd31' then
    raise exception 'Lesson 1 did not save as written. Nothing was changed.';
  end if;
end
$check$;

commit;
