// import { oAuthDiscoveryMetadata } from "better-auth/plugins";
// import { auth } from "@/lib/auth";
//
// export const GET = oAuthDiscoveryMetadata(auth);

import { oauthProviderAuthServerMetadata } from "@better-auth/oauth-provider";
import { auth } from "@/lib/auth";

export const GET = oauthProviderAuthServerMetadata(auth);