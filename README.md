
<div align="center">

# 🎬 CINEMA DIVE

### Discover Movies. Explore Stories. Understand Audiences.

**An AI-powered movie and TV discovery platform built for the ultimate cinematic experience.**

<p>
  <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" />
  <img src="https://img.shields.io/badge/Node.js-Backend-339933?style=for-the-badge&logo=nodedotjs&logoColor=white" />
  <img src="https://img.shields.io/badge/Express-4-000000?style=for-the-badge&logo=express&logoColor=white" />
  <img src="https://img.shields.io/badge/MongoDB-Database-47A248?style=for-the-badge&logo=mongodb&logoColor=white" />
</p>

<p>
  <img src="https://img.shields.io/badge/Vite-8-646CFF?style=for-the-badge&logo=vite&logoColor=white" />
  <img src="https://img.shields.io/badge/TMDB-API-01B4E4?style=for-the-badge&logo=themoviedatabase&logoColor=white" />
  <img src="https://img.shields.io/badge/Google-Gemini-8E75B2?style=for-the-badge&logo=google&logoColor=white" />
  <img src="https://img.shields.io/badge/Deployment-Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white" />
</p>

---

**Your next favourite movie is waiting to be discovered.**

[Features](#-features) •
[Technology](#-technology-stack) •
[Architecture](#-project-architecture) •
[Installation](#-getting-started) •
[API](#-api-overview) •
[Deployment](#-deployment)

</div>

---

## 🍿 About Cinema Dive

Cinema Dive is a modern, full-stack movie and television discovery platform that combines real-time entertainment data with AI-powered audience insights and intelligent recommendations.

Built using **React, Node.js, Express, MongoDB, TMDB API, and Google Gemini**, it goes beyond traditional movie browsing by helping users understand what audiences think, why a title is popular, and what they might enjoy watching next.

From discovering trending movies to exploring audience sentiment and chatting with an AI entertainment assistant, Cinema Dive brings the cinematic discovery experience into one platform.

## ✨ Features

### 🎥 Discover Movies & TV Shows

- Explore trending, popular, and top-rated movies and TV shows.
- Browse content by genre, release year, rating, and sorting options.
- Real-time entertainment information powered by TMDB.
- Responsive poster grids for mobile, tablet, and desktop.
- Discover similar movies and television series.

### 🔎 Smart Search

- Search movies and TV shows from a unified search interface.
- Debounced autocomplete suggestions.
- Dedicated search results page.
- Quick navigation to detailed media information.

### 🎞️ Detailed Movie & TV Experience

Explore everything about your favourite titles:

- Movie and TV show descriptions.
- Release dates, genres, ratings, and runtime.
- Embedded YouTube trailers.
- Cast and crew information.
- TV seasons and episode breakdowns.
- Similar and recommended titles.

### 🧠 AI-Powered Audience Insights

Understand the audience behind every story.

- Overall audience sentiment analysis.
- Positive, neutral, and negative review distribution.
- Frequently discussed themes and keywords.
- Reasons viewers love or dislike a title.
- Audience profile insights.
- Review-based analysis with metadata-based fallback.

### 💡 Explainable Recommendations

Discover what to watch next and understand why.

- Intelligent recommendation scoring.
- Genre similarity analysis.
- Rating and popularity-based signals.
- Human-readable recommendation explanations.
- Smart Picks integrated into movie and TV detail pages.

### 🤖 AI Entertainment Assistant

Meet your personal movie and television assistant.

- Ask questions about movies and TV shows.
- Compare different movies and series.
- Understand why a title is popular.
- Explore audience opinions and themes.
- Receive context-aware answers powered by Google Gemini.
- Source references and confidence indicators.
- Conversation history for authenticated users.
- Helpful and unhelpful response feedback.

**Bonus:** The assistant includes an NLP-based fallback when Gemini API credentials are unavailable.

### 👤 Authentication & Personal Collections

- Secure user registration and login.
- JWT-based authentication.
- Password hashing using bcrypt.
- Personal watchlists.
- Favourite movies and TV shows.
- Watchlist management:
  - 📌 Planned
  - ▶️ Watching
  - ✅ Completed
  - ❌ Dropped

### 🎨 Cinematic Design

- Deep obsidian cinematic background.
- Elegant crimson and gold accents.
- Playfair Display and Inter typography.
- Smooth animations and transitions.
- Responsive layouts.
- Minimal poster cards without rating overlays.
- Classic cinema-inspired visual experience.

### ⚡ Performance & Reliability

- TMDB API response caching.
- Static fallback content when TMDB is unavailable.
- Graceful database degradation.
- Serverless-compatible MongoDB connections.
- Express security middleware.
- Compressed API responses.

---


## 🛠️ Technology Stack

### Frontend

| Technology | Purpose |
|:---|:---|
| React 19 | User interface |
| Vite 8 | Development and build tooling |
| React Router v7 | Navigation |
| Axios | API communication |
| Tailwind CSS v4 | Styling utilities |
| Vanilla CSS | Custom styling |
| Framer Motion | Animations |
| Chart.js | Data visualization |
| react-chartjs-2 | React chart components |

### Backend

| Technology | Purpose |
|:---|:---|
| Node.js | Runtime environment |
| Express.js 4 | REST API |
| MongoDB | Database |
| Mongoose 9 | Database modeling |
| TMDB API | Entertainment data |
| JWT | Authentication |
| bcryptjs | Password security |
| Axios | External API requests |
| Helmet | Security headers |
| CORS | Cross-origin configuration |
| Compression | Response optimization |
| Sentiment | NLP sentiment analysis |
| Compromise | Text analysis |
| Google Gemini | Generative AI assistant |

### Deployment & Infrastructure

- **Vercel** — Frontend hosting and serverless API.
- **MongoDB Atlas** — Cloud database.
- **TMDB** — Movie and TV information.
- **Google Gemini** — AI-powered conversations.

---

## 🏗️ Project Architecture

```text
cinema-dive/
│
├── api/
│   └── index.js
│
├── backend/
│   ├── config/
│   │   └── database.js
│   │
│   ├── data/
│   │   └── staticFallback.js
│   │
│   ├── middleware/
│   │   └── auth.js
│   │
│   ├── models/
│   │   ├── User.js
│   │   ├── Watchlist.js
│   │   ├── Favorite.js
│   │   └── ChatHistory.js
│   │
│   ├── routes/
│   │   ├── auth.js
│   │   ├── movies.js
│   │   ├── tv.js
│   │   ├── search.js
│   │   ├── watchlist.js
│   │   ├── favorites.js
│   │   └── chat.js
│   │
│   ├── services/
│   │   ├── tmdbService.js
│   │   ├── nlpService.js
│   │   ├── aiInsightService.js
│   │   └── assistantService.js
│   │
│   ├── .env.example
│   ├── package.json
│   └── server.js
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── pages/
│   │   ├── services/
│   │   ├── App.jsx
│   │   ├── main.jsx
│   │   └── styles.css
│   │
│   ├── index.html
│   ├── package.json
│   └── vite.config.js
│
├── archive/
│   └── legacy_web_series_ai/
│
├── vercel.json
└── package.json
```

---

## ⚙️ Getting Started

### Prerequisites

Make sure you have:

- Node.js and npm installed.
- MongoDB or MongoDB Atlas account.
- TMDB API credentials.
- Google Gemini API key (optional).

### 1. Clone the Repository

```bash
git clone https://github.com/YOUR_USERNAME/cinema-dive.git

cd cinema-dive
```

### 2. Configure Environment Variables

Create a `.env` file inside the `backend/` directory.

```env
# Database
MONGODB_URI=your_mongodb_connection_string

# TMDB API
TMDB_API_READ_ACCESS_TOKEN=your_tmdb_read_access_token

# Authentication
JWT_SECRET=your_secure_random_secret

# Server
PORT=5000
NODE_ENV=development

# CORS
CORS_ORIGIN=http://localhost:3000,http://localhost:5173

# Google Gemini (Optional)
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=gemini-2.5-flash
```

**Never commit your actual `.env` file or expose your API credentials.**

### 3. Install Dependencies

Run from the project root:

```bash
npm run install-all
```

Alternatively:

```bash
npm --prefix backend install
npm --prefix frontend install
```

### 4. Start Development Servers

**Option A — Separate terminals**

Terminal 1:

```bash
cd backend
npm run dev
```

Terminal 2:

```bash
cd frontend
npm run dev
```

Open your browser:

```text
http://localhost:3000
```

**Option B — Root development command**

If configured in the root package:

```bash
npm run dev
```

---

## 🔌 API Overview

All backend endpoints are exposed under `/api`.

| Endpoint | Description |
|:---|:---|
| `/api/health` | Backend health status |
| `/api/auth/register` | User registration |
| `/api/auth/login` | User login |
| `/api/auth/me` | Current authenticated user |
| `/api/movies/trending` | Trending movies |
| `/api/movies/popular` | Popular movies |
| `/api/movies/top-rated` | Top-rated movies |
| `/api/movies/:id` | Movie details |
| `/api/movies/:id/insights` | Movie audience insights |
| `/api/movies/:id/recommendations` | Movie recommendations |
| `/api/tv/trending` | Trending TV shows |
| `/api/tv/popular` | Popular TV shows |
| `/api/tv/top-rated` | Top-rated TV shows |
| `/api/tv/:id` | TV show details |
| `/api/tv/:id/insights` | TV audience insights |
| `/api/tv/:id/recommendations` | TV recommendations |
| `/api/search/multi` | Multi-search |
| `/api/watchlist` | Personal watchlist |
| `/api/favorites` | Favourite collection |
| `/api/chat` | AI assistant |
| `/api/chat/history` | Chat history |
| `/api/chat/health` | Assistant health status |

*Protected endpoints require authentication. Refer to the backend route files for supported HTTP methods and request formats.*

---

## ☁️ Deployment

Cinema Dive supports a single-project Vercel deployment.

### Vercel Setup

1. Push the project to GitHub.
2. Import the repository into Vercel.
3. Set the Root Directory to `./` (repository root).
4. Select the `Other` framework preset if required by your configuration.
5. Keep the existing `vercel.json` configuration.
6. Configure the environment variables.

### Required Environment Variables

| Variable | Required |
|:---|:---:|
| `MONGODB_URI` | Yes |
| `TMDB_API_READ_ACCESS_TOKEN` | Yes |
| `JWT_SECRET` | Yes |
| `GEMINI_API_KEY` | Optional |
| `GEMINI_MODEL` | Optional |
| `CORS_ORIGIN` | Optional |

Configure MongoDB Atlas Network Access to allow your deployment to connect.

### Verify Deployment

After deployment, visit:

```text
https://your-domain.vercel.app/api/health
```

Then open:

```text
https://your-domain.vercel.app/
```

---

## 🧠 How the AI Features Work

### Audience Insights

```text
       TMDB Reviews
             |
             v
       NLP Analysis
             |
             v
    Sentiment & Themes
             |
             v
     AI Insight Service
             |
             v
      Audience Insights
```

### AI Assistant

```text
       User Question
             |
             v
     Title & Intent Extraction
             |
             v
    TMDB Metadata & Reviews
             |
             v
       Context Preparation
             |
             v
       Google Gemini API
             |
             v
    Answer + Sources + Confidence
```

The assistant can also use structured NLP-based responses when Gemini is not configured.

---

## 🔒 Security

- bcrypt password hashing.
- JWT authentication.
- Protected API routes.
- Helmet security headers.
- Configurable CORS.
- Environment-based secret management.
- Reusable MongoDB connections for serverless environments.

---

## 🗺️ Future Improvements

- Personalized recommendations based on user preferences.
- More advanced audience sentiment analysis.
- Expanded AI movie comparisons.
- Streaming availability information.
- More comprehensive automated testing.
- Performance monitoring and analytics.

---

## 🙏 Acknowledgements

Special thanks to the tools and platforms that make Cinema Dive possible:

- [TMDB](https://www.themoviedb.org/) — Movie and TV metadata.
- [Google Gemini](https://ai.google.dev/) — Generative AI.
- [React](https://react.dev/) — Frontend framework.
- [MongoDB](https://www.mongodb.com/) — Database.
- [Vercel](https://vercel.com/) — Deployment platform.

This product uses the TMDB API but is not endorsed or certified by TMDB.

---

## 📄 License

This project is currently a personal development project. An appropriate license should be added before redistribution or reuse is permitted.

---

<div align="center">

### 🎬 CINEMA DIVE

**More than discovering what to watch. Understanding why it matters.**

⭐ If you like this project, consider giving it a star!

Made with ❤️ and a passion for cinema.

</div>
