// Send ATV. Usage: node --env-file=.env ethers/transfer.js <to> <amount>
import { parseEther } from 'ethers'
import { CONFIRMATIONS, EXPLORER_URL, run } from '../network.js'
import { wallet } from './client.js'

run(async () => {
  const [to, amount] = process.argv.slice(2)
  if (!to || !amount) throw new Error('Usage: node --env-file=.env ethers/transfer.js <to> <amount>')

  const tx = await wallet().sendTransaction({ to, value: parseEther(amount) })
  console.log(`Sent        ${EXPLORER_URL}/tx/${tx.hash}`)

  const receipt = await tx.wait(CONFIRMATIONS) // throws if the transaction failed
  console.log(`Included in ${receipt.blockNumber}`)
})
