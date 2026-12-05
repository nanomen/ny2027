import { readFile, writeFile } from 'node:fs/promises'
const source = new URL('../src/design/tokens.json', import.meta.url)
const output = new URL('../src/design/tokens.css', import.meta.url)
const tokens = JSON.parse(await readFile(source, 'utf8'))
function declarations(group, path = []) {
  return Object.entries(group).flatMap(([name, item]) => {
    const key = [...path, name]
    if (!('$value' in item)) return declarations(item, key)
    let value = String(item.$value)
    const alias = value.match(/^\{(.+)\}$/)
    if (alias) value = 'var(--ny-' + alias[1].replaceAll('.', '-') + ')'
    else if (item.$type === 'dimension')
      value = 'calc(' + parseFloat(value) + ' * var(--ny-u))'
    return '  --ny-' + key.join('-') + ': ' + value + ';'
  })
}
const css =
  '/* Generated from tokens.json by npm run tokens. */\n:root, .ny-widget {\n' +
  declarations(tokens).join('\n') +
  '\n}\n'
await writeFile(output, css)
