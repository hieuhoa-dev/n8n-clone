import {polar, checkout, portal} from "@polar-sh/better-auth";
import {betterAuth} from "better-auth";
import {prismaAdapter} from "better-auth/adapters/prisma";
import prisma from "@/lib/db";
import {polarClient} from "./polar";
import { jwt } from "better-auth/plugins";
import {oauthProvider} from "@better-auth/oauth-provider";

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
            allowDynamicClientRegistration: true,
            allowUnauthenticatedClientRegistration: true,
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