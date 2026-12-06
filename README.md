# Recall — GK & Vocabulary Flashcards

A spaced-repetition flashcard and quiz app for General Knowledge and Vocabulary, built for competitive-exam revision. Runs entirely in the browser — no backend, no build step, no sign-in.

## Features

- **Review** — spaced-repetition flashcards (Leitner-style boxes) with a 0/1/3/7/14-day interval schedule. Mark cards "Again", "Good", or "Easy" to reschedule them.
- **Quiz** — multiple-choice quizzes drawn from the deck, with running score.
- **Browse** — search and skim the full deck by category, star cards to flag them, add or delete your own custom cards.
- **Stats** — daily activity heatmap, accuracy trend, per-category mastery breakdown, and quiz accuracy.
- **Settings** — switch Dark/Light theme, set a daily review goal, export/import your progress as a JSON backup, or reset everything.
- **Streak tracking** and a daily goal counter to encourage consistent review.

70 built-in cards across **Polity, Geography, History, Science, Static GK, and Vocabulary**, plus any custom cards you add.

## Data & privacy

Everything is stored locally in the browser via `localStorage` (key `recall_state_v2`). Nothing is sent to a server. Use **Settings → Export backup** before clearing browser data or switching devices, and **Import backup** to restore it.

## Running it

This is a static site — any static file server works.

```powershell
npx serve . -l 4199
```

Then open `http://localhost:4199`. Or just open `index.html` directly in a browser (some features relying on `localStorage` work fine from a `file://` URL too).

## Project structure

| File | Purpose |
|---|---|
| `index.html` | Page shell, fonts, favicon |
| `style.css` | All styling (black/white theme, light/dark variants) |
| `data.js` | Static flashcard deck (`DECK`) |
| `store.js` | Persistence layer — localStorage, scheduling, streaks, import/export |
| `app.js` | UI rendering and view logic (Home, Review, Quiz, Browse, Stats, Settings) |

## Tech

Vanilla JavaScript, no framework, no dependencies, no build step.
