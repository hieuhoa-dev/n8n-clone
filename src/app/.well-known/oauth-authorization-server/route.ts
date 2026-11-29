/**
 * /.well-known/oauth-authorization-server/route.ts
 *
 * OAuth Authorization Server Metadata endpoint (RFC 8414).
 * Expose ở root để MCP clients (VS Code, Cursor...) tự động discover.
 *
 * better-auth đặt endpoint này tại /api/auth/.well-known/oauth-authorization-server
 * nhưng MCP spec yêu cầu tìm ở root domain trước.
 *
 * Thêm `dynamic_client_registration_supported: true` vào metadata
 * để VS Code/Cursor biết có thể tự đăng ký mà không cần nhập client_id thủ công.
 */

export const GET = async (): Promise<Response> => {
    // Proxy sang auth handler endpoint thực
    const authResponse = await fetch(
        `${process.env.BETTER_AUTH_URL}/api/auth/.well-known/oauth-authorization-server`,
    );

    if (!authResponse.ok) {
        return new Response("Not Found", {status: 404});
    }

    const metadata = await authResponse.json();

    return new Response(
        JSON.stringify({
            ...metadata,
            // Field bắt buộc để VS Code/Cursor biết DCR được hỗ trợ
            // Nếu field này false/undefined, client sẽ báo lỗi DCR not supported
            dynamic_client_registration_supported: true,
        }),
        {
            headers: {
                "Content-Type": "application/json",
                "Cache-Control": "public, max-age=15, stale-while-revalidate=15",
            },
        },
    );
};

