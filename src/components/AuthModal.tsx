"use client";

import { useState } from "react";
import { Cloud, CloudOff, LogOut, Mail, Lock, X } from "lucide-react";
import {
  getSupabaseBrowserClient,
  isSupabaseConfigured,
} from "@/lib/supabase/client";

interface AuthModalProps {
  userEmail: string | null;
  onAuthChanged: () => Promise<void>;
  onClose: () => void;
}

export function AuthModal({
  userEmail,
  onAuthChanged,
  onClose,
}: AuthModalProps) {
  const configured = isSupabaseConfigured();
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      if (mode === "signin") {
        const { error: err } = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (err) throw err;
        await onAuthChanged();
        onClose();
      } else {
        const { error: err } = await supabase.auth.signUp({
          email,
          password,
        });
        if (err) throw err;
        setMessage(
          "Đăng ký thành công! Nếu Supabase bật xác thực email, hãy kiểm tra hộp thư hoặc đăng nhập ngay."
        );
        await onAuthChanged();
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Không thể đăng nhập lúc này."
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    setLoading(true);
    await supabase.auth.signOut();
    await onAuthChanged();
    setLoading(false);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl ring-1 ring-sky-100">
        <div className="mb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {configured ? (
              <Cloud className="h-5 w-5 text-sky-600" />
            ) : (
              <CloudOff className="h-5 w-5 text-amber-500" />
            )}
            <h2 className="text-lg font-bold text-slate-900">
              Đồng bộ tài khoản Cloud
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {!configured ? (
          <div className="space-y-3 text-sm text-slate-600">
            <div className="rounded-2xl bg-amber-50 p-4 text-xs leading-relaxed text-amber-900 ring-1 ring-amber-200">
              <p className="font-semibold">Đang chạy ở chế độ dùng thử (Guest Mode)</p>
              <p className="mt-1">
                Ứng dụng đang lưu toàn bộ dữ liệu trực tiếp trên trình duyệt của
                bạn. Để đồng bộ giữa máy tính và điện thoại qua Supabase:
              </p>
              <ol className="mt-2 list-decimal space-y-1 pl-4">
                <li>
                  Tạo project miễn phí tại{" "}
                  <span className="font-semibold">supabase.com</span>.
                </li>
                <li>
                  Chạy file <code className="rounded bg-amber-100 px-1">supabase/schema.sql</code> trong SQL Editor.
                </li>
                <li>
                  Điền <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_URL</code> và{" "}
                  <code className="rounded bg-amber-100 px-1">NEXT_PUBLIC_SUPABASE_ANON_KEY</code> vào{" "}
                  <code className="rounded bg-amber-100 px-1">.env.local</code>.
                </li>
              </ol>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700"
            >
              Tiếp tục dùng Local
            </button>
          </div>
        ) : userEmail ? (
          <div className="space-y-4">
            <div className="rounded-2xl bg-emerald-50 p-4 text-sm text-emerald-900 ring-1 ring-emerald-200">
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700">
                Đang đồng bộ Cloud
              </p>
              <p className="mt-1 font-semibold">{userEmail}</p>
              <p className="mt-1 text-xs text-emerald-700/90">
                Mọi lần uống nước và cài đặt của bạn đang được tự động đồng bộ
                giữa các thiết bị.
              </p>
            </div>
            <button
              type="button"
              disabled={loading}
              onClick={handleSignOut}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 py-2.5 text-sm font-semibold text-rose-600 hover:bg-rose-100"
            >
              <LogOut className="h-4 w-4" />
              Đăng xuất (quay về chế độ Local)
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <p className="text-xs text-slate-500">
              Đăng nhập bằng Email để đồng bộ lịch sử uống nước, streak và Web
              Push giữa máy tính & điện thoại.
            </p>

            <div className="flex rounded-xl bg-slate-100 p-1 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMode("signin")}
                className={`flex-1 rounded-lg py-1.5 transition ${
                  mode === "signin"
                    ? "bg-white text-sky-700 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Đăng nhập
              </button>
              <button
                type="button"
                onClick={() => setMode("signup")}
                className={`flex-1 rounded-lg py-1.5 transition ${
                  mode === "signup"
                    ? "bg-white text-sky-700 shadow-xs"
                    : "text-slate-500"
                }`}
              >
                Tạo tài khoản
              </button>
            </div>

            <div className="space-y-3">
              <div className="relative">
                <Mail className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email của bạn"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-3.5 pl-10 text-sm focus:border-sky-400 focus:outline-none"
                />
              </div>
              <div className="relative">
                <Lock className="pointer-events-none absolute top-3 left-3.5 h-4 w-4 text-slate-400" />
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mật khẩu (tối thiểu 6 ký tự)"
                  className="w-full rounded-xl border border-slate-200 py-2.5 pr-3.5 pl-10 text-sm focus:border-sky-400 focus:outline-none"
                />
              </div>
            </div>

            {error && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs text-rose-600">
                {error}
              </p>
            )}
            {message && (
              <p className="rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-700">
                {message}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-sky-600 py-2.5 text-sm font-semibold text-white hover:bg-sky-700 disabled:opacity-50"
            >
              {loading
                ? "Đang xử lý..."
                : mode === "signin"
                ? "Đăng nhập & Đồng bộ"
                : "Đăng ký tài khoản"}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
