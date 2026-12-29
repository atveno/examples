// Deploy Counter, call it once and read it back. Usage: node --env-file=.env viem/contract.js
import { CONFIRMATIONS, EXPLORER_URL, run } from '../network.js'
import { compileCounter } from '../compile.js'
import { publicClient, walletClient } from './client.js'

async function included(hash) {
  const receipt = await publicClient.waitForTransactionReceipt({ hash, confirmations: CONFIRMATIONS })
  if (receipt.status !== 'success') throw new Error(`Transaction ${hash} failed`)
  return receipt
}

run(async () => {
  const wallet = walletClient()
  const { abi, bytecode } = compileCounter()

  const { contractAddress: address } = await included(await wallet.deployContract({ abi, bytecode }))
  console.log(`Deployed    ${EXPLORER_URL}/address/${address}`)

  // Simulating first shows a revert reason before any gas is spent.
  const { request } = await publicClient.simulateContract({
    account: wallet.account,
    address,
    abi,
    functionName: 'increase',
  })
  const { blockNumber } = await included(await wallet.writeContract(request))
  console.log(`Called in   ${blockNumber}`)

  console.log(`Value       ${await publicClient.readContract({ address, abi, functionName: 'value' })}`)
})
