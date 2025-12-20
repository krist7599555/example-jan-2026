import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [
    cloudflare(),
    svelte(),
  ],
});
