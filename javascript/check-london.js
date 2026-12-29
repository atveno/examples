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

export function findLaterOpcodes(bytecode) {
  const code = Buffer.from(bytecode.replace(/^0x/, ''), 'hex')
  // solc appends its metadata as CBOR and puts the length in the last two bytes. It is data, not code.
  const length = code.length > 2 ? code.readUInt16BE(code.length - 2) + 2 : 0
  const start = code.length - length
  const hasMetadata = length > 2 && start > 0 && (code[start] & 0xf0) === 0xa0
  const end = hasMetadata ? start : code.length

  const found = {}
  for (let i = 0; i < end; i++) {
    const op = code[i]
    if (LATER_OPCODES[op]) (found[LATER_OPCODES[op]] ??= []).push(i)
    if (op >= 0x60 && op <= 0x7f) i += op - 0x5f // skip the bytes that PUSH1 to PUSH32 carry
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
