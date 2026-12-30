# 💸 Where Did My Money Go?

Turn a bank or UPI statement into a clear picture of your spending.

**🔗 Live demo:** https://personalfinance-dun.vercel.app/

## ✨ Features
- 📊 Money in, money out, net cash flow and savings rate
- 📈 Cash flow, category and monthly spending charts
- 🔍 Transaction search, manual categorising and CSV export
- 🎯 Monthly budget planner with progress bars
- 🤖 AI money analyst powered by Google Gemini

## 🛠️ Tech stack
React · Vite · Recharts · Python (local AI server) · Vercel Functions

## 🚀 Try it
Open the live demo and upload [sample.csv](sample.csv), which contains made-up data.

## 📄 CSV format
| Column | Example |
|---|---|
| Date | 2026-12-02 |
| Transaction Details | Paid to Uber |
| Transaction Type | DEBIT or CREDIT |
| Amount | 230 |

## 💻 Run locally
You need Node.js and Python 3.

    git clone https://github.com/65lokesh/Personalfinance.git
    cd Personalfinance
    npm install
    echo "GEMINI_API_KEY=your_key" > .env
    npm run dev -- --open

## 🔒 Privacy
Your CSV is read in your browser. When you ask the AI, your question, totals and largest payment amounts are sent to Google Gemini.

## ⚠️ Disclaimer
This gives general guidance and is not a substitute for advice from a Chartered Accountant.
