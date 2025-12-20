import { Hono } from 'hono'
import { render } from 'svelte/server'
import Index from './inertia/index.svelte'

const app = new Hono()

app.get('/', (c) => {
  const { body } = render(Index)
  return c.html(body)
})

export default app
