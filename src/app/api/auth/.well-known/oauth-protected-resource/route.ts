// app/.well-known/oauth-protected-resource/route.ts
import { auth } from "@/lib/auth";
export async function GET(req: Request) {
    return auth.handler(req);
}