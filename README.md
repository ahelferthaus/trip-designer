# VYBR Travel

AI-powered travel companion. Plan trips with AI, vote with your group, track your journey, capture photos, create movies, send postcards, and export photo books.

**Live at [vybrtravel.com](https://vybrtravel.com)**

---

## What VYBR Does

### Pre-Trip: AI-Powered Planning
- **8-step intake wizard** — Destination, dates, group, transport mode, budget, vibes, dietary/mobility notes, review
- **Multi-model itinerary generation** — OpenAI primary, Anthropic and Gemini fallback. Model IDs are server-configurable. 3 slots/day (morning, afternoon, evening), 2 options each
- **12 travel themes** — Soccer, skiing, food & wine, art, history, beach, hiking, nightlife, wellness, photography, college tours, general
- **Transport mode planning** — Flight, train, car, bus, or mixed baked into the AI prompt
- **Travel DNA** — After 3+ trips, analyzes your patterns (vibes, budget, transport) and pre-fills defaults
- **42 pre-built trips** in the database ready to browse and customize
- **126 seed trip definitions** across 8 categories (Europe, US Weekends, Ski, Soccer, Family, College, Budget, Luxury)
- **AI refinement** — Natural language instructions ("make day 2 more relaxed", "add more food options")

### During-Trip: Collaboration & Capture
- **Real-time group collaboration** — Share invite link, everyone votes on activities via Supabase Realtime
- **Write-in options** — Add your own activity ideas, visible to all members
- **Activity booking** — Mark activities as confirmed/booked
- **Per-activity photos** — Upload photos at each stop with client-side resize
- **Memorable moments** — Each group member shares their trip highlight

### After-Trip: Create & Share
- **Photo books** — Auto-generated 20+ page books, 2 templates, and PDF export. Physical ordering remains launch-gated pending checkout safeguards
- **Trip movies** — Browser-native video generation with Ken Burns effect, 9:16 vertical format
- **Postcards** — 3 templates with email and SMS sharing. Physical mail remains launch-gated pending checkout safeguards
- **VYBR Unpacked** — Year-in-review stats page (trips, days, destinations, vibes)

### Social
- **User profiles** — Display name, avatar (initials/emoji/upload), bio, public/private
- **Follow system** — Instagram-style with pending requests for private accounts
- **Activity feed** — See friends' published trips, comments, likes, clones
- **Threaded comments** and likes on public trips
- **Trip publishing** — Share trips on the Explore page with tags, descriptions

### Maps
- **3D globe hero** — Mapbox globe projection with cinematic fly-to animation
- **Satellite itinerary map** — Route lines, day-colored numbered markers, popups
- **Destination photos** — 70+ location-specific Unsplash photos for trip hero banners
- **Map provider abstraction** — Swap between Mapbox, MapTiler, or Google via env var

### Experience
- **11 visual themes** — VYBR Space (dark) + iOS Default + 9 Wes Anderson film palettes
- **Animated space background** — Twinkling stars, shooting stars, comets
- **Gamification** — XP, 8 badges, streaks, daily rewards (opt-in)
- **Lodging deep links** — Airbnb, VRBO, Hotels.com, Expedia with pre-filled dates
- **Activity links** — Wikipedia, Google Maps, Viator, Booking.com

---

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19 + TypeScript 5.9, Vite 8, Tailwind CSS 4 |
| State | React Context (forms, auth, theme) + Zustand (gamification) |
| Backend | Supabase (Postgres, Auth, Realtime, Storage, Edge Functions) |
| AI | OpenAI GPT-6.2 Sol, Claude Sonnet 5, Gemini 3.8 Flash (server-side defaults) |
| Maps | Mapbox GL JS 3.20 (3D globe, satellite, outdoor) |
| Video | Canvas API + MediaRecorder (zero dependencies) |
| PDF | jsPDF + html2canvas |
| Print | PDF export; Lulu and Thanks.io server integrations behind a launch gate |
| Hosting | Vercel (Functions + CDN) + Cloudflare (WAF, SSL) |

---

## Database Schema (18 tables)

| Table | Purpose |
|-------|---------|
| `trips` | Trip data, JSONB itinerary + form, publishing, search vector |
| `trip_members` | Users who joined a trip |
| `slot_selections` | Per-user activity votes |
| `trip_custom_options` | Write-in activities |
| `trip_moments` | Memorable moments per member |
| `trip_booked_slots` | Confirmed activities |
| `trip_photos` | Per-activity photos |
| `trip_reviews` | Star ratings + reviews |
| `trip_comments` | Threaded comments |
| `trip_likes` | Like/heart on trips |
| `user_profiles` | Profile, avatar, bio, gamification JSONB |
| `travel_partners` | Saved travel companions |
| `partner_groups` | Named groups of partners |
| `user_follows` | Follow relationships (pending/accepted) |
| `activity_feed` | Denormalized feed items |
| `trip_invitations` | Email invite tokens |
| `photo_books` | Photo book drafts + orders |
| `postcards` | Postcard history + delivery |

---

## Getting Started

```bash
git clone https://github.com/ahelferthaus/trip-designer.git
cd trip-designer
npm install
```

Create `.env`:

```env
# Client-safe (public by design — these are embedded in the JS bundle)
VITE_SUPABASE_URL=https://your-project.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key     # Protected by RLS
VITE_MAPBOX_TOKEN=pk.eyJ1...             # Add domain restriction in Mapbox dashboard
VITE_MAP_PROVIDER=mapbox                 # Optional: mapbox | maptiler | google

# Server-side ONLY — never add a VITE_ prefix to any of these.
# Vite bakes all VITE_* vars into the public bundle (see SECURITY_TODO.md).
# Set in Vercel env vars; used by /api/generate and /api/refine.
OPENAI_API_KEY=sk-...
ANTHROPIC_API_KEY=sk-ant-...             # Fallback
GEMINI_API_KEY=AIza...                   # Fallback

# Server-side copies used to verify signed-in users before paid API calls.
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key
APP_ORIGIN=https://vybrtravel.com
```

See `.env.example` for the full list including print-provider keys.

```bash
npm run dev    # Local development
npm run build  # Production build
```

---

## Deploy

Push to `main` → Vercel auto-deploys. Configure the server variables in `.env.example`. Paid AI and print endpoints require a valid Supabase session. Keep all provider credentials server-side.

---

## Documentation

- **[PRODUCT_AUDIT.md](./PRODUCT_AUDIT.md)** — Complete feature map, tech stack details, competitive analysis vs Polarsteps, strategic roadmap
- **[CLAUDE.md](./CLAUDE.md)** — AI coding instructions and conventions

---

## License

MIT
