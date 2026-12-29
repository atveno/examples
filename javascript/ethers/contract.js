// Deploy Counter, call it once and read it back. Usage: node --env-file=.env ethers/contract.js
import { ContractFactory } from 'ethers'
import { CONFIRMATIONS, EXPLORER_URL, run } from '../network.js'
import { compileCounter } from '../compile.js'
import { wallet } from './client.js'

run(async () => {
  const { abi, bytecode } = compileCounter()

  const counter = await new ContractFactory(abi, bytecode, wallet()).deploy()
  await counter.deploymentTransaction().wait(CONFIRMATIONS)
  console.log(`Deployed    ${EXPLORER_URL}/address/${await counter.getAddress()}`)

  const tx = await counter.increase()
  const receipt = await tx.wait(CONFIRMATIONS)
  console.log(`Called in   ${receipt.blockNumber}`)

  console.log(`Value       ${await counter.value()}`)
})
