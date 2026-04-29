import { NextRequest, NextResponse } from "next/server";
import { searchPois } from "@/lib/pois/mock-data";
import { buildPlannerResult } from "@/lib/ai/planner";
import { generatePlannerNarration, getConfiguredAIProvider } from "@/lib/ai/provider";

export async function POST(req: NextRequest) {
  const { message, city, tasteProfile, journeys } = await req.json();
  const pois = searchPois(city);
  const planner = buildPlannerResult({
    city,
    message,
    pois,
    tasteProfile,
    journeys,
  });

  const aiReply = await generatePlannerNarration({
    message,
    systemCtx: {
      city,
      country: "",
      tasteProfile,
      journeys,
    },
    plannerSummary: planner.plannerSummary,
  });

  return NextResponse.json({
    provider: getConfiguredAIProvider(),
    reply: aiReply ?? planner.fallbackReply,
    agentTrace: planner.agentTrace,
    mapActions: planner.mapActions,
  });
}
