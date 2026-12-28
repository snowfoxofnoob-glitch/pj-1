import { NextResponse } from "next/server";
import webpush from "web-push";
import { getSupabaseAdminClient } from "@/lib/supabase/admin";

function isWithinLocalWindow(
  wakeTime: string,
  sleepTime: string,
  offsetMin: number,
  nowUtc: Date
): { inWindow: boolean; localDate: string } {
  const localMs = nowUtc.getTime() + offsetMin * 60 * 1000;
  const local = new Date(localMs);
  const currentMin = local.getUTCHours() * 60 + local.getUTCMinutes();
  const [wH, wM] = wakeTime.split(":").map(Number);
  const [sH, sM] = sleepTime.split(":").map(Number);
  const wakeMin = (wH || 7) * 60 + (wM || 0);
  const sleepMin = (sH || 22) * 60 + (sM || 30);

  const inWindow =
    wakeMin <= sleepMin
      ? currentMin >= wakeMin && currentMin <= sleepMin
      : currentMin >= wakeMin || currentMin <= sleepMin;

  const year = local.getUTCFullYear();
  const month = String(local.getUTCMonth() + 1).padStart(2, "0");
  const day = String(local.getUTCDate()).padStart(2, "0");

  return { inWindow, localDate: `${year}-${month}-${day}` };
}

export async function GET(request: Request) {
  const cronSecret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization");
  if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = getSupabaseAdminClient();
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@hydroflow.app";

  if (!supabase || !publicKey || !privateKey) {
    return NextResponse.json({
      ok: false,
      message: "Thiếu cấu hình Supabase Admin hoặc VAPID keys.",
    });
  }

  webpush.setVapidDetails(subject, publicKey, privateKey);

  const now = new Date();
  const { data: profiles, error } = await supabase
    .from("user_profiles")
    .select("*")
    .eq("reminder_enabled", true);

  if (error || !profiles) {
    return NextResponse.json(
      { ok: false, error: error?.message ?? "Không tải được profiles" },
      { status: 500 }
    );
  }

  let notifiedUsers = 0;
  let sentNotifications = 0;

  for (const profile of profiles) {
    const { inWindow, localDate } = isWithinLocalWindow(
      profile.wake_time,
      profile.sleep_time,
      profile.timezone_offset_min ?? 420,
      now
    );

    if (!inWindow) continue;

    // Kiểm tra đã đủ mục tiêu hôm nay chưa
    const { data: todayLogs } = await supabase
      .from("water_logs")
      .select("effective_ml, logged_at")
      .eq("user_id", profile.id)
      .eq("local_date", localDate)
      .order("logged_at", { ascending: false });

    const totalToday = (todayLogs ?? []).reduce(
      (sum, row) => sum + (row.effective_ml || 0),
      0
    );
    const activeBoost =
      profile.boost_date === localDate ? profile.boost_ml || 0 : 0;
    const goalMl = (profile.daily_goal_ml || 2000) + activeBoost;

    if (totalToday >= goalMl) continue;

    // Kiểm tra khoảng cách kể từ lần uống gần nhất & lần nhắc gần nhất
    const intervalMs = (profile.reminder_interval_min || 60) * 60 * 1000;
    const lastLoggedAt = todayLogs?.[0]?.logged_at
      ? new Date(todayLogs[0].logged_at).getTime()
      : 0;
    const lastRemindedAt = profile.last_reminded_at
      ? new Date(profile.last_reminded_at).getTime()
      : 0;
    const latestActivity = Math.max(lastLoggedAt, lastRemindedAt);

    if (latestActivity > 0 && now.getTime() - latestActivity < intervalMs) {
      continue;
    }

    const { data: subs } = await supabase
      .from("push_subscriptions")
      .select("*")
      .eq("user_id", profile.id);

    if (!subs || subs.length === 0) continue;

    const remaining = Math.max(0, goalMl - totalToday);
    const payload = JSON.stringify({
      title: "HydroFlow • Đến giờ uống nước rồi! 💧",
      body: `Bạn đã uống ${totalToday.toLocaleString("vi-VN")}/${goalMl.toLocaleString("vi-VN")} ml hôm nay (còn ${remaining.toLocaleString("vi-VN")} ml).`,
      url: "/",
    });

    let userSent = false;
    for (const sub of subs) {
      try {
        await webpush.sendNotification(
          {
            endpoint: sub.endpoint,
            keys: { p256dh: sub.p256dh, auth: sub.auth },
          },
          payload
        );
        sentNotifications++;
        userSent = true;
      } catch (pushErr: unknown) {
        const statusCode =
          typeof pushErr === "object" && pushErr !== null && "statusCode" in pushErr
            ? (pushErr as { statusCode?: number }).statusCode
            : undefined;
        if (statusCode === 404 || statusCode === 410) {
          await supabase.from("push_subscriptions").delete().eq("id", sub.id);
        }
      }
    }

    if (userSent) {
      notifiedUsers++;
      await supabase
        .from("user_profiles")
        .update({ last_reminded_at: now.toISOString() })
        .eq("id", profile.id);
    }
  }

  return NextResponse.json({
    ok: true,
    checkedProfiles: profiles.length,
    notifiedUsers,
    sentNotifications,
  });
}
