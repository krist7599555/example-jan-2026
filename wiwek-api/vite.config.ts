import { cloudflare } from "@cloudflare/vite-plugin";
import { defineConfig } from "vite";
import { svelte } from "@sveltejs/vite-plugin-svelte";

export default defineConfig({
  plugins: [
    cloudflare(),
    svelte({
      compilerOptions: {
        // hydrate: true
      }
    }),
  ],
  build: {
    manifest: true,
    rollupOptions: {
      input: {
        'svelte': 'svelte',
        'entry-client': 'src/entry-client.ts',
        'entry-server': 'src/entry-server.ts',
        'svelte-manifest': 'src/svelte-manifest.ts',
        ...await import.meta.glob("src/**/*.svelte"),
      }
    }
  }
});
