src/ui (React) -> src/db/repo (guest IndexedDB or Supabase). src/latex and src/recommend are pure functions.
No router, so static hosting needs no rewrites. Ranking: 0.45 skill coverage + 0.35 TF-IDF cosine + 0.20 role words in title/category.
The score is relevance only, not a hiring or ATS score.
