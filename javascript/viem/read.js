// Read the chain. Usage: node viem/read.js [address]
import { formatEther, formatGwei } from 'viem'
import { CHAIN_ID, run } from '../network.js'
import { publicClient } from './client.js'

run(async () => {
  const chainId = await publicClient.getChainId()
  if (chainId !== CHAIN_ID) throw new Error(`Expected chain ${CHAIN_ID}, but the RPC serves chain ${chainId}`)

  // Use "latest" or a block number: Atveno has no "safe" or "finalized" block.
  const block = await publicClient.getBlock({ blockTag: 'latest' })
  console.log(`Chain ID    ${chainId}`)
  console.log(`Block       ${block.number}`)
  console.log(`Time        ${new Date(Number(block.timestamp) * 1000).toISOString()}`)
  console.log(`Difficulty  ${block.difficulty}`)
  console.log(`Base fee    ${formatGwei(block.baseFeePerGas)} gwei`)

  const address = process.argv[2]
  if (address) console.log(`Balance     ${formatEther(await publicClient.getBalance({ address }))} ATV`)
})
