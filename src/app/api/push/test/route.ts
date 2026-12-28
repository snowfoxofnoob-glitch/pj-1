import { NextResponse } from "next/server";
import webpush from "web-push";

export async function POST(request: Request) {
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT || "mailto:admin@hydroflow.app";

  if (
    !publicKey ||
    !privateKey ||
    publicKey === "your-vapid-public-key" ||
    privateKey === "your-vapid-private-key"
  ) {
    return NextResponse.json(
      {
        sent: false,
        reason: "VAPID keys chưa được cấu hình trên server.",
      },
      { status: 200 }
    );
  }

  try {
    const { subscription } = await request.json();
    if (!subscription?.endpoint) {
      return NextResponse.json(
        { error: "Thiếu push subscription" },
        { status: 400 }
      );
    }

    webpush.setVapidDetails(subject, publicKey, privateKey);
    await webpush.sendNotification(
      subscription,
      JSON.stringify({
        title: "HydroFlow • Thông báo thử thành công 💧",
        body: "Tuyệt vời! Bạn sẽ nhận được nhắc nhở uống nước ngay cả khi đã đóng trình duyệt.",
        url: "/",
      })
    );

    return NextResponse.json({ sent: true });
  } catch (err) {
    return NextResponse.json(
      {
        sent: false,
        error: err instanceof Error ? err.message : "Không gửi được push",
      },
      { status: 500 }
    );
  }
}
