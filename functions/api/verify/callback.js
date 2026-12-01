import {
    ORIGIN, REDIRECT, GUILD_ID,
    cookie, equal, random, hash,
    makeCookie, browserInfo
} from "./_shared.js";

export async function onRequestGet({ request, env }) {
    try {
        const url = new URL(request.url);
        const code = url.searchParams.get("code");
        const state = url.searchParams.get("state");

        if (
            !code || !state ||
            !equal(state, cookie(request, "verify_state")) ||
            !browserInfo(request).allowed
        ) {
            return new Response(
                "Invalid verification session. Open a new link.",
                { status: 403 }
            );
        }

        const record = await env.DB.prepare(`
            DELETE FROM oauth_states
            WHERE state = ? AND expires > ?
            RETURNING *
        `).bind(state, Date.now()).first();

        if (!record)
            return new Response("Session expired.", { status: 403 });

        const tokenResponse = await fetch(
            "https://discord.com/api/v10/oauth2/token",
            {
                method: "POST",
                headers: {
                    "Content-Type":
                        "application/x-www-form-urlencoded"
                },
                body: new URLSearchParams({
                    client_id: env.DISCORD_CLIENT_ID,
                    client_secret: env.DISCORD_CLIENT_SECRET,
                    grant_type: "authorization_code",
                    code,
                    redirect_uri: REDIRECT
                })
            }
        );

        if (!tokenResponse.ok)
            throw new Error("OAuth exchange failed");

        const tokens = await tokenResponse.json();

        const userResponse = await fetch(
            "https://discord.com/api/v10/users/@me",
            {
                headers: {
                    Authorization: `Bearer ${tokens.access_token}`
                }
            }
        );

        if (!userResponse.ok)
            throw new Error("Discord identity request failed");

        const user = await userResponse.json();

        if (user.id !== record.uid) {
            return new Response(
                "Discord account mismatch. Sign in with the account that requested verification.",
                { status: 403 }
            );
        }

        const memberResponse = await fetch(
            `https://discord.com/api/v10/guilds/${GUILD_ID}/members/${user.id}`,
            {
                headers: {
                    Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`
                }
            }
        );

        if (!memberResponse.ok)
            return new Response(
                "Tournament membership could not be confirmed.",
                { status: 403 }
            );

        const token = random();
        const csrf = random();
        const digest = await hash(env.DATA_SECRET, token);

        await env.DB.prepare(`
            INSERT INTO sessions
            (token, uid, username, csrf, expires)
            VALUES (?, ?, ?, ?, ?)
        `).bind(
            digest,
            user.id,
            user.username,
            csrf,
            Date.now() + 600000
        ).run();

        const headers = new Headers({
            Location: ORIGIN + "/verify/",
            "Cache-Control": "no-store"
        });

        headers.append(
            "Set-Cookie",
            makeCookie("verify_session", token, 600)
        );

        headers.append(
            "Set-Cookie",
            makeCookie("verify_state", "", 0)
        );

        return new Response(null, {
            status: 302,
            headers
        });

    } catch (error) {
        console.error("Callback failed", error.message);

        return new Response(
            "Authentication failed. Please request a new link.",
            { status: 500 }
        );
    }
}
