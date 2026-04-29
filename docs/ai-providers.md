# AI Provider Setup

WanderAI now separates:

- `planner actions`: local route / highlight / journey updates
- `language provider`: the model that writes the reply text

That means the map and journey can still update even if you swap providers later.

## Default behavior

- Default provider: `anthropic`
- Current live planner actions still come from the app itself
- Claude or OpenAI only generate the narrative response around that plan

## Environment variables

```bash
AI_PROVIDER=anthropic
ANTHROPIC_API_KEY=...

# Optional OpenAI switch
OPENAI_API_KEY=...
OPENAI_MODEL=...

# Future agent scaffolding only
OPENAI_AGENT_ENABLED=false
```

## Switching to OpenAI later

1. Set `AI_PROVIDER=openai`
2. Add `OPENAI_API_KEY`
3. Add `OPENAI_MODEL`

The app already includes an OpenAI Responses API client in `lib/ai/provider.ts`.

## Future agent setup

There is no live booking agent yet.

Scaffolding lives in:

- `lib/ai/agents-setup.ts`
- `lib/bookings/automation.ts`

This is only a blueprint for future work like automated bookings and retry logic.

## Booking agent policy

The app now separates booking behavior into two paths:

- `agent-managed`: restaurants, cafes, nightlife, or any stop that does not usually need upfront payment
- `user-payment-required`: museums, sights, or any stop that usually needs a partner-site checkout

That means future agents should:

1. Attempt direct automation for `agent-managed` stops
2. Save a handoff link instead of trying to complete payment for `user-payment-required` stops
3. Return the user to WanderAI with the saved link attached to the booking record

## OpenAI agent toggle later

When you want to start testing the OpenAI agent path, keep Claude as the default planner/narration provider unless you intentionally switch it:

```bash
AI_PROVIDER=anthropic
OPENAI_API_KEY=...
OPENAI_MODEL=your-openai-model
OPENAI_AGENT_ENABLED=true
```

The current code reads those flags, but the actual browser/automation agent is still future work.
