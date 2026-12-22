// Prints the last assistant score, with every miss.
import { readFileSync } from 'node:fs'
const { summary, rows } = JSON.parse(readFileSync('test-results/assistant.json', 'utf8'))
console.log(JSON.stringify(summary, null, 1))
for (const r of rows.filter((r) => r.wrong.length)) console.log(`✗ [${r.set}/${r.kind}] ${r.say}\n    ${r.answer}\n    used ${r.used?.join(', ') || 'nothing'}; ${r.wrong.join('; ')}`)
