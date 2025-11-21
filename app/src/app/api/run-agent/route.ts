import { NextResponse } from "next/server";

import { runAgent } from "@/lib/agent";

export async function GET() {
  try {
    const report = await runAgent();
    return NextResponse.json(report, {
      headers: {
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Unexpected agent failure";
    return NextResponse.json(
      {
        error: message,
      },
      { status: 500 },
    );
  }
}
