import * as Bun from "bun"
import parse_csv from 'neat-csv'
import { match } from 'ts-pattern'
import { tableize, singularize, pluralize, titleize, camelize } from 'inflect-ts'
import "./polyfill"

interface SchemaRow {
  table: string
  field: string
  type: 'int' | 'text' | 'datetime'
  attr: 'primarykey' | 'autoincrement' | 'required' | 'unique' | `default(${string})` | `reference(${string}.${string})` | `${string}|${string}` | `${string}|${string}|${string}` | `${string}|${string}|${string}|${string}`
}

const HEADER_JS = `/**
* This File is Auto Generated from ./autocrud.ts Do Not Edit
**/\n`
const HEADER_HTML = `<!--
  This File is Auto Generated from ./autocrud.ts Do Not Edit
-->\n`

const toSqlType = (type: SchemaRow['type']) =>
  match(type)
    .with('int', () => 'INTEGER' as const)
    .with('text', () => 'TEXT' as const)
    .with('datetime', () => 'DATETIME' as const)
    .exhaustive()

const toSqlAttribute = (constraint: string): string =>
  match(constraint)
    .with('primarykey', () => 'PRIMARY KEY')
    .with('autoincrement', () => 'AUTOINCREMENT')
    .with('required', () => 'NOT NULL')
    .with('unique', () => 'UNIQUE')
    .when(
      c => c.startsWith('default('),
      c => {
        const value = c.slice(8, -1)
        return value === 'current_timestamp' ? 'DEFAULT CURRENT_TIMESTAMP' : `DEFAULT ${value}`
      }
    )
    .when(
      c => c.startsWith('reference('),
      c => `REFERENCES ${c.slice(10, -1).replace('.', '(')})`
    )
    .otherwise(() => '')

const generateSQL = (tables: Record<string, SchemaRow[]>): string => {
  let sql = "-- Migration number: 0001 \t 2025-12-20T17:41:32.092Z\n"

  for (const [tableName, rows] of Object.entries(tables)) {
    sql += `CREATE TABLE IF NOT EXISTS ${tableName} (\n`
    const lines = rows.map(row => {
      const sqlAttrStr = row.attr
        .split('|')
        .map(toSqlAttribute)
        .filter(Boolean)
        .join(' ')
      return `  ${row.field} ${toSqlType(row.type)} ${sqlAttrStr}`.trimEnd()
    })
    
    sql += lines.join(",\n")
    sql += "\n);\n\n"
  }
  
  return sql.trim() + "\n"
}

const isEditableField = (row: SchemaRow) => !/primarykey|autoincrement|default\(current_timestamp\)/.test(row.attr)

const getInputType = (type: SchemaRow['type']): string =>
  match(type)
    .with('int', () => 'number')
    .with('text', () => 'text')
    .with('datetime', () => 'datetime-local')
    .exhaustive()

const generateController = (tableName: string, rows: SchemaRow[]): string => {
  const keys = rows.filter(isEditableField).map(r => r.field)
  const bindParams = keys.map(() => '?').join(', ')
  const setsParams = keys.map(key => `${key} = ?`).join(', ')
  const insertBinds = keys.map(key => `#sing.${key}`).join(',\n    ')
  const updateBinds = keys.map(key => `#sing.${key}`).join(',\n    ') + ',\n    id'
  
  return HEADER_JS + `import { Context, Hono } from "hono"
import { render } from "svelte/server"
import type { D1Database } from "@cloudflare/workers-types"
import Index from './index.svelte'
import Show from './show.svelte'
import New from './new.svelte'
import Edit from './edit.svelte'

type Env = { DB: D1Database }

const index = async (c: Context<{ Bindings: Env }>) => {
  const db = c.env.DB
  const { results } = await db.prepare('SELECT * FROM #plural ORDER BY created_at DESC').all()
  const { body } = render(Index, { props: { #plural: results || [] } })
  return c.html(body)
}

const show = async (c: Context<{ Bindings: Env }>) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const result = await db.prepare('SELECT * FROM #plural WHERE id = ?').bind(id).first()
  
  if (!result) return c.notFound()
  
  const { body } = render(Show, { props: { #sing: result } })
  return c.html(body)
}

const newView = async (c: Context<{ Bindings: Env }>) => {
  const { body } = render(New, { props: { #sing: {} } })
  return c.html(body)
}

const create = async (c: Context<{ Bindings: Env }>) => {
  const db = c.env.DB
  const #sing = await c.req.parseBody()
  
  const { success } = await db.prepare(
    'INSERT INTO #plural (${keys.join(', ')}) VALUES (${bindParams})'
  ).bind(
    ${insertBinds}
  ).run()

  if (success) {
    return c.redirect('/#plural')
  }
  
  return c.text('Error creating #plural', 500)
}

const edit = async (c: Context<{ Bindings: Env }>) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const result = await db.prepare('SELECT * FROM #plural WHERE id = ?').bind(id).first()
  
  if (!result) return c.notFound()
  
  const { body } = render(Edit, { props: { #sing: result } })
  return c.html(body)
}

const update = async (c: Context<{ Bindings: Env }>) => {
  const db = c.env.DB
  const id = c.req.param('id')
  const #sing = await c.req.parseBody()
  
  const { success } = await db.prepare(
    'UPDATE #plural SET ${setsParams} WHERE id = ?'
  ).bind(
    ${updateBinds}
  ).run()

  if (success) {
    return c.redirect(\`/#plural/\${id}\`)
  }
  
  return c.text('Error updating #plural', 500)
}

const destroy = async (c: Context<{ Bindings: Env }>) => {
  const db = c.env.DB
  const id = c.req.param('id')
  
  const { success } = await db.prepare('DELETE FROM #plural WHERE id = ?').bind(id).run()

  if (success) {
    return c.redirect('/#plural')
  }
  
  return c.text('Error deleting #plural', 500)
}

export const ${camelize(tableName + 'App', false)} = new Hono<{ Bindings: Env }>()
  .get('', index)
  .post('', create)
  .get('/new', newView)
  .get('/:id', show)
  .get('/:id/edit', edit)
  .post('/:id', update)
  .post('/:id/delete', destroy)
`
.replaceAll('#sing', singularize(tableName))
.replaceAll('#plural', tableName)
}

const generateIndexComponent = (tableName: string, rows: SchemaRow[]): string => HEADER_HTML + `<script>
  export let #plural = []
</script>

<div class="container">
  <h1>${titleize(tableName)} List</h1>
  <a href="/#plural/new" class="btn btn-primary">Create New</a>
  <table border="1" cellpadding="10">
    <thead>
      <tr>
        ${rows.map(r => `<th>${r.field}</th>`).join('\n        ')}
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      {#each #plural as #sing (#sing.id)}
        <tr>
          ${rows.map(r => `<td>{#sing.${r.field}}</td>`).join('\n          ')}
          <td>
            <a href="/#plural/{#sing.id}">View</a>
            <a href="/#plural/{#sing.id}/edit">Edit</a>
            <form action="/#plural/{#sing.id}/delete" method="post">
              <button type="submit">Delete</button>
            </form>
          </td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>
`
.replaceAll('#sing', singularize(tableName))
.replaceAll('#plural', tableName)

const generateShowComponent = (tableName: string, rows: SchemaRow[]): string => HEADER_HTML + `<script>
  export let #sing = {}
</script>

<div class="container">
  <h1>View ${titleize(tableName)}</h1>
  
  <div class="details">
    ${rows.map(r => `<div style="display: flex">
      <span style="min-width: 75px">${r.field}:</span>
      <span>{#sing.${r.field}}</span>
    </div>`).join('\n    ')}
  </div>
  
  <div class="actions">
    <a href="/#plural/{#sing.id}/edit" class="btn btn-primary">Edit</a>
    <a href="/#plural" class="btn btn-secondary">Back</a>
    <form action="/#plural/{#sing.id}/delete" method="post">
      <button type="submit" class="btn btn-danger">Delete</button>
    </form>
  </div>
</div>
`
.replaceAll('#sing', singularize(tableName))
.replaceAll('#plural', tableName)

const generateFormComponent = (tableName: string, formType: 'new' | 'edit', rows: SchemaRow[]): string => {
  const editable_rows = rows.filter(isEditableField)
  const [title, verb, action] = match(formType)
    .with("new", () => [titleize('Create ' + tableName), 'Create', `/#plural`])
    .with("edit", () => [titleize('Edit ' + tableName), 'Update', `/#plural/{#sing.id}`])
    .exhaustive()
  
  return HEADER_HTML + `<script>
  export let #sing = {}
</script>

<div class="container">
  <h1>${title}</h1>
  
  <form action="${action}" method="post">
    ${editable_rows.map(r => `<div class="form-group">
      <label for="${r.field}">${r.field}</label>
      <input 
        id="${r.field}"
        name="${r.field}"
        type="${getInputType(r.type)}"
        value={#sing.${r.field} || ''}
        ${r.attr.includes('required') ? 'required' : ''}
      />
    </div>`).join('\n    ')}
    
    <div class="actions">
      <button type="submit" class="btn btn-primary">${verb}</button>
      <a href="/#plural" class="btn btn-secondary">Cancel</a>
    </div>
  </form>
</div>
`
.replaceAll('#sing', singularize(tableName))
.replaceAll('#plural', tableName)

}

const main = async () => {
  const tables = await Bun
    .file('./schema.csv')
    .text()
    .then(_1 => parse_csv(_1) as Promise<SchemaRow[]>)
    .then(_1 => _1.groupBy("table"))

  if (Object.keys(tables).some(k => k !== tableize(k))) throw new Error("expect every table keyto be tablize")
  const sql = generateSQL(tables)

  await Bun.file('./migrations/0001_init.sql').write(sql)
  await Bun.file('./src/pages/.gitkeep').write('')
  
  for (const [tableName, rows] of Object.entries(tables)) {
    await Bun.file(`./src/pages/${tableName}/index.svelte`).write(generateIndexComponent(tableName, rows))
    await Bun.file(`./src/pages/${tableName}/show.svelte`).write(generateShowComponent(tableName, rows))
    await Bun.file(`./src/pages/${tableName}/new.svelte`).write(generateFormComponent(tableName, 'new', rows))
    await Bun.file(`./src/pages/${tableName}/edit.svelte`).write(generateFormComponent(tableName, 'edit', rows))
    await Bun.file(`./src/pages/${tableName}/controller.ts`).write(generateController(tableName, rows))
  }

  console.log("✅ Generated migrations/0001_init.sql")
  console.log("✅ Generated Svelte components in src/pages/")
  console.log("✅ Generated controllers in src/pages/")
  console.log(sql)
}

main().catch(console.error)
