import {
    json, hash, equal, random, cookie,
    makeCookie, getSession, sameOrigin,
    browserInfo, LOG_CHANNEL
} from "./_shared.js";

export async function onRequestPost({ request, env }) {
    try {
        if (!sameOrigin(request))
            return json({ error: "Invalid origin" }, 403);

        const browser = browserInfo(request);

        if (!browser.allowed)
            return json({ error: "Unsupported browser" }, 403);

        const session = await getSession(request, env);

        if (!session)
            return json({ error: "Session expired" }, 401);

        const body = await request.json();

        if (!equal(body.csrf, session.csrf))
            return json({ error: "Invalid session" }, 403);

        const da2id = String(body.da2id || "")
            .trim().toUpperCase();

        if (!/^[A-Z0-9_-]{1,64}$/.test(da2id))
            return json({ error: "Invalid DA2ID" }, 400);

        const ip = request.headers.get("CF-Connecting-IP");

        if (!ip)
            return json({ error: "Network unavailable" }, 400);

        const ipHash = await hash(
            env.DATA_SECRET, "ip:" + ip
        );

        let deviceToken = cookie(request, "verify_device");

        if (!/^[a-f0-9]{64}$/.test(deviceToken))
            deviceToken = random();

        const deviceHash = await hash(
            env.DATA_SECRET, "device:" + deviceToken
        );

        const existing = await env.DB.prepare(`
            SELECT status FROM registrations WHERE uid = ?
        `).bind(session.uid).first();

        if (existing)
            return json({ status: existing.status });

        const matches = await env.DB.prepare(`
            SELECT uid, da2id, ip_hash, device_hash
            FROM registrations
            WHERE uid != ?
            AND (
                da2id = ?
                OR ip_hash = ?
                OR device_hash = ?
            )
            LIMIT 20
        `).bind(
            session.uid, da2id, ipHash, deviceHash
        ).all();

        const reasons = [];

        if (matches.results.some(r => r.da2id === da2id))
            reasons.push("Duplicate DA2ID");

        if (matches.results.some(r => r.ip_hash === ipHash))
            reasons.push("Matching public IP");

        if (matches.results.some(r => r.device_hash === deviceHash))
            reasons.push("Matching browser token");

        let status = "verified";

        if (reasons.length)
            status = "pending";

        if (reasons.includes("Duplicate DA2ID"))
            status = "rejected";

        const result = await env.DB.prepare(`
            INSERT OR IGNORE INTO registrations
            (
                uid, username, da2id, ip_hash,
                device_hash, browser, os,
                status, created
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `).bind(
            session.uid,
            session.username,
            da2id,
            ipHash,
            deviceHash,
            browser.browser + " " + browser.version,
            browser.os,
            status,
            Date.now()
        ).run();

        if (!result.meta.changes)
            return json({ status: "pending" });

        const color = status === "verified"
            ? 0x57F287
            : status === "pending"
            ? 0xFEE75C
            : 0xED4245;

        const title = {
            verified: "Verification Successful",
            pending: "Verification Flagged",
            rejected: "Verification Rejected"
        }[status];

        const content = [
            `## ${title}`,
            `**Account Information**`,
            `User: <@${session.uid}>`,
            `Username: \`${session.username}\``,
            `Discord ID: \`${session.uid}\``,
            `DA2ID: \`${da2id}\``,
            "",
            "**Device Information**",
            `OS: ${browser.os}`,
            `Browser: ${browser.browser}`,
            `Version: ${browser.version}`,
            `Browser reference: \`${deviceHash.slice(0, 16)}\``,
            "",
            "**Network Information**",
            `IP reference: \`${ipHash.slice(0, 16)}\``,
            "",
            "**Verification Result**",
            `Status: **${status.toUpperCase()}**`,
            `Reason: ${reasons.join(", ") || "No matching records"}`,
            "",
            "**Matching Accounts**",
            matches.results.map(
                r => `<@${r.uid}> — \`${r.uid}\``
            ).join("\n") || "None",
            "",
            `<t:${Math.floor(Date.now() / 1000)}:F>`
        ].join("\n");

        const logResponse = await fetch(
            `https://discord.com/api/v10/channels/${LOG_CHANNEL}/messages`,
            {
                method: "POST",
                headers: {
                    Authorization: `Bot ${env.DISCORD_BOT_TOKEN}`,
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    flags: 32768,
                    allowed_mentions: { parse: [] },
                    components: [{
                        type: 17,
                        accent_color: color,
                        components: [{
                            type: 10,
                            content
                        }]
                    }]
                })
            }
        );

        if (!logResponse.ok) {
            console.error(
                "Verification log failed:",
                logResponse.status
            );
        }

        await env.DB.prepare(
            "DELETE FROM sessions WHERE token = ?"
        ).bind(session.token).run();

        return json(
            { status },
            200,
            {
                "Set-Cookie": makeCookie(
                    "verify_device",
                    deviceToken,
                    2592000
                )
            }
        );

    } catch (error) {
        console.error("Submission failed", error.message);
        return json({ error: "Verification failed" }, 500);
    }
}
