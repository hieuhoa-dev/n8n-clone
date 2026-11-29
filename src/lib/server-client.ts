/**
 * server-client.ts
 *
 * Resource server client dùng để verify JWT access token từ oauthProvider.
 * Dùng trong MCP route để xác thực agent requests.
 */
import {createAuthClient} from "better-auth/client";
import {oauthProviderResourceClient} from "@better-auth/oauth-provider/resource-client";

export const serverClient = createAuthClient({
    // baseURL của auth server — được dùng để tự động tìm JWKS, introspect endpoints
    baseURL: `${process.env.BETTER_AUTH_URL}/api/auth`,
    plugins: [
        // Không truyền auth instance trực tiếp — chỉ cần baseURL ở trên
        oauthProviderResourceClient(),
    ],
});
