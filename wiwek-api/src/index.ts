import { Hono } from "hono";
import { render } from "svelte/server";
import Index from "./index.svelte";
import type { D1Database } from "@cloudflare/workers-types";

import { submissionsApp } from "./autocrud/submissions_controller";
import { usersApp } from "./autocrud/users_controller";
import { tasksApp } from "./autocrud/tasks_controller";


type Bindings = { DB: D1Database; };
const app = new Hono<{ Bindings: Bindings }>();

app.get("/", async (c) => {
  const { body } = render(Index, { props: {} });
  return c.html(body);
});

app.route('/submissions', submissionsApp)
app.route('/users', usersApp)
app.route('/tasks', tasksApp)

export default app;
