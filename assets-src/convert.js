/**
 * 素材后处理：PNG -> WebP（质量 80），并输出体积对比表
 * 用法：node convert.js
 */
const sharp = require('sharp')
const fs = require('fs')
const path = require('path')

const RAW = path.resolve(__dirname, 'raw')
const OUT = path.resolve(__dirname, '../uni/static/images')

const files = [
  ['banner-lost.png', 'banner-lost.webp'],
  ['banner-activity.png', 'banner-activity.webp'],
  ['banner-course.png', 'banner-course.webp'],
  ['activity-1.png', 'activity-1.webp'],
  ['activity-2.png', 'activity-2.webp'],
  ['activity-3.png', 'activity-3.webp'],
  ['activity-4.png', 'activity-4.webp'],
  ['activity-5.png', 'activity-5.webp'],
  ['activity-6.png', 'activity-6.webp']
]

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const rows = []
  let before = 0
  let after = 0

  for (const [src, dest] of files) {
    const input = path.join(RAW, src)
    if (!fs.existsSync(input)) {
      console.log(`跳过（不存在）: ${src}`)
      continue
    }
    const output = path.join(OUT, dest)
    await sharp(input).resize({ width: 1200, withoutEnlargement: true }).webp({ quality: 80 }).toFile(output)
    const b = fs.statSync(input).size
    const a = fs.statSync(output).size
    before += b
    after += a
    rows.push({ 文件: dest, 优化前KB: Math.round(b / 1024), 优化后KB: Math.round(a / 1024), 压缩率: `${Math.round((1 - a / b) * 100)}%` })
  }

  console.table(rows)
  console.log(`合计：${Math.round(before / 1024)} KB -> ${Math.round(after / 1024)} KB，压缩率 ${Math.round((1 - after / before) * 100)}%`)
  fs.writeFileSync(path.resolve(__dirname, 'image-optimize-report.json'), JSON.stringify({ rows, before, after }, null, 2))
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})