import { JsonRpcProvider, Wallet } from 'ethers'
import { CHAIN_ID, RPC_URL, privateKey } from '../network.js'

export const provider = new JsonRpcProvider(RPC_URL, CHAIN_ID, {
  batchMaxCount: 10, // the default is 100, and the RPC limits the batch size
  cacheTimeout: -1, // no cache: a fast local chain would otherwise see the same nonce twice
})

// Signs locally. The RPC never sees the key.
export function wallet() {
  return new Wallet(privateKey(), provider)
}
