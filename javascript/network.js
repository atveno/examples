// The public Atveno Testnet. Current values: https://docs.atveno.ai/en/intro/network
export const CHAIN_ID = 20261117
export const RPC_URL = process.env.ATVENO_RPC_URL || 'https://rpc-testnet.atveno.ai'
export const EXPLORER_URL = 'https://scan.atveno.ai'

// Finality on Atveno is probabilistic: every further block makes a transaction harder to undo.
// One block is enough for practice. Wait for more when something of value depends on the result.
export const CONFIRMATIONS = Number(process.env.CONFIRMATIONS || 1)

export function privateKey() {
  const key = process.env.PRIVATE_KEY
  if (!key) throw new Error('Set PRIVATE_KEY in .env to a key that holds only Testnet ATV')
  return key.startsWith('0x') ? key : `0x${key}`
}

// Scripts end with one readable line instead of a stack trace.
export function run(main) {
  main().catch((error) => {
    console.error(error.shortMessage || error.message)
    process.exitCode = 1
  })
}
