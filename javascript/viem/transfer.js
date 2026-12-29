// Send ATV. Usage: node --env-file=.env viem/transfer.js <to> <amount>
import { parseEther } from 'viem'
import { CONFIRMATIONS, EXPLORER_URL, run } from '../network.js'
import { publicClient, walletClient } from './client.js'

run(async () => {
  const [to, amount] = process.argv.slice(2)
  if (!to || !amount) throw new Error('Usage: node --env-file=.env viem/transfer.js <to> <amount>')

  const hash = await walletClient().sendTransaction({ to, value: parseEther(amount) })
  console.log(`Sent        ${EXPLORER_URL}/tx/${hash}`)

  const receipt = await publicClient.waitForTransactionReceipt({ hash, confirmations: CONFIRMATIONS })
  if (receipt.status !== 'success') throw new Error('The transaction was included but failed')
  console.log(`Included in ${receipt.blockNumber}`)
})
