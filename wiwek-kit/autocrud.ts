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

class Table {
  constructor(public tableName: string, public rows: SchemaRow[]) {
    tableName = tableize(pluralize(tableName))
  }
  get editable_keys() {
    return this.rows.filter(isEditableField).map(r => r.field)
  }
  literal(strings: ReadonlyArray<string>, ...values: any[]) {
    let result = strings[0];
    values.forEach((value, i) => {
      result += `${value}`;
      result += strings[i + 1];
    });
    return result
      .replace('#sing', singularize(this.tableName))
      .replace('#plural', pluralize(this.tableName))
      .replace('#model-type', `App.${camelize(singularize(this.tableName))}`)
      .replace('#title', titleize(this.tableName))
  }

}

const HEADER_JS = `/**
* TODO fix this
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

const generateController = (tableName: string, rows: SchemaRow[]) => {
  const keys = rows.filter(isEditableField).map(r => r.field)
  const bindParams = keys.map(() => '?').join(', ')
  const setsParams = keys.map(key => `${key} = ?`).join(', ')
  const insertBinds = keys.map(key => `#sing.${key}`).join(', ')
  const updateBinds = keys.map(key => `#sing.${key}`).join(', ') + ', id'
  const modelName = `App.${camelize(singularize(tableName))}`

  const LOAD_BASE = (str: string) => HEADER_JS + `
import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
  

export const load: PageServerLoad = async ({ platform, params }) => {
  const db = platform!.env.DB;
  ${str}
};
  
`
    .replaceAll('#sing', singularize(tableName))
    .replaceAll('#plural', tableName)

  return {
    new: {
      filepath: `./src/routes/${tableName}/new/+page.server.ts`,
      content: LOAD_BASE(`return { #sing: {} }`)
    },
    show: {
      filepath: `./src/routes/${tableName}/[id]/+page.server.ts`,
      content: LOAD_BASE(`const id = params.id
  const #sing = await db.prepare('SELECT * FROM #plural WHERE id = ?').bind(id).first<${modelName}>()
  if (!#sing) error(404, 'The requested item could not be found');
  return { #sing }`) + `
  import type { Actions } from './$types';
  import { fail, redirect } from '@sveltejs/kit';

  export const actions = {
    edit: async ({ request, platform, params }) => {
      const db = await platform!.env.DB;
      const id = params.id
      const data = await request.formData();
      const #sing = {${keys.map(k => `${k}: data.get("${k}")`).join(', ')}}
      const { success } = await db
        .prepare('UPDATE #plural SET ${setsParams} WHERE id = ?')
        .bind(${updateBinds})
        .run();
      if (success) {
        return redirect(303, \`/#plural/\${id}\`)
      }
      fail(500, 'Error updating #plural')
    },
    destroy: async ({ request, platform, params }) => {
      const db = await platform!.env.DB;
      const id = params.id
      const { success } = await db.prepare('DELETE FROM #plural WHERE id = ?').bind(id).run<${modelName}>()
      if (success) {
        return redirect(303, '/#plural')
      }
      fail(500, 'Error deleting #plural')
    }



  } satisfies Actions;
  
  ` .replaceAll('#sing', singularize(tableName))
          .replaceAll('#plural', tableName)
    },
    edit: {
      filepath: `./src/routes/${tableName}/[id]/edit/+page.server.ts`,
      content: LOAD_BASE(`const id = params.id
    const #sing = await db.prepare('SELECT * FROM #plural WHERE id = ?').bind(id).first<${modelName}>()
    if (!#sing) error(404, 'The requested item could not be found');
    return { #sing }`)
    },
    index: {
      filepath: `./src/routes/${tableName}/+page.server.ts`,
      content: LOAD_BASE(`const { results } = await db.prepare('SELECT * FROM #plural ORDER BY created_at DESC').all()
    return { #plural: results || [] }`) + `
  import type { Actions } from './$types';
  import { fail, redirect } from '@sveltejs/kit';

  export const actions = {
    create: async ({ request, platform }) => {
      const db = await platform!.env.DB;
      const data = await request.formData();
      const #sing = {${keys.map(k => `${k}: data.get("${k}")`).join(', ')}}
      const { success } = await db
        .prepare('INSERT INTO #plural (${keys.join(', ')}) VALUES (${bindParams})')
        .bind(${insertBinds})
        .run<${modelName}>();
      if (success) {
        redirect(303, '/#plural')
      }
      return { success: true, message: 'Error creating #plural', status: 500 }
    },
  } satisfies Actions;
  
  ` .replaceAll('#sing', singularize(tableName))
          .replaceAll('#plural', tableName)
    }
  }

}

const generateIndexComponent = (tableName: string, rows: SchemaRow[]): string => HEADER_HTML + `<script lang="ts">
import type { PageProps } from './$types';

let { data }: PageProps = $props();
let #plural = $derived(data.#plural);
</script>

<div class="container">
  <h1>${titleize(tableName + ' List')}</h1>
  <a href="/#plural/new" class="btn btn-primary"> Create New </a>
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
            <a href="/#plural/{#sing.id}"> View </a>
            <a href="/#plural/{#sing.id}/edit"> Edit </a>
            <form action="/#plural/{#sing.id}?/destroy" method="post">
              <button type="submit"> Delete </button>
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

const generateShowComponent = (tableName: string, rows: SchemaRow[]): string => HEADER_HTML + `<script lang="ts">
import type { PageProps } from './$types';

let { data }: PageProps = $props();
let #sing = $derived(data.#sing);
</script>

<div class="container">
  <h1>View ${titleize(tableName)} </h1>

    <div class="details">
      ${rows.map(r => `<div style="display: flex">
    <span style="min-width: 75px">${r.field}:</span>
    <span>{#sing.${r.field}}</span>
  </div>`).join('\n    ')}
</div>

<div class="actions">
  <a href="/#plural/{#sing.id}/edit" class="btn btn-primary"> Edit </a>
  <a href="/#plural" class="btn btn-secondary"> Back </a>
    <form action="/#plural/{#sing.id}?/destroy" method="post">
      <button type="submit" class="btn btn-danger"> Delete </button>
    </form>
  </div>
</div>
              `
  .replaceAll('#sing', singularize(tableName))
  .replaceAll('#plural', tableName)

const generateFormComponent = (tableName: string, formType: 'new' | 'edit', rows: SchemaRow[]): string => {
  const editable_rows = rows.filter(isEditableField)
  const [title, verb, action] = match(formType)
    .with("new", () => [titleize('Create ' + tableName), 'Create', `/#plural?/create`])
    .with("edit", () => [titleize('Edit ' + tableName), 'Update', `/#plural/{#sing.id}?/edit`])
    .exhaustive()

  return HEADER_HTML + `<script lang="ts">
import type { PageProps } from './$types';

let { data }: PageProps = $props();
let #sing = $derived(data.#sing);
</script>

<div class="container">
  <h1>${title} </h1>

  <form action="${action}" method="post">
    ${editable_rows.map(r => `
      <div class="form-group">
        <label for="${r.field}">${r.field}</label>
        <input 
          id="${r.field}"
          name="${r.field}"
          type="${getInputType(r.type)}"
          value={#sing.${r.field} || ''}
          ${r.attr.includes('required') ? 'required' : ''}
        />
      </div>`).join('\n    ')
    }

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

const generateDTs = (tables: Record<string, SchemaRow[]>) => {
  return `declare global {
  namespace App {
${Object.entries(tables).map(([tableName, rows]) => `    interface ${camelize(singularize(tableName))} {\n`
    +
    rows.map(r => `      ${r.field}: ${r.type.replace("int", "number").replace("text", "string").replace("datetime", "number")}`).join(',\n')
    + '\n    }\n').join('\n')}
  }
}

export { };`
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
  await Bun.file('./src/model.d.ts').write(generateDTs(tables))


  for (const [tableName, rows] of Object.entries(tables)) {
    await Bun.file(`./src/routes/${tableName}/+page.svelte`).write(generateIndexComponent(tableName, rows))
    await Bun.file(`./src/routes/${tableName}/[id]/+page.svelte`).write(generateShowComponent(tableName, rows))
    await Bun.file(`./src/routes/${tableName}/new/+page.svelte`).write(generateFormComponent(tableName, 'new', rows))
    await Bun.file(`./src/routes/${tableName}/[id]/edit/+page.svelte`).write(generateFormComponent(tableName, 'edit', rows))
    for (const [method, { filepath, content }] of Object.entries(generateController(tableName, rows))) {
      await Bun.file(filepath).write(content)
    }
  }

  console.log("✅ Generated migrations/0001_init.sql")
  console.log("✅ Generated Svelte components in src/routes/")
  console.log("✅ Generated controllers in src/routes/")
  console.log(sql)
}

main().catch(console.error)
