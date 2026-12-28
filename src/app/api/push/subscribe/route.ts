import { NextResponse } from "next/server";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

export async function POST(request: Request) {
  try {
    const { userId, subscription, userAgent } = await request.json();

    if (!subscription?.endpoint || !subscription?.keys?.p256dh || !subscription?.keys?.auth) {
      return NextResponse.json(
        { error: "Subscription không hợp lệ" },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdminClient();
    if (!supabase || !userId) {
      return NextResponse.json({
        saved: false,
        mode: "local",
        message: "Chưa cấu hình Supabase Admin key — subscription chỉ lưu cục bộ.",
      });
    }

    const { error } = await supabase.from("push_subscriptions").upsert(
      {
        user_id: userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        user_agent: userAgent ?? null,
      },
      { onConflict: "endpoint" }
    );

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ saved: true });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Lỗi máy chủ" },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { endpoint } = await request.json();
    const supabase = getSupabaseAdminClient();
    if (supabase && endpoint) {
      await supabase.from("push_subscriptions").delete().eq("endpoint", endpoint);
    }
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ deleted: false }, { status: 400 });
  }
}
