import { NextRequest, NextResponse } from "next/server";
import { searchPois } from "@/lib/pois/mock-data";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const city = searchParams.get("city") || "Barcelona";
  const query = searchParams.get("query") || undefined;
  const category = searchParams.get("category") || undefined;
  const results = searchPois(city, query, category);
  return NextResponse.json({ results });
}
