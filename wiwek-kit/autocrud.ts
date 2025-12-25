import * as Bun from "bun"
import parse_csv from 'neat-csv'
import { match } from 'ts-pattern'
import { tableize, singularize, pluralize, titleize, camelize } from 'inflect-ts'
import "./polyfill"
import { $ } from 'zx'

interface SchemaRow {
  table: string
  field: string
  type: 'int' | 'text' | 'datetime'
  attr: 'primarykey' | 'autoincrement' | 'required' | 'unique' | `default(${string})` | `reference(${string}.${string})` | `${string}|${string}` | `${string}|${string}|${string}` | `${string}|${string}|${string}|${string}`
}

class Row implements SchemaRow {
  public table: SchemaRow["table"]
  public field: SchemaRow["field"]
  public type: SchemaRow["type"]
  public attr: SchemaRow["attr"]
  constructor(raw: SchemaRow) {
    this.table = raw.table
    this.field = raw.field
    this.type = raw.type
    this.attr = raw.attr
  }
  get type_sql() {
    return match(this.type)
      .with('int', () => 'INTEGER' as const)
      .with('text', () => 'TEXT' as const)
      .with('datetime', () => 'DATETIME' as const)
      .exhaustive()
  }
  get type_html_form() {
    return match(this.type)
      .with('int', () => 'number')
      .with('text', () => 'text')
      .with('datetime', () => 'datetime-local')
      .exhaustive()
  }
  get type_typescript() {
    return match(this.type)
      .with("int", () => "number")
      .with("text", () => "string")
      .with("datetime", () => "number")
      .exhaustive()
  }
  get valibot() {
    return match(this.type)
      .with("int", () => `${this.field}: v.number()`)
      .with("text", () => `${this.field}: v.string()`)
      .with("datetime", () => `${this.field}: v.number()`)
      .exhaustive()
  }
  get attr_sql() {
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
    return this.attr
      .split('|')
      .map(toSqlAttribute)
      .filter(Boolean)
      .join(' ')
  }
}

class Table {
  rows: Array<Row>
  tableName: string
  constructor(tableName: string, rows: SchemaRow[]) {
    this.tableName = tableize(pluralize(tableName))
    this.rows = rows.map(r => new Row(r))
  }
  get keys() {
    return this.rows.map(r => r.field)
  }
  get editable_rows() {
    return this.rows.filter(r => !["id", "created_at", "updated_at"].includes(r.field))
  }
  get editable_keys() {
    return this.editable_rows.map(r => r.field)
  }
  get typescript_interface() {
    const r = this.rows.mapJoin(',\n', r => `${r.field}: ${r.type_typescript}`)
    return this.literal`export interface #model {\n${r.indent(2)}\n}`
  }
  literal(strings: ReadonlyArray<string>, ...values: any[]) {
    let result = strings[0];
    values.forEach((value, i) => {
      result += `${value}`;
      result += strings[i + 1];
    });
    return result
      .replaceAll('#sing', singularize(this.tableName))
      .replaceAll('#plural', pluralize(this.tableName))
      .replaceAll('#endpoint', `/admin/${pluralize(this.tableName)}`)
      .replaceAll('#models', camelize(pluralize(this.tableName)))
      .replaceAll('#model', camelize(singularize(this.tableName)))
  }

}

const HEADER_JS = `/**
* This File is Auto Generated from ./autocrud.ts Do Not Edit
**/\n`

const HEADER_HTML = `<!--
  This File is Auto Generated from ./autocrud.ts Do Not Edit
-->\n`

const generateSQL = (tables: Array<Table>): string => {
  let sql = "-- Migration number: 0001 \t 2025-12-20T17:41:32.092Z\n"
  for (const t of tables) {
    sql += `CREATE TABLE IF NOT EXISTS ${t.tableName} (\n`
    const lines = t.rows.map(row => {
      return `${row.field} ${row.type_sql} ${row.attr_sql}`.trimEnd()
    })
    sql += lines.join(",\n").indent(2)
    sql += "\n);\n\n"
  }
  return sql.trim() + "\n"
}

const generateIndexComponent = (t: Table): string => t.literal`${HEADER_HTML}
<script lang="ts">
import { get#models, delete#model } from '$lib/api.remote'
</script>

<div class="container">
  <h1>#models List</h1>
  <a href="#endpoint/new" class="btn btn-primary"> Create New </a>
  <table class="table w-fit">
    <thead>
      <tr>
${t.rows.map(r => `<th>${r.field}</th>`).join('\n').indent(8)}
        <th>Actions</th>
      </tr>
    </thead>
    <tbody>
      {#each await get#models() as #sing (#sing.id)}
        <tr>
${t.rows.map(r => `<td>{#sing.${r.field}}</td>`).join('\n').indent(8)}
          <td class="flex">
            <a href="#endpoint/{#sing.id}" class="btn btn-sm btn-primary">View</a>
            <a href="#endpoint/{#sing.id}/edit" class="btn btn-sm">Edit</a>
            <button type="submit" onclick={() => delete#model(#sing.id).updates(get#models())} class="btn btn-sm btn-error">Delete</button>
          </td>
      </tr>
      {/each}
    </tbody>
  </table>
</div>
`

const generateShowComponent = (t: Table): string => t.literal`${HEADER_HTML}
<script lang="ts">
import { get#model, delete#model } from '$lib/api.remote'
import { page } from "$app/state"
import { goto } from '$app/navigation';

let #sing = await get#model(+page.params.id!)
</script>

<div>
  <h1>View #model {#sing.id}</h1>

  <div class="mt-2 space-y-1">
${t.rows.map(r => `
    <div class="flex">
      <span class="font-bold min-w-40">${r.field}</span>
      <span>{#sing.${r.field}}</span>
    </div>`).join('\n').indent(4)}
  </div>

  <div class="flex gap-2 mt-4">
    <a href="#endpoint/{#sing.id}/edit" class="btn btn-primary">Edit</a>
    <a href="#endpoint" class="btn">Back</a>
    <button type="submit" onclick={() => delete#model(#sing.id).then(() => goto('#endpoint'))} class="btn btn-error">Delete</button>
  </div>

</div>
`

const generateFormComponent = (t: Table, formType: 'new' | 'edit'): string => {
  const [h1, remote_form, init, rows] = match(formType)
    .with("new", () => ['New #model', 'create#model', '', [...t.editable_rows]] as const)
    .with("edit", () => ['Edit #model {#sing.id}', 'update#model', 'let #sing = await get#model(+page.params.id!)', [t.rows.find(r => r.field === "id")!, ...t.editable_rows]] as const)
    .exhaustive()

  return t.literal`${HEADER_HTML}
<script lang="ts">
import { get#model, ${remote_form} as form } from '$lib/api.remote'
import { page } from "$app/state"
${init}
</script>

<div>
  <h1>${h1}</h1>

  <form {...form} class="mt-2">
${rows.map(r => `
    <div>
      <label for="${r.field}" class="block">${r.field}</label>
      <input 
        {...form.fields.${r.field}.as('${r.type_html_form}')}
        ${formType === "new" ? "" : `value={#sing?.${r.field}}`}
        ${r.field === "id" || r.attr.includes('required') ? 'required' : ''}
        ${r.field === "id" ? "readonly" : ""}
        class="input"
      />
    </div>`).join('\n').indent(2)}

    <div class="mt-4">
      <button type="submit" class="btn btn-primary">${titleize(formType)}</button>
      <a href="#endpoint" class="btn">Cancel</a>
    </div>
  
  </form>
</div>
`
}

const generateTypescriptInterface = (tt: Array<Table>) => {
  return `${HEADER_JS}\n${tt.mapJoin("\n", t => t.typescript_interface)}`
}

const generateSchema = (tt: Array<Table>) => {
  let output = []
  output.push(`${HEADER_JS}
import * as v from 'valibot';
import type * as M from './model'
`)
  for (const t of tt) {
    output.push(t.literal`
export const #singSchema = v.object({
${t.rows.mapJoin(",\n", r => r.valibot).indent(2)}
}) satisfies v.GenericSchema<M.#model>
export const #singCreateFormSchema = v.omit(#singSchema, ["id", "created_at", "updated_at"])
export const #singUpdateFormSchema = v.omit(#singSchema, ["created_at", "updated_at"])
`)
  }
  return output.join("")
}

const generateRemoteFunction = (tt: Array<Table>) => {
  let output = `${HEADER_JS}
import { error, redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { command, form, query } from '$app/server';
import { db } from '$lib/server/database';
import * as s from '$lib/schema'
import type * as M from '$lib/model'


const h = {
  throw_if_nil: (status: number, error_message: string) => <T>(res: T | undefined | null) => {
    if (!res) throw error(status, error_message);
    return res as T;
  },
  throw_if_fail: (status: number, error_message: string) => <T extends { success: boolean }>(res: T): T => {
    if (!res.success) throw error(status, error_message);
    return res
  },
  get_results: <T extends { results: any }>(res: T): T["results"] => {
    return res.results
  },
}
`
  for (const t of tt) {
    output += t.literal`
// 
// --- #model Remote Function ---
// 

export const get#models = query(async () =>
  await db()
    .prepare('SELECT * FROM #plural ORDER BY created_at DESC')
    .all<M.#model>()
    .then(h.get_results)
)

export const get#model = query(v.number(), async (id) =>
  await db()
    .prepare('SELECT * FROM #plural WHERE id = ?')
    .bind(id)
    .first<M.#model>()
    .then(h.throw_if_nil(404, 'The requested #model could not be found'))
)

export const create#model = form(
  s.#singCreateFormSchema,
	async (#sing) =>
    await db()
      .prepare('INSERT INTO #plural (${t.editable_keys.join(", ")}) VALUES (?, ?, ?)')
      .bind(${t.editable_keys.mapJoin(", ", k => `#sing.${k}`)})
      .run<M.#model>()
      .then(h.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '#endpoint'))
);

export const update#model = form(
  s.#singUpdateFormSchema,
	async (#sing) =>
    await db()
      .prepare('UPDATE #plural SET ${t.editable_keys.mapJoin(", ", k => `${k} = ?`)} WHERE id = ?')
      .bind(${t.editable_keys.mapJoin(", ", k => `#sing.${k}`)}, #sing.id)
      .run()
      .then(h.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '#endpoint'))
);

export const delete#model = command(
  v.number(),
  async (id) =>
    await db()
      .prepare('DELETE FROM #plural WHERE id = ?')
      .bind(id)
      .run<M.#model>()
      .then(h.throw_if_fail(500, \`Error delete #sing(\${id})\`))
);
`.trimStart()
  }
  return output;
}

const main = async () => {
  const tables = await Bun
    .file('./schema.csv')
    .text()
    .then(_1 => parse_csv(_1) as Promise<SchemaRow[]>)
    .then(_1 => _1.groupBy("table"))

  const tables_class = Object.entries(tables).map(([k, rs]) => new Table(k, rs));
  const write = async (filepath: string, content: string) => {
    await Bun.file(filepath).write(content)
    if (filepath.endsWith(".ts") || filepath.endsWith(".svelte")) {
      // await $`bun prettier ${filepath} --write`
    }
    console.log(`✅ Generated ${filepath}`)
  }

  await write('./migrations/0001_init.sql', generateSQL(tables_class))
  await write('./src/routes/.gitkeep', '')

  await write('./src/lib/model.ts', generateTypescriptInterface(tables_class))
  await write('./src/lib/schema.ts', generateSchema(tables_class))
  await write('./src/lib/api.remote.ts', generateRemoteFunction(tables_class))
  await $`bun prettier ./src/lib/ --write`

  const opt = ["skip-svelte"]
  if (!opt.includes("skip-svelte")) {
    for (const [tableName, rows] of Object.entries(tables)) {
      const table = new Table(tableName, rows)
      await write(`./src/routes/admin/${tableName}/+page.svelte`, generateIndexComponent(table))
      await write(`./src/routes/admin/${tableName}/new/+page.svelte`, generateFormComponent(table, 'new'))
      await write(`./src/routes/admin/${tableName}/[id]/+page.svelte`, generateShowComponent(table))
      await write(`./src/routes/admin/${tableName}/[id]/edit/+page.svelte`, generateFormComponent(table, 'edit'))
    }
    await $`bun prettier ./src/routes/admin/ --write`
  }

  console.log("✅ Generated Done")
  await $`bun run prepare`
}

main().catch(console.error)
