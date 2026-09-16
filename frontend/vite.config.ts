import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Allow the dev server port to be overridden via the PORT env var.
// Falls back to 5173 to preserve the previous default.
const port = Number(process.env.PORT) || 5173;

export default defineConfig({
  plugins: [tailwindcss(), react()],
  server: {
    port,
    strictPort: true,
  },
});
