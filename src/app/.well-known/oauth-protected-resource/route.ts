/**
 * /.well-known/oauth-protected-resource/route.ts
 *
 * OAuth Protected Resource Metadata endpoint (RFC 9728).
 * MCP clients đọc endpoint này để biết Authorization Server nào họ cần dùng.
 *
 * Flow:
 * 1. Agent → GET /api/mcp → 401 + WWW-Authenticate: Bearer resource_metadata=...
 * 2. Agent → GET /.well-known/oauth-protected-resource  ← endpoint này
 * 3. Agent → GET /api/auth/.well-known/oauth-authorization-server
 * 4. Agent tự đăng ký (DCR) và lấy token
 */
import {serverClient} from "../../../lib/server-client";

export const GET = async () => {
    const metadata = await serverClient.getProtectedResourceMetadata({
        // resource = URL định danh của resource server (= MCP server)
        resource: `${process.env.BETTER_AUTH_URL}/api`,
        // Chỉ về auth server để agent biết nơi lấy token
        authorization_servers: [
            `${process.env.BETTER_AUTH_URL}/api/auth`,
        ],
    });

    return new Response(JSON.stringify(metadata), {
        headers: {
            "Content-Type": "application/json",
            // Cache ngắn để client có thể refresh khi cần
            "Cache-Control": "public, max-age=15, stale-while-revalidate=15, stale-if-error=86400",
        },
    });
};
