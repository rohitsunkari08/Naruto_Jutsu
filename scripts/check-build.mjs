import {stat, readFile} from 'node:fs/promises'
import assert from 'node:assert/strict'

const required = [
  'index.html', 'model.json', 'hand_landmarker.task', 'person.tflite',
  'automatic.json', 'guided.json', 'locate.onnx', 'encode.onnx',
  'ort-wasm-simd-threaded.wasm', 'assets/ort-wasm-simd-threaded.mjs',
  'wasm/vision_wasm_internal.js', 'wasm/vision_wasm_internal.wasm',
  'wasm/vision_wasm_nosimd_internal.js', 'wasm/vision_wasm_nosimd_internal.wasm',
]
for (const file of required) {
  const path = new URL('../dist/' + file, import.meta.url)
  const info = await stat(path)
  assert(info.isFile() && info.size > 0, 'Missing or empty ' + file)
  if (file.endsWith('.json')) JSON.parse(await readFile(path, 'utf8'))
}
console.log('Verified ' + required.length + ' required files in dist.')
