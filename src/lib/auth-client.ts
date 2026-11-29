import {polarClient} from "@polar-sh/better-auth";
import {createAuthClient} from "better-auth/react";
import {oauthProviderClient} from "@better-auth/oauth-provider/client";

export const authClient = createAuthClient({
    plugins: [
        polarClient(),
        // Thêm oauth2 client plugin để dùng authClient.oauth2.consent()
        // trên consent page
        oauthProviderClient(),
    ],
});