"use client";

import {useEffect, useState} from "react";
import {useSearchParams} from "next/navigation";
import {authClient} from "@/lib/auth-client";

/**
 * /consent/page.tsx
 *
 * OAuth Consent Screen — hiện thị khi agent xin quyền truy cập.
 *
 * Flow theo docs better-auth:
 * 1. better-auth redirect đến /consent với params: client_id, scope, oauth_query
 * 2. oauthProviderClient() tự động inject oauth_query từ window.location.search
 *    vào mỗi request gửi lên better-auth
 * 3. Gọi authClient.oauth2.consent({ accept }) — không cần truyền oauth_query thủ công
 * 4. Server trả về { redirectURI } → window.location.href để redirect về VS Code
 */

interface ConsentInfo {
    clientId: string;
    clientName: string;
    scopes: string[];
}

const SCOPE_DESCRIPTIONS: Record<string, string> = {
    openid: "Xác thực danh tính của bạn",
    profile: "Đọc thông tin hồ sơ (tên, ảnh đại diện)",
    email: "Đọc địa chỉ email",
    offline_access: "Giữ quyền truy cập khi bạn không online (refresh token)",
    "read:workflows": "Đọc danh sách workflows của bạn",
    "write:workflows": "Tạo và chỉnh sửa workflows",
    "read:nodes": "Đọc nodes trong workflow",
    "write:nodes": "Tạo và xoá nodes",
};

export default function ConsentPage() {
    const searchParams = useSearchParams();
    const [consentInfo, setConsentInfo] = useState<ConsentInfo | null>(null);
    const [loading, setLoading] = useState(true);
    const [submitting, setSubmitting] = useState(false);
    const [error, setError] = useState<string | null>(null);

    useEffect(() => {
        const clientId = searchParams.get("client_id") ?? "";
        const scopeStr = searchParams.get("scope") ?? "";
        const clientName = searchParams.get("client_name") ?? clientId;

        // Debug: log URL params để kiểm tra oauth_query có được truyền không
        if (process.env.NODE_ENV === "development") {
            console.log("[Consent] URL params:", {
                client_id: clientId,
                scope: scopeStr,
                client_name: clientName,
                has_oauth_query: !!searchParams.get("oauth_query"),
                oauth_query_preview: searchParams.get("oauth_query")?.slice(0, 50),
            });
        }

        setConsentInfo({
            clientId,
            clientName: clientName || "Unknown Application",
            scopes: scopeStr ? scopeStr.split(" ").filter(Boolean) : [],
        });
        setLoading(false);
    }, [searchParams]);

    const handleConsent = async (accept: boolean) => {
        if (submitting) return;
        setSubmitting(true);
        setError(null);

        try {
            // oauthProviderClient() tự inject oauth_query từ window.location.search
            // Chỉ cần gọi với accept — không cần thêm gì khác
            const result = await authClient.oauth2.consent({accept});

            if (process.env.NODE_ENV === "development") {
                console.log("[Consent] Result:", result);
            }

            if (result.error) {
                setError(result.error.message ?? "Đã có lỗi xảy ra");
                setSubmitting(false);
                return;
            }

            // Server trả về redirectURI để chuyển VS Code/Cursor về
            const data = result.data as {redirectURI?: string} | null;
            const redirectURI = data?.redirectURI;

            if (process.env.NODE_ENV === "development") {
                console.log("[Consent] RedirectURI:", redirectURI);
            }

            if (redirectURI) {
                // Dùng window.location.href — KHÔNG dùng router.push
                // VS Code dùng URL scheme vscode://... không thể handle bởi Next.js router
                window.location.href = redirectURI;
            } else {
                setError("Server không trả về redirect URI. Kiểm tra server logs.");
                setSubmitting(false);
            }
        } catch (err: unknown) {
            console.error("[Consent] Error:", err);
            const message = err instanceof Error ? err.message : "Đã có lỗi không xác định";
            setError(message);
            setSubmitting(false);
        }
    };

    if (loading || !consentInfo) {
        return (
            <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-primary border-t-transparent"/>
            </div>
        );
    }

    return (
        <div className="flex min-h-screen items-center justify-center bg-background p-4">
            <div className="w-full max-w-md rounded-2xl border border-border bg-card p-8 shadow-xl">
                {/* Header */}
                <div className="mb-6 text-center">
                    <div
                        className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-primary/10">
                        <svg className="h-8 w-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
                                  d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/>
                        </svg>
                    </div>
                    <h1 className="text-2xl font-bold text-foreground">Cấp quyền truy cập</h1>
                    <p className="mt-2 text-sm text-muted-foreground">
                        <span className="font-semibold text-foreground">{consentInfo.clientName || consentInfo.clientId}</span>
                        {" "}muốn truy cập tài khoản Nodebase của bạn
                    </p>
                    {consentInfo.clientId && (
                        <p className="mt-1 font-mono text-xs text-muted-foreground/60">
                            ID: {consentInfo.clientId.slice(0, 16)}...
                        </p>
                    )}
                </div>

                {/* Scopes */}
                {consentInfo.scopes.length > 0 && (
                    <div className="mb-6 rounded-xl border border-border bg-muted/30 p-4">
                        <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Quyền được yêu cầu
                        </p>
                        <ul className="space-y-2">
                            {consentInfo.scopes.map((scope) => (
                                <li key={scope} className="flex items-start gap-3">
                                    <svg className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" fill="none"
                                         viewBox="0 0 24 24" stroke="currentColor">
                                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5}
                                              d="M5 13l4 4L19 7"/>
                                    </svg>
                                    <span className="text-sm text-foreground">
                                        {SCOPE_DESCRIPTIONS[scope] ?? scope}
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </div>
                )}

                {/* Error */}
                {error && (
                    <div
                        className="mb-4 rounded-lg border border-destructive/30 bg-destructive/10 px-4 py-3">
                        <p className="text-sm text-destructive">{error}</p>
                    </div>
                )}

                {/* Security notice */}
                <p className="mb-6 text-xs text-muted-foreground">
                    Bằng cách nhấn <strong>Cho phép</strong>, bạn cho phép ứng dụng này truy cập dữ liệu theo
                    các quyền trên. Bạn có thể thu hồi quyền bất cứ lúc nào trong cài đặt tài khoản.
                </p>

                {/* Actions */}
                <div className="flex gap-3">
                    <button
                        id="consent-deny-btn"
                        onClick={() => handleConsent(false)}
                        disabled={submitting}
                        className="flex-1 rounded-xl border border-border bg-background px-4 py-3 text-sm font-medium text-foreground transition-colors hover:bg-muted disabled:opacity-50"
                    >
                        Từ chối
                    </button>
                    <button
                        id="consent-accept-btn"
                        onClick={() => handleConsent(true)}
                        disabled={submitting}
                        className="flex-1 rounded-xl bg-primary px-4 py-3 text-sm font-medium text-primary-foreground transition-all hover:bg-primary/90 disabled:opacity-50"
                    >
                        {submitting ? (
                            <span className="flex items-center justify-center gap-2">
                                <span
                                    className="h-4 w-4 animate-spin rounded-full border-2 border-primary-foreground border-t-transparent"/>
                                Đang xử lý...
                            </span>
                        ) : (
                            "Cho phép"
                        )}
                    </button>
                </div>
            </div>
        </div>
    );
}
