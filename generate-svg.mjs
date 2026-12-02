import fs from 'node:fs'

const SVG_NS = ['http:/', '/www.w3.org', '/2000/svg'].join('')

const resultsDir = new URL('./results/', import.meta.url)
fs.mkdirSync(resultsDir, { recursive: true })

const raw = fs.readFileSync(new URL('./last-benchmark.json', resultsDir), 'utf8')
const data = JSON.parse(raw)

const escapeXml = (str) =>
  String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')

const width = 920
const rowHeight = 58
const headerHeight = 105
const footerHeight = 70
const baselines = data.baselines ?? []
const separatorGap = baselines.length > 0 ? 18 : 0
const height = headerHeight + (data.results.length + baselines.length) * rowHeight + separatorGap + footerHeight

const maxOps = Math.max(...data.results.map((r) => Number(r['ops/sec']) || 0), 1)
const barMaxWidth = 240
const barStartX = 435
const iterations = Number(data.iterations) || 5000
const fastestUsPerIter = (Number(data.results.at(0)['Best Time (ms)']) / iterations) * 1000

const rowsSvg = data.results
  .map((r, idx) => {
    const usPerIter = (Number(r['Best Time (ms)']) / iterations) * 1000
    const deltaUs = usPerIter - fastestUsPerIter
    const deltaColor =
      deltaUs < 10 ? '#8b949e' : deltaUs <= 30 ? '#f59e0b' : '#f87171'
    const deltaSpan =
      r.Rank > 1
        ? ` | <tspan fill="${ deltaColor }">+${ deltaUs.toFixed(2) } μs/it</tspan>`
        : ''

    const y = headerHeight + idx * rowHeight
    const isFirst = r.Rank === 1
    const opsVal = Number(r['ops/sec']) || 0
    const barWidth = Math.max(8, Math.round((opsVal / maxOps) * barMaxWidth))
    const barColor = isFirst
      ? '#10b981'
      : idx === 1
        ? '#3b82f6'
        : idx === 2
          ? '#6366f1'
          : '#64748b'
    const rowBg = idx % 2 === 0 ? '#161b22' : '#0d1117'
    const rankColor = isFirst ? '#10b981' : '#8b949e'
    const fontWeight = isFirst ? '700' : '500'

    const titleText = r.Version ? `${ r.Engine } ${ r.Version }` : r.Engine
    const netAlloc = r['Net Alloc (B/iter)'] ?? r['Alloc (B/iter)']
    const subtitle = `hard(): ${ r['hard() calls'] } | Net: ${ netAlloc } B/it | Ret: ${ Number(r['Retained (B/iter)']).toFixed(3) } B/it`

    return [
      `  <g transform="translate(0, ${ y })">`,
      `    <rect x="20" y="2" width="${ width - 40 }" height="${ rowHeight - 6 }" rx="8" fill="${ rowBg }" />`,
      `    <text x="42" y="34" fill="${ rankColor }" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="15" font-weight="700">#${ escapeXml(r.Rank) }</text>`,
      `    <text x="80" y="27" fill="#f0f6fc" font-family="'DejaVu Sans', 'Inter', 'Liberation Sans', sans-serif" font-size="14" font-weight="${ fontWeight }">${ escapeXml(titleText) }</text>`,
      `    <text x="80" y="45" fill="#8b949e" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="11">${ escapeXml(subtitle) }${ deltaSpan }</text>`,
      `    <rect x="${ barStartX }" y="21" width="${ barMaxWidth }" height="12" rx="4" fill="#21262d" />`,
      `    <rect x="${ barStartX }" y="21" width="${ barWidth }" height="12" rx="4" fill="${ barColor }" />`,
      `    <text x="${ barStartX + barMaxWidth + 16 }" y="32" fill="#f0f6fc" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="13" font-weight="700">${ escapeXml(opsVal.toLocaleString('en-US')) } ops/s</text>`,
      `    <text x="${ width - 38 }" y="32" text-anchor="end" fill="${ rankColor }" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="13" font-weight="700">${ escapeXml(r.Ratio) }</text>`,
      `  </g>`,
    ].join('\n')
  })
  .join('\n')

const baselinesSvg = baselines
  .map((r, idx) => {
    const y = headerHeight + data.results.length * rowHeight + separatorGap + idx * rowHeight
    const opsVal = Number(r['ops/sec']) || 0
    const barWidth = Math.max(8, Math.min(barMaxWidth, Math.round((opsVal / maxOps) * barMaxWidth)))
    const ratioText = `${ (Number(r['Best Time (ms)']) / Number(data.results.at(0)['Best Time (ms)'])).toFixed(2) }×`
    const titleText = r.Version ? `${ r.Engine } (${ r.Version })` : r.Engine
    const netAlloc = r['Net Alloc (B/iter)'] ?? r['Alloc (B/iter)']
    const subtitle = `hard(): ${ r['hard() calls'] } | Net: ${ netAlloc } B/it | Ret: ${ Number(r['Retained (B/iter)']).toFixed(3) } B/it`

    return [
      `  <g transform="translate(0, ${ y })">`,
      `    <rect x="20" y="2" width="${ width - 40 }" height="${ rowHeight - 6 }" rx="8" fill="#161b22" stroke="#30363d" stroke-dasharray="4,3" stroke-width="1" />`,
      `    <text x="42" y="34" fill="#8b949e" font-family="'DejaVu Sans Mono', monospace" font-size="13" font-weight="700">REF</text>`,
      `    <text x="80" y="27" fill="#c9d1d9" font-family="'DejaVu Sans', sans-serif" font-size="14" font-style="italic">${ escapeXml(titleText) }</text>`,
      `    <text x="80" y="45" fill="#8b949e" font-family="'DejaVu Sans Mono', monospace" font-size="11">${ escapeXml(subtitle) }</text>`,
      `    <rect x="${ barStartX }" y="21" width="${ barMaxWidth }" height="12" rx="4" fill="#21262d" />`,
      `    <rect x="${ barStartX }" y="21" width="${ barWidth }" height="12" rx="4" fill="#484f58" />`,
      `    <text x="${ barStartX + barMaxWidth + 16 }" y="32" fill="#c9d1d9" font-family="'DejaVu Sans Mono', monospace" font-size="13" font-weight="700">${ escapeXml(opsVal.toLocaleString('en-US')) } ops/s</text>`,
      `    <text x="${ width - 38 }" y="32" text-anchor="end" fill="#8b949e" font-family="'DejaVu Sans Mono', monospace" font-size="13">${ escapeXml(ratioText) }</text>`,
      `  </g>`,
    ].join('\n')
  })
  .join('\n')

const headerSub1 = `Node.js ${ data.nodeVersion } (${ data.platform }) | ${ data.cpuModel }`
const headerSub2 = `${ data.iterations.toLocaleString('en-US') } iterations x ${ data.samples } runs (Best Time after JIT warmup) | Higher ops/s is better`
const footerLine1 = `Generated: ${ data.timestamp } | Graph: A,B -> C,D -> E,F -> G -> H,I,J (hard = fib(18))`

const svgContent = [
  `<?xml version="1.0" encoding="UTF-8"?>`,
  `<svg xmlns="${ SVG_NS }" width="${ width }" height="${ height }" viewBox="0 0 ${ width } ${ height }">`,
  `  <rect width="${ width }" height="${ height }" rx="12" fill="#0d1117" stroke="#30363d" stroke-width="1.5" />`,
  `  <text x="32" y="38" fill="#f0f6fc" font-family="'DejaVu Sans', 'Inter', 'Liberation Sans', sans-serif" font-size="20" font-weight="700">$bog_collider Benchmark - Throughput &amp; Memory</text>`,
  `  <text x="32" y="62" fill="#8b949e" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="12">${ escapeXml(headerSub1) }</text>`,
  `  <text x="32" y="82" fill="#8b949e" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="12">${ escapeXml(headerSub2) }</text>`,
  rowsSvg,
  baselines.length > 0
    ? `  <line x1="20" y1="${ headerHeight + data.results.length * rowHeight + 7 }" x2="${ width - 20 }" y2="${ headerHeight + data.results.length * rowHeight + 7 }" stroke="#30363d" stroke-dasharray="4,4" stroke-width="1" />`
    : '',
  baselinesSvg,
  `  <text x="32" y="${ height - 36 }" fill="#6e7681" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="11">${ escapeXml(footerLine1) }</text>`,
  `  <text x="32" y="${ height - 18 }" fill="#6e7681" font-family="'DejaVu Sans Mono', 'JetBrains Mono', 'Fira Code', 'Liberation Mono', monospace" font-size="11">Delta vs #1: <tspan fill="#8b949e">&lt;10 μs noise</tspan> | <tspan fill="#f59e0b">10–30 μs minor overhead</tspan> | <tspan fill="#f87171">&gt;30 μs extra hard() calls</tspan></text>`,
  `</svg>`,
].join('\n') + '\n'

const svgPath = new URL('./last-benchmark.svg', resultsDir)
fs.writeFileSync(svgPath, svgContent, 'utf8')
console.log('Диаграмма ./results/last-benchmark.svg успешно сгенерирована!')

process.exit(0)
