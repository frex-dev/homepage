import {
    json, getSession, browserInfo
} from "./_shared.js";

export async function onRequestGet({ request, env }) {
    try {
        if (!browserInfo(request).allowed)
            return json({ authenticated: false }, 403);

        const session = await getSession(request, env);

        if (!session)
            return json({ authenticated: false });

        return json({
            authenticated: true,
            username: session.username,
            csrf: session.csrf
        });

    } catch (error) {
        return json({ authenticated: false }, 500);
    }
}
