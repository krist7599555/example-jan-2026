import * as Bun from "bun"
import parse_csv from 'neat-csv'
import { match, P } from 'ts-pattern'
import { tableize, singularize, pluralize, titleize, camelize } from 'inflect-ts'
import "./polyfill"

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
    return this.rows.filter(isEditableField)
  }
  get editable_keys() {
    return this.rows.filter(isEditableField).map(r => r.field)
  }
  get typescript_interface() {
    const r = this.rows.mapJoin(',\n', r => `${r.field}: ${r.type_typescript}`)
    return this.literal`interface #model {\n${r.indent(2)}\n}`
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
      .replaceAll('#model-type', `App.${camelize(singularize(this.tableName))}`)
      .replaceAll('#models', camelize(pluralize(this.tableName)))
      .replaceAll('#model', camelize(singularize(this.tableName)))
      .replaceAll('#titles', titleize(pluralize(this.tableName)))
      .replaceAll('#title', titleize(singularize(this.tableName)))
  }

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


const generateController = (t: Table) => {
  const keys = t.editable_keys
  const bindParams = keys.map(() => '?').join(', ')
  const setsParams = keys.map(key => `${key} = ?`).join(', ')
  const insertBinds = keys.map(key => `#sing.${key}`).join(', ')
  const updateBinds = insertBinds

  const page_server_load_suffix = '}'
  const page_server_load_prefix = `${HEADER_JS}
import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
  
export const load: PageServerLoad = async ({ platform, params }) => {
  const db = platform!.env.DB;`

  const action_suffix = `} satisfies Actions;`
  const action_prefix = `import type { Actions } from './$types';
import { fail, redirect } from '@sveltejs/kit';

export const actions = {`



  return {
    new: {
      filepath: t.literal`./src/routes/#plural/new/+page.server.ts`,
      content: t.literal`
${page_server_load_prefix}
  const #sing = {} as #model-type
  return { #sing }
${page_server_load_suffix}
`
    },
    show: {
      filepath: t.literal`./src/routes/#plural/[id]/+page.server.ts`,
      content: t.literal`
${page_server_load_prefix}
  const id = params.id
  const #sing = await db.prepare('SELECT * FROM #plural WHERE id = ?').bind(id).first<#model-type>()
  if (!#sing) throw error(404, 'The requested item could not be found');
  return { #sing }
${page_server_load_suffix}

${action_prefix}
  edit: async ({ request, platform, params }) => {
    const db = await platform!.env.DB;
    const id = params.id
    const data = await request.formData();
    const #sing = {${keys.map(k => `${k}: data.get("${k}")`).join(', ')}}
    const { success } = await db
      .prepare('UPDATE #plural SET ${setsParams} WHERE id = ?')
      .bind(${updateBinds}, id)
      .run();
    return success 
      ? redirect(303, \`/#plural/\${id}\`)
      : fail(500, 'Error updating #plural')
  },
  destroy: async ({ request, platform, params }) => {
    const db = await platform!.env.DB;
    const id = params.id
    const { success } = await db.prepare('DELETE FROM #plural WHERE id = ?').bind(id).run<#model-type>()
    return success
      ? redirect(303, '/#plural')
      : fail(500, 'Error deleting #plural')
  }
${action_suffix}
`
    },
    edit: {
      filepath: t.literal`./src/routes/#plural/[id]/edit/+page.server.ts`,
      content: t.literal`
${page_server_load_prefix}
  const id = params.id
  const #sing = await db.prepare('SELECT * FROM #plural WHERE id = ?').bind(id).first<#model-type>()
  if (!#sing) throw error(404, 'The requested item could not be found');
  return { #sing }
${page_server_load_suffix}
`
    },
    index: {
      filepath: t.literal`./src/routes/#plural/+page.server.ts`,
      content: t.literal`
${page_server_load_prefix}
  const { results } = await db.prepare('SELECT * FROM #plural ORDER BY created_at DESC').all()
  return { #plural: results || [] }
${page_server_load_suffix}

${action_prefix}
  create: async ({ request, platform }) => {
    const db = await platform!.env.DB;
    const data = await request.formData();
    const #sing = {${keys.map(k => `${k}: data.get("${k}")`).join(', ')}}
    const { success } = await db
      .prepare('INSERT INTO #plural (${keys.join(', ')}) VALUES (${bindParams})')
      .bind(${insertBinds})
      .run<#model-type>();
    return success
      ? redirect(303, '/#plural')
      : fail(500, 'Error creating #plural')
  },
${action_suffix}
`
    }
  }

}

const generateIndexComponent = (t: Table): string => t.literal`${HEADER_HTML}
<script lang="ts">
import { get#models, delete#model } from '$lib/api.remote'
</script>

<div class="container">
  <h1>#titles List</h1>
  <a href="/#plural/new" class="btn btn-primary"> Create New </a>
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
            <a href="/#plural/{#sing.id}" class="btn btn-sm btn-primary">View</a>
            <a href="/#plural/{#sing.id}/edit" class="btn btn-sm">Edit</a>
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
  <h1>View #title {#sing.id}</h1>

  <div class="mt-2 space-y-1">
${t.rows.map(r => `
    <div class="flex">
      <span class="font-bold min-w-40">${r.field}</span>
      <span>{#sing.${r.field}}</span>
    </div>`).join('\n').indent(4)}
  </div>

  <div class="flex gap-2 mt-4">
    <a href="/#plural/{#sing.id}/edit" class="btn btn-primary">Edit</a>
    <a href="/#plural" class="btn">Back</a>
    <button type="submit" onclick={() => delete#model(#sing.id).then(() => goto('/#plural'))} class="btn btn-error">Delete</button>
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
      <a href="/#plural" class="btn">Cancel</a>
    </div>
  
  </form>
</div>
`
}

const generateDTs = (tt: Array<Table>) => {
  return `
declare global {
  namespace App {
${tt.mapJoin("\n", t => t.typescript_interface).indent(4)}
  }
}

export { }; `.trimStart()
}

const generateSchema = (tt: Array<Table>) => {
  let output = []
  output.push(`
import * as v from 'valibot';
`)
  for (const t of tt) {
    output.push(t.literal`
export const #modelSchema = v.object({
${t.rows.mapJoin(",\n", r => r.valibot).indent(2)}
}) satisfies v.GenericSchema<#model-type>
export const #modelCreateForm = v.omit(#modelSchema, ["id", "created_at", "updated_at"])
export const #modelUpdateForm = v.omit(#modelSchema, ["created_at", "updated_at"])
export type #modelType = v.InferInput<typeof #modelSchema>;
`)
  }
  return output.join("")
}

const generateRemote = (tt: Array<Table>) => {
  let output = []
  output.push(`
import { error, redirect } from '@sveltejs/kit';
import * as v from 'valibot';
import { command, form, query } from '$app/server';
import { db } from '$lib/server/database';
import * as s from '$lib/schema'

const helper = {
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
`)
  for (const t of tt) {
    output.push(t.literal`
// 
// --- #model Remote Function ---
// 

export const get#models = query(async () =>
  await db
    .prepare('SELECT * FROM #plural ORDER BY created_at DESC')
    .all<#model-type>()
    .then(helper.get_results)
)

export const get#model = query(v.number(), async (id) =>
  await db
    .prepare('SELECT * FROM #plural WHERE id = ?')
    .bind(id)
    .first<#model-type>()
    .then(helper.throw_if_nil(404, 'The requested #model could not be found'))
)

export const create#model = form(
  s.#modelCreateForm,
	async (#sing) =>
    await db
      .prepare('INSERT INTO #plural (${t.editable_keys.join(", ")}) VALUES (?, ?, ?)')
      .bind(${t.editable_keys.mapJoin(", ", k => `#sing.${k}`)})
      .run<s.#modelType>()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/#plural'))
);

export const update#model = form(
  s.#modelUpdateForm,
	async (#sing) =>
    await db
      .prepare('UPDATE #plural SET ${t.editable_keys.mapJoin(", ", k => `${k} = ?`)} WHERE id = ?')
      .bind(${t.editable_keys.mapJoin(", ", k => `#sing.${k}`)}, #sing.id)
      .run()
      .then(helper.throw_if_fail(500, 'Error creating users'))
      .then(() => redirect(303, '/#plural'))
);

export const delete#model = command(
  v.number(),
  async (id) =>
    await db
      .prepare('DELETE FROM #plural WHERE id = ?')
      .bind(id)
      .run<#model-type>()
      .then(helper.throw_if_fail(500, \`Error delete #sing(\${id})\`))
);
`)
  }
  return output.join('\n')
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
  await Bun.file('./src/routes/.gitkeep').write('')

  const tables_class = Object.entries(tables).map(([k, rs]) => new Table(k, rs));
  await Bun.file('./src/model.d.ts').write(generateDTs(tables_class))
  await Bun.file('./src/lib/schema.ts').write(generateSchema(tables_class))
  await Bun.file('./src/lib/api.remote.ts').write(generateRemote(tables_class))


  for (const [tableName, rows] of Object.entries(tables)) {
    const table = new Table(tableName, rows)
    await Bun.file(`./src/routes/${tableName}/+page.svelte`).write(generateIndexComponent(table))
    await Bun.file(`./src/routes/${tableName}/[id]/+page.svelte`).write(generateShowComponent(table))
    await Bun.file(`./src/routes/${tableName}/new/+page.svelte`).write(generateFormComponent(table, 'new'))
    await Bun.file(`./src/routes/${tableName}/[id]/edit/+page.svelte`).write(generateFormComponent(table, 'edit'))
    // for (const [method, { filepath, content }] of Object.entries(generateController(table))) {
    //   await Bun.file(filepath).write(content)
    // }
  }

  console.log("✅ Generated migrations/0001_init.sql")
  console.log("✅ Generated Svelte components in src/routes/")
  console.log("✅ Generated controllers in src/routes/")
  console.log(sql)
}

main().catch(console.error)
