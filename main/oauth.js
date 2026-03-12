import { shell } from "electron";
import http from "http";
import axios from "axios";

// Google OAuth — "installed application" credentials (public, from open-source Gemini CLI)
const GOOGLE_CLIENT_ID     = process.env.GOOGLE_CLIENT_ID;
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET;
const GOOGLE_SCOPES        = "https://www.googleapis.com/auth/generative-language openid email";

// Start a one-shot local HTTP server, return { port, waitForCode }
function createCallbackServer() {
    return new Promise((resolve, reject) => {
        const server = http.createServer();
        server.listen(0, "127.0.0.1", () => {
            const port = server.address().port;
            const waitForCode = new Promise((res, rej) => {
                server.once("request", (req, resp) => {
                    const url = new URL(req.url, `http://127.0.0.1:${port}`);
                    const code = url.searchParams.get("code");
                    const error = url.searchParams.get("error");
                    const html = error
                        ? `<html><body style="font-family:sans-serif;padding:40px;background:#1c1c1e;color:#fff"><h2>❌ Login failed: ${error}</h2></body></html>`
                        : `<html><body style="font-family:sans-serif;padding:40px;background:#1c1c1e;color:#fff"><h2>✅ Done! You can close this tab.</h2></body></html>`;
                    resp.writeHead(200, { "Content-Type": "text/html" });
                    resp.end(html);
                    setTimeout(() => server.close(), 500);
                    if (error) rej(new Error(error));
                    else res(code);
                });
            });
            resolve({ port, waitForCode });
        });
        server.on("error", reject);
    });
}

export async function loginWithGoogle() {
    const { port, waitForCode } = await createCallbackServer();
    const redirectUri = `http://127.0.0.1:${port}`;

    const authUrl =
        "https://accounts.google.com/o/oauth2/v2/auth?" +
        new URLSearchParams({
            client_id: GOOGLE_CLIENT_ID,
            redirect_uri: redirectUri,
            response_type: "code",
            scope: GOOGLE_SCOPES,
            access_type: "offline",
            prompt: "consent",
        });

    await shell.openExternal(authUrl);
    const code = await waitForCode;

    const { data } = await axios.post(
        "https://oauth2.googleapis.com/token",
        new URLSearchParams({
            code,
            client_id: GOOGLE_CLIENT_ID,
            client_secret: GOOGLE_CLIENT_SECRET,
            redirect_uri: redirectUri,
            grant_type: "authorization_code",
        }).toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
    );
    // data = { access_token, refresh_token, expires_in, token_type }
    return data;
}

export async function refreshGoogleToken(refreshToken) {
    const { data } = await axios.post(
        "https://oauth2.googleapis.com/token",
        new URLSearchParams({
            refresh_token: refreshToken,
            client_id: GOOGLE_CLIENT_ID,
            client_secret: GOOGLE_CLIENT_SECRET,
            grant_type: "refresh_token",
        }).toString(),
        { headers: { "Content-Type": "application/x-www-form-urlencoded" } },
    );
    return data; // { access_token, expires_in }
}
