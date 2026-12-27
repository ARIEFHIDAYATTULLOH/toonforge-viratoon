# ViraToon local backend and remote-access runbook

## Current deployment state

- Frontend: Vercel production alias `https://viratoon.vercel.app`.
- Backend: Express server in `server/index.js`, intended to run on the Windows workstation at `127.0.0.1:3456`.
- Render transport: WebSocket `/ws/render`.
- Render outputs: local `outputs/` directory.
- Video rendering invokes the local `ffmpeg` executable.
- The current backend is intentionally restricted to loopback. Do not change `HOST` to `0.0.0.0`.

The Vercel frontend currently has no deployed API routes. A successful response from the Vercel homepage does not mean the render, history, autopilot, or YouTube APIs are available.

## Safety gate before any public tunnel

The current Express API does not implement user authentication. CORS is not authentication. Several routes change data, start renders, alter autopilot configuration, clear history, and access YouTube credentials. The WebSocket render endpoint also needs an access-control design.

**Do not publish port 3456 through a public Quick Tunnel or named Tunnel yet.** A random trycloudflare.com URL is public and is not, by itself, protected by Cloudflare Access. Do not share such a URL or assume its randomness is security.

Before remote access is enabled, implement and verify an authentication layer that covers:
- every `/api/*` route, with a narrowly scoped exception only for a deliberately designed health probe;
- `/outputs/*` downloads;
- the `/ws/render` WebSocket handshake;
- YouTube OAuth state and callback handling.

Then place the backend hostname behind a Cloudflare Access application and test login, API calls, WebSocket rendering, and output downloads from a separate browser session. Keep the Vercel project's current SSO protection enabled until this is verified.

## Safe local smoke test (Windows PowerShell)

1. Install Node.js LTS and FFmpeg, and ensure `node` and `ffmpeg` are available in PowerShell.
2. In the repository folder, install dependencies:

   ```powershell
   npm ci
   ```

3. Start the API in one PowerShell window:

   ```powershell
   $env:HOST = "127.0.0.1"
   $env:PORT = "3456"
   npm run dev:server
   ```

4. In another PowerShell window, check the local health endpoint:

   ```powershell
   Invoke-RestMethod http://127.0.0.1:3456/api/health
   ```

5. Start the local Vite frontend in a third window:

   ```powershell
   npm run dev:client
   ```

6. Open `http://localhost:5173`. The Vite development proxy routes `/api`, `/outputs`, and `/ws` to the local backend.

7. Run a short sample render first. Confirm that the WebSocket connects, a video file is created under `outputs/`, and the resulting file can be downloaded. Do not start a full-length render until the sample succeeds.

## YouTube OAuth

The current OAuth redirect URI is hard-coded to `http://localhost:3456/api/youtube/oauth2callback` in the backend. Keep OAuth local during the first smoke test. A remote OAuth callback requires a separately configured stable HTTPS backend URL, matching Google Cloud Console's authorized redirect URI, and persistent storage for tokens. Do not put the YouTube client secret or refresh token in frontend `VITE_*` variables.

## Production readiness checklist

- [ ] Backend authentication implemented and tested for HTTP and WebSocket.
- [ ] Cloudflare Access protects the stable backend hostname.
- [ ] CORS allows only the actual frontend origin and credentials are configured deliberately.
- [ ] API base URL, WebSocket URL, and output URL are configurable in the frontend.
- [ ] OAuth redirect URI is configurable and matches Google Cloud Console exactly.
- [ ] FFmpeg is installed and sample rendering succeeds on the target PC.
- [ ] Render output and YouTube token storage have a backup/persistence plan.
- [ ] PC power, sleep, network, and restart behavior are configured for the required availability.
- [ ] Production API, WebSocket, render, download, and YouTube flows are tested end-to-end.

## Important limitation

A workstation-hosted backend has no availability when the workstation is shut down, asleep, disconnected, or restarting. This design avoids a monthly application-server bill, but it is not equivalent to an always-on hosted rendering service.
