export const ORIGIN = "https://fantomx.pages.dev";
export const GUILD_ID = "1532772249235361843";
export const LOG_CHANNEL = "1577290207571738715";
export const REDIRECT = ORIGIN + "/api/verify/callback";

export function json(data, status = 200, headers = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            "Content-Type": "application/json",
            "Cache-Control": "no-store",
            ...headers
        }
    });
}

export function random() {
    return Array.from(
        crypto.getRandomValues(new Uint8Array(32)),
        b => b.toString(16).padStart(2, "0")
    ).join("");
}

export async function hash(secret, value) {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
        "raw",
        encoder.encode(secret),
        { name: "HMAC", hash: "SHA-256" },
        false,
        ["sign"]
    );

    const signature = await crypto.subtle.sign(
        "HMAC", key, encoder.encode(value)
    );

    return Array.from(
        new Uint8Array(signature),
        b => b.toString(16).padStart(2, "0")
    ).join("");
}

export function equal(a, b) {
    if (typeof a !== "string" ||
        typeof b !== "string" ||
        a.length !== b.length) return false;

    let diff = 0;
    for (let i = 0; i < a.length; i++) {
        diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    }
    return diff === 0;
}

export function cookie(request, name) {
    return (request.headers.get("Cookie") || "")
        .split(";")
        .map(v => v.trim())
        .find(v => v.startsWith(name + "="))
        ?.slice(name.length + 1) || "";
}

export function makeCookie(name, value, age) {
    return `${name}=${value}; Path=/; Max-Age=${age}; Secure; HttpOnly; SameSite=Lax`;
}

export function sameOrigin(request) {
    return request.headers.get("Origin") === ORIGIN;
}

export function browserInfo(request) {
    const ua = request.headers.get("User-Agent") || "";
    const ios = /iPhone|iPad|iPod/i.test(ua);
    const android = /Android/i.test(ua);
    const blocked = /Discord|Instagram|FBAN|FBAV|SamsungBrowser|EdgA|EdgiOS|OPR|OPiOS|FxiOS|Firefox|Vivaldi|DuckDuckGo|;\s*wv\)/i.test(ua);

    const chrome = /Chrome\/|CriOS\//.test(ua);
    const safari = /Version\/[\d.]+.*Safari\//.test(ua);

    const allowed = !blocked && (
        (android && /Mobile/i.test(ua) && chrome) ||
        (ios && (chrome || safari))
    );

    return {
        allowed,
        os: ios ? "iOS" : android ? "Android" : "Unknown",
        browser: chrome ? "Chrome" : safari ? "Safari" : "Unsupported",
        version: ua.match(/(?:Chrome|CriOS|Version)\/([\d.]+)/)?.[1] || "Unknown"
    };
}

export async function getSession(request, env) {
    const token = cookie(request, "verify_session");

    if (!/^[a-f0-9]{64}$/.test(token)) return null;

    const digest = await hash(env.DATA_SECRET, token);

    return env.DB.prepare(
        "SELECT * FROM sessions WHERE token = ? AND expires > ?"
    ).bind(digest, Date.now()).first();
}
