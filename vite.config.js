import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base is set for GitHub Pages at https://porroto.github.io/mission-leprechaun/
// If you rename the repo, update base to match: "/<repo-name>/"
export default defineConfig({
  plugins: [react()],
  base: "/mission-leprechaun/",
});
