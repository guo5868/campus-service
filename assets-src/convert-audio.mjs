/**
 * 音频后处理：WAV -> MP3（96kbps，单声道）
 * 使用纯 JS 的 lamejs 编码，不依赖 ffmpeg 二进制
 * 用法：node convert-audio.mjs
 */
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Mp3Encoder } from '@breezystack/lamejs'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function readWav(file) {
  const buf = fs.readFileSync(file)
  if (buf.toString('ascii', 0, 4) !== 'RIFF' || buf.toString('ascii', 8, 12) !== 'WAVE') {
    throw new Error('不是合法的 WAV 文件')
  }
  let offset = 12
  let fmt = null
  let data = null
  while (offset < buf.length - 8) {
    const id = buf.toString('ascii', offset, offset + 4)
    const size = buf.readUInt32LE(offset + 4)
    const body = offset + 8
    if (id === 'fmt ') {
      fmt = {
        audioFormat: buf.readUInt16LE(body),
        channels: buf.readUInt16LE(body + 2),
        sampleRate: buf.readUInt32LE(body + 4),
        bitsPerSample: buf.readUInt16LE(body + 14)
      }
    } else if (id === 'data') {
      data = buf.subarray(body, body + size)
    }
    offset = body + size + (size % 2)
  }
  if (!fmt || !data) throw new Error('WAV 缺少 fmt 或 data 块')
  return { fmt, data }
}

function toMonoInt16(fmt, data) {
  const { channels, bitsPerSample } = fmt
  const bytesPerSample = bitsPerSample / 8
  const frameCount = Math.floor(data.length / (bytesPerSample * channels))
  const out = new Int16Array(frameCount)
  for (let i = 0; i < frameCount; i += 1) {
    let sum = 0
    for (let c = 0; c < channels; c += 1) {
      const pos = (i * channels + c) * bytesPerSample
      let v = 0
      if (bitsPerSample === 16) v = data.readInt16LE(pos)
      else if (bitsPerSample === 8) v = (data.readUInt8(pos) - 128) * 256
      else if (bitsPerSample === 24) v = data.readIntLE(pos, 3) >> 8
      else if (bitsPerSample === 32) v = data.readInt32LE(pos) >> 16
      sum += v
    }
    out[i] = Math.max(-32768, Math.min(32767, Math.round(sum / channels)))
  }
  return out
}

function encodeMp3(samples, sampleRate, kbps = 96) {
  const encoder = new Mp3Encoder(1, sampleRate, kbps)
  const blockSize = 1152
  const chunks = []
  for (let i = 0; i < samples.length; i += blockSize) {
    const slice = samples.subarray(i, i + blockSize)
    const buf = encoder.encodeBuffer(slice)
    if (buf.length > 0) chunks.push(Buffer.from(buf))
  }
  const tail = encoder.flush()
  if (tail.length > 0) chunks.push(Buffer.from(tail))
  return Buffer.concat(chunks)
}

const input = path.resolve(__dirname, 'raw/activity-intro.wav')
const output = path.resolve(__dirname, '../uni/static/audio/activity-intro.mp3')
fs.mkdirSync(path.dirname(output), { recursive: true })

const { fmt, data } = readWav(input)
const samples = toMonoInt16(fmt, data)
const mp3 = encodeMp3(samples, fmt.sampleRate, 96)
fs.writeFileSync(output, mp3)

const inKB = Math.round(fs.statSync(input).size / 1024)
const outKB = Math.round(fs.statSync(output).size / 1024)
const seconds = Math.round(samples.length / fmt.sampleRate)
console.log(`音频参数：${fmt.channels} 声道 / ${fmt.sampleRate}Hz / ${fmt.bitsPerSample}bit / 时长约 ${seconds}s`)
console.log(`优化：${inKB} KB (WAV) -> ${outKB} KB (MP3 96kbps 单声道)，压缩率 ${Math.round((1 - outKB / inKB) * 100)}%`)
fs.writeFileSync(
  path.resolve(__dirname, 'audio-optimize-report.json'),
  JSON.stringify({ inputKB: inKB, outputKB: outKB, seconds, sampleRate: fmt.sampleRate, channels: fmt.channels }, null, 2)
)