// List Counter's events. Usage: node ethers/events.js <contract> <from block>
import { Contract } from 'ethers'
import { CONFIRMATIONS, run } from '../network.js'
import { provider } from './client.js'

// The RPC limits how many blocks one eth_getLogs call may cover, so read in steps.
const STEP = 1000

run(async () => {
  const [address, from] = process.argv.slice(2)
  if (!address || !from) throw new Error('Usage: node ethers/events.js <contract> <from block>')
  const counter = new Contract(address, ['event Increased(address indexed by, uint256 value)'], provider)

  // Stop at a block that has enough confirmations; newer ones can still be replaced in a reorg.
  // A service that follows the head has to handle reorgs: https://docs.atveno.ai/en/build/events
  const end = (await provider.getBlockNumber()) - (CONFIRMATIONS - 1)
  let count = 0
  for (let start = Number(from); start <= end; start += STEP) {
    const logs = await counter.queryFilter('Increased', start, Math.min(start + STEP - 1, end))
    for (const { blockNumber, args } of logs) console.log(`${blockNumber} ${args.by} ${args.value}`)
    count += logs.length
  }
  console.log(`${count} events up to block ${end}`)
})
