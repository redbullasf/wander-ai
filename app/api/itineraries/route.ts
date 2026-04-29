import { NextRequest, NextResponse } from "next/server";
import { MOCK_ITINERARIES } from "@/lib/pois/mock-data";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city");
  const results = city ? MOCK_ITINERARIES.filter((i) => i.city === city) : MOCK_ITINERARIES;
  return NextResponse.json({ itineraries: results });
}
