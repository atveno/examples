// Look for opcodes that Atveno does not have. Usage: node check-london.js <address | artifact.json | 0x bytecode>
//
// Atveno runs the London instruction set. A contract built for a later target stops when it reaches one of these
// opcodes and uses up the gas of the transaction.
import { existsSync, readFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'
import { RPC_URL, run } from './network.js'

const LATER_OPCODES = {
  0x1e: 'CLZ',
  0x49: 'BLOBHASH',
  0x4a: 'BLOBBASEFEE',
  0x5c: 'TLOAD',
  0x5d: 'TSTORE',
  0x5e: 'MCOPY',
  0x5f: 'PUSH0',
}

// solc appends metadata to the code of every contract, and a contract that creates others carries theirs as well. It is
// data, not code, and the hash in it can contain any byte. These are the fields that solc has used since version 0.4.7.
const METADATA =
  /[\xa1-\xa3](?:\x64ipfs\x58\x22[^]{34}|\x65bzzr[01]\x58\x20[^]{32}|\x6cexperimental\xf5|\x64solc\x43[^]{3})+\x00[^]/g

// Behind the code, solc puts data such as long error messages, where the letter "I" would look like BLOBHASH. So after an
// instruction that ends or jumps, only a JUMPDEST can start code again.
const JUMPDEST = 0x5b
const ENDINGS = new Set([0x00, 0x56, 0xf3, 0xfd, 0xfe, 0xff]) // STOP, JUMP, RETURN, REVERT, INVALID, SELFDESTRUCT

export function findLaterOpcodes(bytecode) {
  const code = Buffer.from(bytecode.replace(/^0x/, ''), 'hex')
  const metadata = [...code.toString('latin1').matchAll(METADATA)]
  const found = {}
  let start = 0
  let isCode = true
  for (const { index, 0: text } of [...metadata, { index: code.length, 0: '' }]) {
    for (let i = start; i < index; i++) {
      const op = code[i]
      if (op === JUMPDEST) isCode = true
      if (isCode && LATER_OPCODES[op]) (found[LATER_OPCODES[op]] ??= []).push(i)
      if (ENDINGS.has(op)) isCode = false
      if (op >= 0x60 && op <= 0x7f) i += op - 0x5f // skip the bytes that PUSH1 to PUSH32 carry
    }
    start = index + text.length
    isCode = false
  }
  return found
}

async function load(input) {
  if (/^0x[0-9a-fA-F]{40}$/.test(input)) {
    const response = await fetch(RPC_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_getCode', params: [input, 'latest'] }),
    })
    const { result, error } = await response.json()
    if (error) throw new Error(error.message)
    if (result === '0x') throw new Error(`${input} has no code`)
    return result
  }
  if (existsSync(input)) {
    const { deployedBytecode } = JSON.parse(readFileSync(input, 'utf8')) // Foundry and Hardhat artifacts
    return deployedBytecode?.object ?? deployedBytecode
  }
  return input
}

async function main() {
  const input = process.argv[2]
  if (!input) throw new Error('Usage: node check-london.js <address | artifact.json | 0x bytecode>')
  const bytecode = await load(input)
  if (!/^0x([0-9a-fA-F]{2})+$/.test(bytecode ?? '')) throw new Error('No complete bytecode found in the input')

  const found = Object.entries(findLaterOpcodes(bytecode))
  for (const [name, offsets] of found) console.log(`${name}: ${offsets.length}, first at byte ${offsets[0]}`)
  if (found.length) {
    console.log('Compile again with the EVM version set to "london". A hit can also be constant data inside the code.')
    process.exitCode = 1
  } else {
    console.log('No opcode later than London')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) run(main)
