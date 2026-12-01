import {
    json, hash, equal, random, makeCookie,
    sameOrigin, browserInfo, REDIRECT
} from "./_shared.js";

export async function onRequestPost({ request, env }) {
    try {
        if (!sameOrigin(request))
            return json({ error: "Invalid origin" }, 403);

        if (!browserInfo(request).allowed)
            return json({ error: "Unsupported browser" }, 403);

        const { uid, exp, nonce, sig, consent } =
            await request.json();

        if (
            consent !== true ||
            !/^\d{17,20}$/.test(uid) ||
            !/^\d+$/.test(exp) ||
            !/^[\w-]{20,100}$/.test(nonce) ||
            !/^[a-f0-9]{64}$/.test(sig)
        ) {
            return json({ error: "Invalid request" }, 400);
        }

        const now = Math.floor(Date.now() / 1000);

        if (Number(exp) <= now || Number(exp) > now + 300)
            return json({ error: "Link expired" }, 403);

        const expected = await hash(
            env.VERIFY_SECRET,
            `${uid}:${exp}:${nonce}`
        );

        if (!equal(sig, expected))
            return json({ error: "Invalid signature" }, 403);

        const state = random();

        const result = await env.DB.prepare(`
            INSERT OR IGNORE INTO oauth_states
            (state, uid, nonce, expires)
            VALUES (?, ?, ?, ?)
        `).bind(
            state, uid, nonce, Date.now() + 300000
        ).run();

        if (!result.meta.changes)
            return json({ error: "Link already used" }, 409);

        const url = new URL(
            "https://discord.com/oauth2/authorize"
        );

        url.search = new URLSearchParams({
            client_id: env.DISCORD_CLIENT_ID,
            redirect_uri: REDIRECT,
            response_type: "code",
            scope: "identify",
            state,
            prompt: "consent"
        });

        return json(
            { authorization_url: url.href },
            200,
            {
                "Set-Cookie": makeCookie(
                    "verify_state", state, 300
                )
            }
        );

    } catch (error) {
        console.error("Login failed", error.message);
        return json({ error: "Login failed" }, 500);
    }
}
