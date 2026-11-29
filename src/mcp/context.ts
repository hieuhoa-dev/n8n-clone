import type {AuthInfo} from "@modelcontextprotocol/server";

/**
 * Ngữ cảnh của một request MCP đã xác thực.
 * Tạo từ AuthInfo mà withMcpAuth gắn vào request (route.ts → verifyToken).
 * userId lấy từ claim `sub` đã verify qua JWKS — KHÔNG bao giờ nhận từ input của agent.
 */
export interface McpContext {
    userId: string;
    clientId: string;
    scopes: ReadonlySet<string>;
}

export function createMcpContext(authInfo: AuthInfo | undefined): McpContext {
    const userId = authInfo?.extra?.userId;
    if (typeof userId !== "string" || userId.length === 0) {
        // withMcpAuth({required: true}) đảm bảo luôn có authInfo — đây là lỗi lập trình
        throw new Error("MCP request reached tools without an authenticated user");
    }

    return {
        userId,
        clientId: authInfo?.clientId ?? "",
        scopes: new Set(authInfo?.scopes ?? []),
    };
}
