# ScholarAI

**An AI-powered platform helping high school students discover opportunities, stay organized, and build stronger college applications — all in one place.**

Instead of juggling five different tools for planning, scholarships, activities, and AI help, ScholarAI combines everything students need into a single dashboard.

🔗 [Live demo](#) &nbsp;·&nbsp; Built by [Arjun](https://github.com/ajthecool17-sys)

---

## The problem

High school students trying to build a strong college application typically end up spread across a pile of disconnected tools: a calendar app for deadlines, a notes app for homework, a spreadsheet for extracurriculars, a separate site for scholarship search, and a resume builder that doesn't know about any of it. ScholarAI puts all of it in one authenticated, personal dashboard.

## Features

| Feature | What it does |
|---|---|
| 🔐 **Accounts** | Secure signup/login via Supabase Auth |
| ✅ **Task Manager** | Create, prioritize, and check off tasks with due dates |
| 📅 **Calendar** | Track homework, meetings, and deadlines in a month view |
| 🤖 **AI Mentor** | A persistent chat with an AI mentor for project ideas, study plans, and application advice |
| 🧭 **Opportunity Finder** | AI-generated summer programs, competitions, scholarships, and volunteer opportunities based on grade/interests |
| 🏆 **Activity Tracker** | Log clubs, volunteer hours, awards, leadership, projects, and research |
| 📄 **Resume Builder** | Auto-generates a formatted, printable resume from tracked activities — with an "AI Polish" pass to sharpen bullet points |
| 🗺️ **Goal Roadmap** | Turns a goal (e.g. "get into YYGS") into an AI-generated, step-by-step action plan with progress tracking |
| 💡 **Project Generator** | Suggests portfolio-worthy project ideas based on a student's interests (e.g. "AI + soccer" → shot-tracking app) |
| 📊 **Analytics** | A summary dashboard of progress across tasks, activities, and goals |

Every AI feature is rate-limited per user with a visible usage indicator, backed by a hard monthly spending cap — so the app is safe to run with real users without risk of runaway API costs.

## Tech stack

- **Framework:** [Next.js](https://nextjs.org/) (App Router) + TypeScript
- **Styling:** Tailwind CSS
- **Database & Auth:** [Supabase](https://supabase.com/) (Postgres, Row Level Security, Supabase Auth)
- **AI:** [Claude API](https://www.anthropic.com/) (Anthropic) for Mentor chat, Opportunity Finder, Project Generator, Goal Roadmap, and Resume Polish
- **Hosting:** [Vercel](https://vercel.com/)

## Architecture notes

- Every dashboard feature lives in its own Supabase table, secured with Row Level Security policies so users can only ever read/write their own data.
- All AI calls run server-side through Next.js API routes — the Anthropic API key is never exposed to the browser.
- A shared `ai_usage_log` table tracks daily AI requests per user across all five AI features, enforcing a combined daily limit and powering a live usage indicator in the UI.
- Fully responsive — built and tested down to mobile screen widths.

## Running it locally

```bash
git clone https://github.com/ajthecool17-sys/scholarai.git
cd scholarai
npm install
```

Create a `.env.local` file with:

```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
ANTHROPIC_API_KEY=your_anthropic_api_key
```

Then run the Supabase SQL migrations found in `/supabase` (or your SQL Editor history) to set up the required tables, and start the dev server:

```bash
npm run dev
```

Visit `http://localhost:3000`.

## Roadmap

- [x] **V1** — Landing page, navigation, responsive design
- [x] **V2** — Accounts, Calendar, Task Manager
- [x] **V3** — Opportunity Finder, AI Mentor
- [x] **V4** — Activity Tracker, Resume Builder, Goal Roadmap
- [x] **V5** — Project Generator, Analytics, mobile optimization
- [ ] Notifications, achievement badges *(descoped — low value relative to existing features)*

## About

Built solo as a portfolio project to demonstrate full-stack development, AI integration, and product thinking — from initial concept through a working, deployed application with real users in mind (auth, data security, and cost-safety included).