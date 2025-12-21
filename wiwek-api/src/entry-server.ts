import { Hono } from "hono";
import { render } from "svelte/server";
import Index from "./pages/index.svelte";
import type { D1Database } from "@cloudflare/workers-types";

import { submissionsApp } from "./pages/submissions/controller";
import { usersApp } from "./pages/users/controller";
import { tasksApp } from "./pages/tasks/controller";
import indexHtml from './index.html?raw'
import "../polyfill"
import svelte_url from "svelte/internal/client?url"

const client_manifest = await import('../dist/client/.vite/manifest.json')
console.log('MANIFEST:', client_manifest.default)

console.log(svelte_url)
import raw_modules from './svelte-manifest'

const modules = pipe(
  raw_modules,
  (a: any) => Object.entries(a),
  (a: any) => a.map(([key, mod]) => {
    return {
      url: key.replace('./pages/', '/').replace('.svelte', ''),
      svelte_file: key.replace('./', '/src/'),
      client_file: key.replace(".svelte", ".js").replace('./pages/', '/client/'),
      ssr_mod: mod as any
    }
  })
)

// console.log(modules)
type Bindings = { DB: D1Database; };
const app = new Hono<{ Bindings: Bindings }>();

app.get("*", async (c, next) => {
  await next()

  
  if (c.res.status === 404) {
    const url = new URL(c.req.url)
    const mod = modules.find(m => m.url === url.pathname || (m.url === '/index' && url.pathname === '/'))
    console.log({ pathname: url.pathname })
    if (!mod) return;
    
    const { body, head } = render(mod.ssr_mod.default, { props: {} });
    const html = indexHtml
    .replace('<!--app-head-->', head + `
      <script defer type="module">
        import App from "${mod.svelte_file}"
        import { hydrate, app } from "./src/entry-client.ts"
        hydrate(App, { target: app })
      </script>
      `)
      
    .replace('<!--app-html-->', body)
    return c.html(html)
  }
});

app.route('/submissions', submissionsApp)
app.route('/users', usersApp)
app.route('/tasks', tasksApp)

export default app;
