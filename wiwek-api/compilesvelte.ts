import * as Bun from 'bun'
import * as path from 'node:path'
import { compile } from 'svelte/compiler'
import { SveltePlugin } from 'bun-plugin-svelte'

async function main() {
  Bun.build({
    entrypoints: [...new Bun.Glob('./src/pages/**/*.svelte').scanSync('.')],
    outdir: './public/client',
    root: './src/pages',
    target: "browser",
    format: "esm",

    plugins: [
      SveltePlugin({
        forceSide: "client",
        development: false,
        compilerOptions: {
          
        }
      })
    ],
    splitting: true
  })
  // const files = Bun.argv.slice(2) .filter(s => s.endsWith(".svelte"))
  // console.log(files)
  // const fff = []
  // for (const filename of files) {

    
  //   let outfile = filename
  //     .replace(".svelte", ".js")
  //     .replace('/autocrud', '')
  //     .replace('/pages', '')
  //     .replace('/src', '/dist-svelte')
  //     .replace(/_/g, '/')
  //   let outfilemid = outfile.replace(".js", ".svelte.js")

  //   console.log(filename, outfile)
  //   const source = await Bun.file(filename).text()
  //   const res = compile(source, {
  //     filename,
  //     generate: "client",
  //     fragments: "html",
  //     sourcemap: undefined,
  //   })
  //   await Bun.write(outfilemid, res.js.code, { createPath: true })
  //   fff.push(outfilemid)
  //   await Bun.build({
  //     entrypoints: [outfilemid],
  //     target: "browser",
  //     outdir: path.dirname(outfile),
  //     naming: path.basename(outfile),
  //     splitting: true,
  //   })
  //   // await Bun.file(outfilemid).delete()
  // }

}

main().catch(console.error)