// app/api/mcp/route.ts
import {createMcpHandler, withMcpAuth} from "mcp-handler";
import {type AuthInfo, OAuthError, OAuthErrorCode} from "@modelcontextprotocol/server";
import {serverClient} from "@/lib/server-client";
import {createMcpContext} from "@/mcp/context";
import {MCP_INSTRUCTIONS, MCP_SERVER_INFO, registerMcpTools} from "@/mcp/server";

// mcp-handler v2 không còn option maxDuration — dùng route segment config của Next.js
export const maxDuration = 60;

const BASE_URL = process.env.BETTER_AUTH_URL as string;

/**
 * Verify access token (JWT) do better-auth oauthProvider cấp.
 *
 * better-auth 1.7 bỏ helper `mcpHandler` — thay bằng resource client
 * `verifyAccessTokenRequest` (verify chữ ký qua JWKS + issuer + audience,
 * hỗ trợ cả token DPoP).
 *
 * - Không có token        → trả undefined → withMcpAuth trả 401 (required: true)
 * - Token sai / hết hạn   → OAuthError InvalidToken → 401 + WWW-Authenticate
 * - Thiếu scope           → OAuthError InsufficientScope → 403
 */
const verifyToken = async (req: Request, bearerToken?: string): Promise<AuthInfo | undefined> => {
    if (!bearerToken) return undefined;

    try {
        const payload = await serverClient.verifyAccessTokenRequest(req, {
            // JWKS endpoint của better-auth để verify JWT signature
            jwksUrl: `${BASE_URL}/api/auth/jwks`,
            verifyOptions: {
                // Issuer = baseURL của better-auth (BETTER_AUTH_URL + basePath "/api/auth")
                // — trùng với "issuer" trong /.well-known/oauth-authorization-server
                // và claim "iss" mà oauthProvider ghi vào access token
                issuer: `${BASE_URL}/api/auth`,
                // Audience = resource server URL — phải khớp validAudiences trong auth.ts
                audience: `${BASE_URL}/api`,
            },
        });

        if (!payload.sub) {
            throw new OAuthError(OAuthErrorCode.InvalidToken, "Token has no subject");
        }

        return {
            token: bearerToken,
            clientId: typeof payload.azp === "string" ? payload.azp : "",
            scopes: typeof payload.scope === "string" ? payload.scope.split(" ").filter(Boolean) : [],
            expiresAt: payload.exp,
            // jwt.sub = userId của user đã xác thực — đã verify bằng JWKS, không thể giả mạo
            extra: {userId: payload.sub},
        };
    } catch (error) {
        if (OAuthError.isInstance(error)) throw error;

        const status = (error as { status?: string })?.status;
        const message = error instanceof Error ? error.message : "Invalid token";
        throw new OAuthError(
            status === "FORBIDDEN" ? OAuthErrorCode.InsufficientScope : OAuthErrorCode.InvalidToken,
            message,
        );
    }
};

/**
 * mcp-handler v2 (SDK @modelcontextprotocol/server v2):
 * - Stateless: phục vụ spec 2026-07-28 và fallback Streamable HTTP cho client đời 2025
 * - Không đọc pathname → route này được mount cố định tại /api/mcp
 * - Tạo server theo từng request để đóng gói userId của request đó vào tools
 */
const mcpRequestHandler = (req: Request) => {
    // userId + scopes của token đã verify (withMcpAuth gắn vào req.auth)
    const ctx = createMcpContext(req.auth);

    return createMcpHandler((server) => registerMcpTools(server, ctx), {
        serverInfo: MCP_SERVER_INFO,
        instructions: MCP_INSTRUCTIONS,
        verboseLogs: process.env.NODE_ENV === "development",
    })(req);
};

/**
 * withMcpAuth trả 401/403 kèm WWW-Authenticate: Bearer resource_metadata=...
 * trỏ về /.well-known/oauth-protected-resource để client (VS Code, Cursor...)
 * tự discover authorization server và chạy OAuth flow.
 */
const handler = withMcpAuth(mcpRequestHandler, verifyToken, {
    required: true,
    resourceMetadataPath: "/.well-known/oauth-protected-resource",
    // Dùng BETTER_AUTH_URL (vd: URL ngrok) làm origin cho resource_metadata
    resourceUrl: BASE_URL,
});

export {handler as GET, handler as POST, handler as DELETE};
