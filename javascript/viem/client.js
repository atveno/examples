import { createPublicClient, createWalletClient, defineChain, http } from 'viem'
import { privateKeyToAccount } from 'viem/accounts'
import { CHAIN_ID, EXPLORER_URL, RPC_URL, privateKey } from '../network.js'

export const atvenoTestnet = defineChain({
  id: CHAIN_ID,
  name: 'Atveno Testnet',
  nativeCurrency: { name: 'ATV', symbol: 'ATV', decimals: 18 },
  rpcUrls: { default: { http: [RPC_URL] } },
  blockExplorers: { default: { name: 'Atveno Explorer', url: EXPLORER_URL } },
  contracts: { multicall3: { address: '0xcA11bde05977b3631167028862bE2a173976CA11' } },
  testnet: true,
})

export const publicClient = createPublicClient({ chain: atvenoTestnet, transport: http() })

// Signs locally. The RPC never sees the key.
export function walletClient() {
  return createWalletClient({ account: privateKeyToAccount(privateKey()), chain: atvenoTestnet, transport: http() })
}
