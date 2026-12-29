// Runs every script against a local chain with Atveno's chain ID and London rules. Needs anvil, from Foundry.
// It never touches the Testnet.
import assert from 'node:assert/strict'
import { execFile, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import { after, before, test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'
import { findLaterOpcodes } from '../check-london.js'
import { compileCounter } from '../compile.js'
import { CHAIN_ID } from '../network.js'

const cwd = fileURLToPath(new URL('..', import.meta.url))
// The first account of anvil. Everyone knows this key, so use it on local chains only.
const PRIVATE_KEY = '0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80'
const TO = '0x000000000000000000000000000000000000dEaD'
const chains = []

async function rpc(url, method, params = []) {
  const body = JSON.stringify({ jsonrpc: '2.0', id: 1, method, params })
  const response = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body })
  return response.json()
}

async function startChain(chainId) {
  const server = createServer().listen(0, '127.0.0.1')
  await new Promise((resolve) => server.once('listening', resolve))
  const { port } = server.address()
  await new Promise((resolve) => server.close(resolve))

  const args = ['--port', port, '--chain-id', chainId, '--hardfork', 'london', '--silent']
  const chain = spawn('anvil', args.map(String), { stdio: 'ignore' })
  chains.push(chain)
  let failure
  chain.once('error', () => (failure = new Error('anvil not found: install Foundry, https://getfoundry.sh')))
  const url = `http://127.0.0.1:${port}`
  for (let i = 0; i < 100; i++) {
    if (failure) throw failure
    if (await rpc(url, 'eth_chainId').catch(() => null)) return url
    await new Promise((resolve) => setTimeout(resolve, 100))
  }
  throw new Error('anvil did not start')
}

const node = (url, ...args) =>
  promisify(execFile)(process.execPath, args, { cwd, env: { ...process.env, ATVENO_RPC_URL: url, PRIVATE_KEY } })

let local, otherChain
before(async () => {
  ;[local, otherChain] = await Promise.all([startChain(CHAIN_ID), startChain(1)])
})
after(() => chains.forEach((chain) => chain.kill()))

for (const library of ['viem', 'ethers']) {
  test(`${library}: read`, async () => {
    const { stdout } = await node(local, `${library}/read.js`, TO)
    assert.match(stdout, new RegExp(`Chain ID +${CHAIN_ID}\n`))
    assert.match(stdout, /Balance +\d/)
  })

  test(`${library}: transfer, contract and events`, async () => {
    const before = BigInt((await rpc(local, 'eth_getBalance', [TO, 'latest'])).result)
    await node(local, `${library}/transfer.js`, TO, '0.5')
    const balance = BigInt((await rpc(local, 'eth_getBalance', [TO, 'latest'])).result)
    assert.equal(balance - before, 5n * 10n ** 17n)

    const { stdout } = await node(local, `${library}/contract.js`)
    assert.match(stdout, /Value +1\n/)
    const address = stdout.match(/address\/(0x[0-9a-fA-F]{40})/)[1]

    const events = await node(local, `${library}/events.js`, address, '0')
    assert.match(events.stdout, /0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266 1\n1 events/)
  })

  test(`${library}: refuses to send on another chain`, async () => {
    await assert.rejects(node(otherChain, `${library}/transfer.js`, TO, '0.5'))
    assert.equal((await rpc(otherChain, 'eth_getBalance', [TO, 'latest'])).result, '0x0')
  })
}

test('check-london tells a London build from a later one', () => {
  assert.deepEqual(findLaterOpcodes(compileCounter().deployedBytecode), {})
  assert.ok(findLaterOpcodes(compileCounter('shanghai').deployedBytecode).PUSH0)
  assert.deepEqual(findLaterOpcodes('0x605f00'), {}) // 0x5f is the value of PUSH1 here, not an opcode
})

test('check-london looks at code only, not at the data that solc puts between and behind it', () => {
  const hash = '5f'.repeat(32)
  const metadata = {
    '0.4': `a165627a7a72305820${hash}0029`,
    '0.5': `a265627a7a72315820${hash}64736f6c63430005100032`,
    '0.8': `a2646970667358221220${hash}64736f6c63430008260033`,
  }
  for (const data of Object.values(metadata)) {
    assert.deepEqual(findLaterOpcodes(`0x6000fe6000fe${data}${data}`), {}) // a contract that creates another one
    assert.deepEqual(findLaterOpcodes(`0x5ffe5b5ffe${data}5b5f`), { PUSH0: [0, 3, 6 + data.length / 2] })
  }
  const message = Buffer.from('INSUFFICIENT_INPUT_AMOUNT').toString('hex')
  assert.deepEqual(findLaterOpcodes(`0x6000fe${message}`), {})
})

test('a later build does not deploy', async () => {
  const deploy = (evmVersion) => rpc(local, 'eth_call', [{ data: compileCounter(evmVersion).bytecode }, 'latest'])
  assert.ok((await deploy('london')).result)
  assert.ok((await deploy('shanghai')).error)
})
