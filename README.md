# 🧠 TAKTIKA

> **AI Fan Intelligence for the World Cup powered by TxLINE Live Data.**

TAKTIKA transforms real-time football data into actionable fan intelligence. Instead of only showing live scores, it explains what is happening on the pitch through AI-powered tactical analysis, consensus betting odds, live match intelligence, and community sentiment.

Built for the **TxLINE World Cup Hackathon**.

---

# 🚀 Features

## ⚽ Live World Cup Matches

- Real-time match scores
- Live match status
- Match timeline
- Live fixture updates
- Match events

---

## 📊 Consensus Betting Odds

- Real-time odds from TxLINE
- Home / Draw / Away market
- Live market movement

---

## 🧠 AI Tactical Analysis

Generate AI-powered football intelligence including:

- Tactical overview
- Team strengths
- Key battles
- Winning probability
- Match confidence
- Momentum analysis

---

## 🤖 TAKTIKA AI Assistant

Ask questions about any live match.

Examples:

- Which team has momentum?
- Explain today's biggest upset.
- Who is controlling possession?
- Summarize the match.
- Which team is more likely to score next?

---

## 🗳 Fan Pulse

Community prediction system.

Fans can vote for:

- Home Win
- Draw
- Away Win

Results update live as more votes are submitted.

---

## 👛 Phantom Wallet Authentication

Users securely authenticate with Phantom Wallet before accessing interactive features such as Fan Pulse and AI Chat.

---

# 💡 Why TAKTIKA?

Most football applications answer one question:

> **"What happened?"**

TAKTIKA answers the questions fans actually ask:

- Why did it happen?
- Which team has momentum?
- What do the odds suggest?
- What tactical adjustments are happening?
- What should fans expect next?

Rather than displaying raw sports data, TAKTIKA converts live match information into understandable football intelligence.

---

# ⚡ Powered by TxLINE

TAKTIKA is powered by **TxLINE's real-time sports data infrastructure**.

Live data includes:

- Fixtures
- Live scores
- Match events
- Consensus betting odds

TxLINE enables TAKTIKA to deliver real-time football experiences during the World Cup.

---

# 🏗 System Architecture

```text
                    +----------------------+
                    |      TxLINE API      |
                    | Live Scores & Odds   |
                    +----------+-----------+
                               |
                               |
                        Background Worker
                               |
         Fetch • Normalize • Synchronize Live Data
                               |
                               ▼
                     +----------------------+
                     |      Supabase        |
                     | PostgreSQL Database  |
                     +----------+-----------+
                                |
                +---------------+----------------+
                |                                |
                |                                |
         Next.js Frontend                     Groq API
                |                                |
                +---------------+----------------+
                                |
                             End Users
```

---

# 🔄 Data Flow

```mermaid
flowchart LR

A[TxLINE Live API]
--> B[Worker]

B
--> C[(Supabase)]

C
--> D[Next.js Frontend]

C
--> E[GroqAPI]

E
--> D

D
--> F[Football Fans]
```

---

# 🖥 Frontend (Web)

The frontend is built using:

- Next.js
- React
- TypeScript
- Tailwind CSS

Responsibilities:

- Render live World Cup fixtures
- Display live scores
- Show betting odds
- Present AI tactical analysis
- Fan Pulse voting
- AI Chat
- Wallet authentication
- Responsive UI

The frontend does **not** communicate directly with TxLINE. Instead, it retrieves synchronized data from Supabase for improved performance and scalability.

---

# ⚙ Backend Worker

The worker continuously synchronizes live football data.

Responsibilities:

- Poll TxLINE API
- Fetch fixtures
- Fetch live scores
- Fetch betting odds
- Fetch match events
- Normalize incoming JSON
- Store data in Supabase
- Keep live information synchronized

Separating the worker from the frontend allows the application to remain responsive while live data updates continuously in the background.

---

# 🗄 Database

Supabase serves as the application's central data layer.

Stored data includes:

- Fixtures
- Teams
- Live scores
- Match events
- Betting odds
- AI insights
- Fan Pulse votes
- User profiles

The frontend primarily reads data while the background worker continuously writes live updates.

---

# 🤖 AI Pipeline

When a user requests tactical analysis:

1. Live match data is retrieved from Supabase.
2. Relevant match context is prepared.
3. OpenAI generates tactical insights.
4. The response is displayed in the application.

This ensures AI responses are grounded in real-time football data rather than relying solely on static knowledge.

---

# 🛠 Tech Stack

## Frontend

- Next.js
- React
- TypeScript
- Tailwind CSS

## Backend

- Supabase
- Edge Functions
- Background Worker

## AI

- GroqAPI

## Data

- TxLINE Live API

## Blockchain

- Solana
- Phantom Wallet

## Deployment

- Vercel

---

# 📂 Project Structure

```
apps/
 ├── web/
 │    ├── app/
 │    ├── components/
 │    ├── hooks/
 │    ├── lib/
 │    └── services/
 │
 └── worker/
      ├── jobs/
      ├── sync/
      └── api/
```

---

# 🚀 Local Development

Clone the repository:

```bash
git clone https://github.com/0x-prv/taktika.git
```

Install dependencies:

```bash
npm install
```

Run the development server:

```bash
npm run dev
```

Run the background worker:

```bash
npm run worker
```

---

# 🔑 Environment Variables

```env
NEXT_PUBLIC_SUPABASE_URL=

NEXT_PUBLIC_SUPABASE_ANON_KEY=

SUPABASE_SERVICE_ROLE_KEY=

OPENAI_API_KEY=

TXLINE_API_KEY=
```

---

# 🌍 Deployment

Frontend:

- Vercel

Backend:

- Supabase Edge Functions
- Background Worker

---

# 📈 Future Roadmap

- AI Live Commentary
- Tactical Heatmaps
- Momentum Prediction
- Personalized Fan Feed
- Fantasy Football Integration
- Push Notifications
- Multi-language Support

---

# 📸 Screenshots

## Dashboard Overview

![Dashboard](image-1.png)

*Real-time World Cup dashboard featuring live scores, AI tactical analysis, betting odds, fan sentiment, and match intelligence powered by TxLINE.*

# 👥 Team

Built for the **TxLINE World Cup Hackathon**.

---

# 📄 License

MIT License
