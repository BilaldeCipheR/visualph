import { NextRequest, NextResponse } from "next/server";

import { createSupabasePublicClient } from "@/lib/supabase/public";
import { parseProductSearchRequest } from "@/lib/search-request";

export const dynamic = "force-dynamic";

const NO_STORE_HEADERS = { "Cache-Control": "no-store" };

export async function GET(request: NextRequest) {
  const parsed = parseProductSearchRequest(
    request.nextUrl.searchParams.get("q"),
    request.nextUrl.searchParams.get("date")
  );

  if (!parsed.ok) {
    return NextResponse.json(
      { error: parsed.error },
      { status: 400, headers: NO_STORE_HEADERS }
    );
  }

  try {
    const supabase = createSupabasePublicClient();
    const { data, error } = await supabase.rpc("search_products", {
      p_query: parsed.query,
      p_selected_date: parsed.selectedDate,
      p_limit: 8
    });

    if (error) {
      throw error;
    }

    const results = ((data ?? []) as Record<string, unknown>[]).map((row) => {
      const topics = Array.isArray(row.topic_names)
        ? row.topic_names.map((topic) => String(topic))
        : [];

      return {
        id: String(row.id),
        name: String(row.name ?? "Untitled product"),
        tagline: String(row.tagline ?? ""),
        description: row.description ? String(row.description) : undefined,
        votes: Number(row.votes_count ?? 0),
        rank: Number(row.daily_rank ?? 0),
        category: topics[0] ?? "Uncategorized",
        topic: topics[1] ?? topics[0] ?? "General",
        launchedAt: String(row.launch_date ?? parsed.selectedDate),
        productHuntUrl: String(row.product_hunt_url ?? ""),
        websiteUrl: String(row.website_url ?? "")
      };
    });

    return NextResponse.json({ results }, { headers: NO_STORE_HEADERS });
  } catch (error) {
    console.error("Product search failed.", error);
    return NextResponse.json(
      { error: "Search is temporarily unavailable." },
      { status: 500, headers: NO_STORE_HEADERS }
    );
  }
}
