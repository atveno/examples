// Read the chain. Usage: node ethers/read.js [address]
import { formatEther, formatUnits } from 'ethers'
import { CHAIN_ID, run } from '../network.js'
import { provider } from './client.js'

run(async () => {
  const chainId = Number(await provider.send('eth_chainId', []))
  if (chainId !== CHAIN_ID) throw new Error(`Expected chain ${CHAIN_ID}, but the RPC serves chain ${chainId}`)

  // Use "latest" or a block number: Atveno has no "safe" or "finalized" block.
  const block = await provider.getBlock('latest')
  console.log(`Chain ID    ${chainId}`)
  console.log(`Block       ${block.number}`)
  console.log(`Time        ${block.date.toISOString()}`)
  console.log(`Difficulty  ${block.difficulty}`)
  console.log(`Base fee    ${formatUnits(block.baseFeePerGas, 'gwei')} gwei`)

  const address = process.argv[2]
  if (address) console.log(`Balance     ${formatEther(await provider.getBalance(address))} ATV`)
})
