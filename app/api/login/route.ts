import { NextRequest, NextResponse } from "next/server";
import { loginDestination } from "@/app/lib/login";

export async function POST(request: NextRequest) {
  const destination = await loginDestination(await request.formData());
  return new NextResponse(null, {
    status: 303,
    headers: { Location: destination },
  });
}
