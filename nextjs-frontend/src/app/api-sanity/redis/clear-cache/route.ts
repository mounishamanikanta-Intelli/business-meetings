import { NextRequest, NextResponse } from "next/server";
import { clearSiteSettingsCacheForRedis } from "../../../getSiteSettings";

export async function POST(request: NextRequest) {
  try {
    console.log("🔥 Redis Cache Clear Requested");
    await clearSiteSettingsCacheForRedis();
    return NextResponse.json(
      {
        success: true,
        message: "Redis Cache Cleared",
      },
      {
        status: 200,
      }
    );
  } catch (error) {
    console.error(
      "❌ Redis Cache Clear Error",
      error
    );
    return NextResponse.json(
      {
        success: false,
        message: "Redis Cache Clear Failed",
      },
      {
        status: 500,
      }
    );
  }
}