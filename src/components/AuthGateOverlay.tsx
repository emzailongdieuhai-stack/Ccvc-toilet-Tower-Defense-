import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Check, Cookie, Copy, ExternalLink, Loader2, RefreshCw, ShieldCheck } from 'lucide-react';
import firebaseConfig from '../../firebase-applet-config.json';

interface AuthGateOverlayProps {
  authReady: boolean;
  user: User | null;
  cookieAccepted: boolean;
  busy: boolean;
  error: string | null;
  onGoogleLoginAndAcceptCookies: () => void;
  onAcceptCookiesOnly: () => void;
  onSwitchAccount: () => void;
  onRetryCloudSync?: () => void;
}

export const AuthGateOverlay: React.FC<AuthGateOverlayProps> = ({
  authReady,
  user,
  cookieAccepted,
  busy,
  error,
  onGoogleLoginAndAcceptCookies,
  onAcceptCookiesOnly,
  onSwitchAccount,
  onRetryCloudSync,
}) => {
  const [cookieChecked, setCookieChecked] = useState(true);
  const [consentWarning, setConsentWarning] = useState<string | null>(null);
  const [copiedHost, setCopiedHost] = useState(false);

  if (!authReady) {
    return (
      <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
        <div className="flex items-center gap-3 rounded-2xl border border-sky-400/40 bg-slate-900/95 px-5 py-3.5 shadow-2xl">
          <Loader2 className="h-5 w-5 animate-spin text-sky-400" />
          <span className="text-sm font-bold text-white">
            Đang khôi phục phiên đăng nhập Google...
          </span>
        </div>
      </div>
    );
  }

  if (user && cookieAccepted && !error) {
    return null;
  }

  const isUnauthorizedDomain = Boolean(error && error.includes('unauthorized-domain'));
  const currentHost = typeof window !== 'undefined' ? window.location.hostname : '';

  const handleCopyHost = () => {
    if (!currentHost || !navigator.clipboard) return;
    void navigator.clipboard.writeText(currentHost).then(() => {
      setCopiedHost(true);
      window.setTimeout(() => setCopiedHost(false), 2000);
    });
  };

  const handlePrimaryClick = () => {
    if (!cookieChecked) {
      setConsentWarning('Vui lòng đồng ý Cookie để lưu phiên đăng nhập tự động cho các lần sau.');
      return;
    }
    setConsentWarning(null);
    if (user) {
      if (cookieAccepted && onRetryCloudSync) {
        onRetryCloudSync();
      } else {
        onAcceptCookiesOnly();
      }
    } else {
      onGoogleLoginAndAcceptCookies();
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/75 p-3 backdrop-blur-sm">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-sky-400/50 bg-slate-900/95 p-4 text-white shadow-2xl sm:p-5">
        <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
          <div>
            <h1 className="text-base font-black tracking-tight text-white sm:text-lg">
              Toilet Defense 3D
            </h1>
            <p className="text-[11px] font-semibold text-sky-300">
              Đăng nhập Google để lưu dữ liệu &amp; tự động vào game
            </p>
          </div>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-300">
            <ShieldCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="mt-3 space-y-2.5 text-xs text-slate-200">
          {user ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-emerald-400/40 bg-emerald-950/40 px-3 py-2">
              <div className="min-w-0">
                <div className="text-[11px] font-bold text-emerald-300">Đã xác nhận tài khoản Google</div>
                <div className="truncate text-xs font-extrabold text-white">
                  {user.displayName || user.email}
                </div>
                {user.email && (
                  <div className="truncate text-[10px] text-slate-300">{user.email}</div>
                )}
              </div>
              <button
                type="button"
                onClick={onSwitchAccount}
                className="shrink-0 rounded-lg border border-slate-600 bg-slate-800 px-2.5 py-1 text-[10px] font-bold text-slate-200 hover:bg-slate-700"
              >
                Đổi tài khoản
              </button>
            </div>
          ) : (
            <p className="leading-relaxed text-slate-300">
              Mỗi người chơi cần đăng nhập bằng <strong className="text-white">Google</strong> để đồng bộ Xu, Gems, Mảnh Ác Mộng, Kho Unit và Kỷ lục Wave theo tài khoản riêng.
            </p>
          )}

          {/* Cookie & Auto-Login Consent Box */}
          <label className="flex cursor-pointer items-start gap-2.5 rounded-xl border border-amber-400/40 bg-slate-950/80 p-2.5">
            <input
              type="checkbox"
              checked={cookieChecked}
              onChange={(e) => {
                setCookieChecked(e.target.checked);
                if (e.target.checked) setConsentWarning(null);
              }}
              className="mt-0.5 h-4 w-4 shrink-0 accent-emerald-400"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1.5 text-xs font-extrabold text-amber-300">
                <Cookie className="h-3.5 w-3.5 shrink-0" />
                <span>Chấp nhận Cookie &amp; Tự động đăng nhập</span>
              </div>
              <p className="mt-0.5 text-[11px] leading-snug text-slate-300">
                Cho phép lưu Cookie phiên Google để các lần truy cập sau bạn vào thẳng sảnh mà không cần đăng nhập lại.
              </p>
            </div>
          </label>

          {(consentWarning || error) && (
            <div className="space-y-1.5 rounded-xl border border-rose-500/60 bg-rose-500/15 px-3 py-2 text-[11px] font-bold text-rose-200">
              <div>{consentWarning || error}</div>
              {isUnauthorizedDomain && currentHost && (
                <div className="space-y-1.5 rounded-lg border border-amber-400/40 bg-slate-950/80 p-2 text-[10px] font-normal text-amber-200">
                  <div>
                    Tên miền website mới chưa được cho phép trong Firebase Auth. Hãy thêm domain bên dưới vào <strong>Authorized domains</strong>:
                  </div>
                  <div className="flex items-center justify-between gap-2">
                    <code className="truncate font-mono text-[10px] font-bold text-white">
                      {currentHost}
                    </code>
                    <button
                      type="button"
                      onClick={handleCopyHost}
                      className="flex shrink-0 items-center gap-1 rounded bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 hover:bg-amber-300"
                    >
                      <Copy className="h-3 w-3" />
                      {copiedHost ? 'Đã chép' : 'Chép'}
                    </button>
                  </div>
                  <a
                    href={`https://console.firebase.google.com/project/${firebaseConfig.projectId}/authentication/settings`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-bold text-sky-300 underline hover:text-sky-200"
                  >
                    <ExternalLink className="h-3 w-3" />
                    Mở Firebase Authorized domains
                  </a>
                </div>
              )}
            </div>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={handlePrimaryClick}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border-2 border-slate-950 bg-white px-4 py-2.5 text-sm font-black text-slate-900 shadow-lg transition hover:bg-slate-100 active:scale-[0.99] disabled:opacity-60"
          >
            {busy ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin text-sky-600" />
                <span>Đang kết nối Google...</span>
              </>
            ) : user ? (
              cookieAccepted ? (
                <>
                  <RefreshCw className="h-4 w-4 text-sky-600" />
                  <span>Thử Tải Lại Dữ Liệu Cloud</span>
                </>
              ) : (
                <>
                  <Check className="h-4 w-4 text-emerald-600" />
                  <span>Chấp nhận Cookie &amp; Vào Game</span>
                </>
              )
            ) : (
              <>
                <svg viewBox="0 0 24 24" className="h-4 w-4 shrink-0">
                  <path
                    fill="#EA4335"
                    d="M12 10.2v3.9h5.5c-.2 1.3-1.5 3.9-5.5 3.9-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 6.8 2.5 2.5 6.8 2.5 12s4.3 9.5 9.5 9.5c5.5 0 9.1-3.9 9.1-9.3 0-.6-.1-1.1-.2-1.6H12z"
                  />
                  <path
                    fill="#34A853"
                    d="M3.6 7.3l3.2 2.4C7.7 7.6 9.7 6.2 12 6.2c1.9 0 3.1.8 3.9 1.5l2.6-2.5C16.8 3.4 14.6 2.5 12 2.5 8.3 2.5 5.1 4.6 3.6 7.3z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M12 21.5c2.6 0 4.8-.9 6.4-2.4l-3-2.4c-.8.6-1.9 1-3.4 1-2.6 0-4.8-1.7-5.6-4.1l-3.2 2.5c1.5 3 4.7 5.4 8.8 5.4z"
                  />
                  <path
                    fill="#4285F4"
                    d="M21.1 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.5c-.3 1.3-1.1 2.4-2.1 3.1l3 2.4c1.8-1.7 2.7-4.2 2.7-7.8z"
                  />
                </svg>
                <span>Đồng ý Cookie &amp; Đăng nhập Google</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

