# WanderAI

WanderAI is an AI powered travel companion for planning a city trip from first idea to booked itinerary. It brings together taste profiling, conversational planning, interactive maps, curated places of interest, route building and booking flows in one polished Next.js application.

The project is designed to feel useful immediately. It can run with mock data and fallback responses, then scale into live AI, live maps, real place search and booking automation as keys and services are added.

## Highlights

1. Personalised onboarding that builds a taste profile for each traveller.
2. AI chat that can suggest stops, update the journey and respond with route context.
3. Interactive trip view with map, journey panel, place cards and booking actions.
4. Curated itinerary browsing for launch cities including Barcelona, Rome, Lisbon, Tokyo and New York.
5. Booking flow with traveller details, pricing, payment capture UI and confirmation states.
6. Optional live providers for Anthropic, OpenAI, Mapbox and Google Places.
7. Responsive desktop and mobile experience with Tailwind design tokens.

## Tech Stack

Next.js 14 with the App Router, React 18 and TypeScript power the application layer. Tailwind CSS handles the visual system, Zustand manages client state, Prisma provides database access and SQLite is used for local development.

Optional integrations include Anthropic Claude, OpenAI Responses API, Mapbox GL JS, Google Places and a booking worker webhook for controlled browser automation.

## Quick Start

```bash
npm install
npx prisma generate
npx prisma db push
npm run dev
```

Open `http://localhost:3000` in your browser.

## Environment

Create `.env.local` from `.env.example`, then add only the keys you need.

```env
DATABASE_URL="file:./dev.db"
ANTHROPIC_API_KEY=
OPENAI_API_KEY=
OPENAI_MODEL=your_model
NEXT_PUBLIC_MAPBOX_TOKEN=
GOOGLE_PLACES_API_KEY=
WANDERAI_BOOKING_AGENT_WEBHOOK_URL=
```

The app runs without API keys. Mock places, demo journeys and fallback AI responses are included so the full product flow can be explored locally.

## Provider Modes

WanderAI keeps planning behaviour separate from language generation. Local planner actions can update the journey and map, while the selected AI provider writes the conversational response.

Use Anthropic by default:

```env
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=your_key
```

Switch to OpenAI when required:

```env
AI_PROVIDER=openai
OPENAI_API_KEY=your_key
OPENAI_MODEL=your_model
```

More detail lives in the AI provider notes inside `docs`.

## Product Areas

1. `app/onboarding` contains the taste profile questionnaire and planning splash screen.
2. `app/dashboard` lists trips and entry points.
3. `app/trip/[tripId]` is the main workspace with map, journey, chat and place discovery.
4. `app/trip/[tripId]/discover` shows curated itineraries.
5. `app/trip/[tripId]/bookings` tracks booking activity.
6. `app/settings` holds preferences and future configuration surfaces.

## API Surface

1. `POST /api/chat` returns planner aware AI chat responses.
2. `POST /api/chat/message` supports message based chat interactions.
3. `GET /api/pois` returns places of interest.
4. `GET /api/pois/search` searches available places.
5. `POST /api/bookings` creates or simulates bookings.
6. `GET /api/itineraries` returns curated itinerary options.

## Project Structure

```text
wanderai
  app             Next.js pages, layouts and API routes
  components      Feature components and shared UI
  docs            Provider and booking worker notes
  lib             AI, booking, maps, database and place logic
  prisma          Database schema
  stores          Zustand stores
  types           Shared TypeScript types
```

## Useful Scripts

```bash
npm run dev
npm run build
npm run start
npm run db:generate
npm run db:push
npm run db:seed
```

## Booking Automation

The app includes a booking runtime and a contract for a separate browser worker. That worker can attempt venue forms, stop before payment, and return a confirmed booking, proof pending state or action required handoff.

See the booking worker contract inside `docs` for the webhook shape and safety rules.

## Roadmap

1. Connect live Google Places discovery for production search.
2. Add seeded demo trips for richer local testing.
3. Complete the browser worker path for live booking automation.
4. Expand provider controls for OpenAI agent experiments.
5. Add production authentication, persistence and deployment configuration.
