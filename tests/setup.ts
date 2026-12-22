import { readFileSync, readdirSync } from 'node:fs'
import { getPlatformProxy } from 'wrangler'
import type { Env } from '../src/data'

/** An empty, real D1 database in memory. The AI model is only connected when a test asks for it. */
export async function freshDatabase(withAi = false): Promise<[D1Database, () => Promise<void>, Ai | undefined]> {
  const proxy = await getPlatformProxy<Env>({ persist: false, remoteBindings: withAi })
  for (const file of readdirSync('migrations').sort()) {
    const sql = readFileSync(`migrations/${file}`, 'utf8').replace(/--.*$/gm, '')
    // Triggers hold semicolons of their own.
    for (const statement of sql.match(/\s*CREATE TRIGGER[\s\S]*?END;|[^;]+;/g) ?? []) if (statement.trim()) await proxy.env.DB.prepare(statement.trim()).run()
  }
  return [proxy.env.DB, proxy.dispose, withAi ? proxy.env.AI : undefined]
}
