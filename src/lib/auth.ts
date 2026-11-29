import {polar, checkout, portal} from "@polar-sh/better-auth";
import {betterAuth} from "better-auth";
import {prismaAdapter} from "better-auth/adapters/prisma";
import prisma from "@/lib/db";
import {polarClient} from "./polar";
import { jwt } from "better-auth/plugins";
import {oauthProvider} from "@better-auth/oauth-provider";
// Tất cả scopes OAuth server hỗ trợ — nguồn duy nhất, dùng chung với MCP tools
import {OAUTH_SCOPES} from "@/mcp/scopes";

// Resource identifier của MCP server (RFC 8707) = claim `aud` của access token
// — phải khớp verifyOptions.audience trong src/app/api/mcp/route.ts
const MCP_RESOURCE = `${process.env.BETTER_AUTH_URL}/api`;

export const auth = betterAuth({
    database: prismaAdapter(prisma, {
        provider: "postgresql",
    }),
    emailAndPassword: {
        enabled: true,
        autoSignIn: true,
    },
    socialProviders: {
        google: {
            clientId: process.env.GOOGLE_CLIENT_ID as string,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET as string,
        },
        github: {
            clientId: process.env.GITHUB_CLIENT_ID as string,
            clientSecret: process.env.GITHUB_CLIENT_SECRET as string,
        },
    },
    plugins: [
        jwt(),
        oauthProvider({
            loginPage: "/login",
            consentPage: "/consent",
            // Tất cả scopes server hỗ trợ
            scopes: OAUTH_SCOPES,
            // Scopes mặc định cho client đăng ký qua DCR
            // (dùng khi client không chỉ định scope trong registration request)
            clientRegistrationDefaultScopes: OAUTH_SCOPES as any,
            // Scopes client được phép REQUEST trong authorize flow
            // (phải là subset hoặc superset của defaultScopes)
            clientRegistrationAllowedScopes: OAUTH_SCOPES as any,
            // better-auth 1.7: `validAudiences` đã bị bỏ — audience giờ là `resources`
            // (seed vào bảng oauthResource). Dùng dạng object và khai báo `allowedScopes`
            // rõ ràng: dạng string ghi allowedScopes = null, mà cột String[] của Prisma
            // không nhận null → seed lỗi 500 ở mọi endpoint OAuth
            resources: [
                {
                    identifier: MCP_RESOURCE,
                    name: "Nodebase MCP",
                    allowedScopes: OAUTH_SCOPES,
                },
            ],
            // Mặc định mỗi client chỉ được xin token cho resource đã link với nó
            // → link resource MCP cho mọi client đăng ký qua DCR (VS Code, Cursor...)
            clientRegistrationDefaultResources: [MCP_RESOURCE],
            // MCP clients (VS Code, Cursor, mcp-remote) đăng ký DCR với redirect
            // http://127.0.0.1:<port> và không gửi application_type. Mặc định "web"
            // bắt buộc https → "infer" coi redirect loopback là native client
            clientRegistrationDefaultApplicationType: "infer",
            allowDynamicClientRegistration: true,
            allowUnauthenticatedClientRegistration: true,
            silenceWarnings: {
                oauthAuthServerConfig: true,
            },
        }),

        polar({
            client: polarClient,
            createCustomerOnSignUp: true,
            use: [
                checkout({
                    products: [
                        {
                            productId: "379b2f81-7c82-4d94-816a-0e903ecf8b8a",
                            slug: "pro"
                        }
                    ],
                    successUrl: process.env.POLAR_SUCCESS_URL,
                    authenticatedUsersOnly: true
                }),
                portal(),
            ],
        }),
    ]
});