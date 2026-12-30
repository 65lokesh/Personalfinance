# Where did my money go?

A personal finance dashboard that turns a statement CSV into charts, budgets and AI guidance.

## Features
- Money in, money out and net cash flow
- Charts by category and month
- Transaction search, categorising and CSV export
- Monthly budget planner
- Gemini-powered money assistant

## Built with
React, Vite, Recharts, Python (local) and a Vercel function (online).

## Run locally
1. `npm install`
2. Create `.env` containing `GEMINI_API_KEY=your_key`
3. `npm run dev -- --open`
4. Upload `sample.csv` (made-up data)

## Privacy
The CSV is read in your browser. Questions, totals and the largest amounts are sent to Google Gemini. This is not professional CA advice.
