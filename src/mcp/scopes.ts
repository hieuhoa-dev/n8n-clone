/**
 * OAuth scopes — nguồn duy nhất, dùng chung cho:
 * - src/lib/auth.ts (oauthProvider: scopes, DCR default/allowed scopes, resource allowlist)
 * - MCP tools (mỗi tool khai báo scope bắt buộc, kiểm tra trong defineTool)
 */
export const MCP_SCOPES = {
    READ_WORKFLOWS: "read:workflows",
    WRITE_WORKFLOWS: "write:workflows",
    READ_NODES: "read:nodes",
    WRITE_NODES: "write:nodes",
} as const;

export type McpScope = (typeof MCP_SCOPES)[keyof typeof MCP_SCOPES];

export const OAUTH_SCOPES: string[] = [
    "openid",
    "profile",
    "email",
    "offline_access",
    ...Object.values(MCP_SCOPES),
];
    