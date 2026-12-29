// List Counter's events. Usage: node viem/events.js <contract> <from block>
import { parseAbiItem } from 'viem'
import { CONFIRMATIONS, run } from '../network.js'
import { publicClient } from './client.js'

// The RPC limits how many blocks one eth_getLogs call may cover, so read in steps.
const STEP = 1000n
const increased = parseAbiItem('event Increased(address indexed by, uint256 value)')

run(async () => {
  const [address, from] = process.argv.slice(2)
  if (!address || !from) throw new Error('Usage: node viem/events.js <contract> <from block>')

  // Stop at a block that has enough confirmations; newer ones can still be replaced in a reorg.
  // A service that follows the head has to handle reorgs: https://docs.atveno.ai/en/build/events
  const end = (await publicClient.getBlockNumber()) - BigInt(CONFIRMATIONS - 1)
  let count = 0
  for (let fromBlock = BigInt(from); fromBlock <= end; fromBlock += STEP) {
    const last = fromBlock + STEP - 1n
    const logs = await publicClient.getLogs({ address, event: increased, fromBlock, toBlock: last < end ? last : end })
    for (const { blockNumber, args } of logs) console.log(`${blockNumber} ${args.by} ${args.value}`)
    count += logs.length
  }
  console.log(`${count} events up to block ${end}`)
})
