import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { getOpenSlots } from "@/lib/slots";
import { fmt, isISODate } from "@/lib/time";

export async function GET(request: NextRequest) {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in first" }, { status: 401 });

  const doctorId = request.nextUrl.searchParams.get("doctorId") ?? "";
  const date = request.nextUrl.searchParams.get("date") ?? "";
  if (!doctorId || !isISODate(date)) return NextResponse.json({ error: "doctorId and date are required" }, { status: 400 });

  const { slots } = await getOpenSlots(doctorId, date);
  return NextResponse.json({ slots: slots.map((s) => ({ iso: s.toISOString(), label: fmt.time(s) })) });
}
