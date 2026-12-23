// Copy the exact WebAssembly runtimes selected by package-lock.json.
import { copyFile, mkdir } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
async function copy(from, to) {
  const dest = resolve(root, 'public', to)
  await mkdir(dirname(dest), {recursive: true})
  await copyFile(resolve(root, 'node_modules', from), dest)
}
for (const suffix of ['internal', 'nosimd_internal']) {
  for (const extension of ['js', 'wasm']) {
    const name = 'wasm/vision_wasm_' + suffix + '.' + extension
    await copy('@mediapipe/tasks-vision/' + name, name)
  }
}
const ort = 'ort-wasm-simd-threaded'
await copy('onnxruntime-web/dist/' + ort + '.mjs', 'assets/' + ort + '.mjs')
await copy('onnxruntime-web/dist/' + ort + '.wasm', ort + '.wasm')
