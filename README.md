# shop-vanguard-mvp

Local development notes

Requirements: Node.js and npm (or bun/pnpm/yarn).

Quick start:

```sh
git clone <YOUR_GIT_URL>
cd <YOUR_PROJECT_NAME>
npm install
npm run dev

If you want to run both frontend and backend concurrently during development, use:

```powershell
npm run dev:all
```

Wiring frontend to backend
--------------------------
The frontend will attempt to call the backend at the URL set in `VITE_BACKEND_URL`. Create a local env file at the project root named `.env.local` (you can copy `.env.local.example`) and set:

```text
VITE_BACKEND_URL=http://localhost:3001
```

When `VITE_BACKEND_URL` is not set the frontend falls back to the built-in static product data.

Optional: display QR codes for payments
--------------------------------------
The Order Confirmation page shows a QR payload for UPI/Card payment stubs. To render a visual QR code, install `react-qr-code` in the frontend:

```powershell
npm install react-qr-code
```

If not installed, the raw QR payload is shown and can be copied into a UPI app.
```

This project is built with:

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

To build for production:

```sh
npm run build
```

To preview the production build locally:

```sh
npm run preview
```
