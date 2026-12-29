// Compiles contracts/src/Counter.sol with solc-js.
import { readFileSync } from 'node:fs'
import solc from 'solc'

export function compileCounter(evmVersion = 'london') {
  const content = readFileSync(new URL('../contracts/src/Counter.sol', import.meta.url), 'utf8')
  const input = {
    language: 'Solidity',
    sources: { 'Counter.sol': { content } },
    settings: {
      evmVersion, // Atveno runs the London instruction set, so this has to be "london"
      optimizer: { enabled: true, runs: 200 },
      outputSelection: { '*': { '*': ['abi', 'evm.bytecode.object', 'evm.deployedBytecode.object'] } },
    },
  }
  const output = JSON.parse(solc.compile(JSON.stringify(input)))
  const errors = (output.errors ?? []).filter((e) => e.severity === 'error')
  if (errors.length) throw new Error(errors.map((e) => e.formattedMessage).join('\n'))
  const { abi, evm } = output.contracts['Counter.sol'].Counter
  return { abi, bytecode: `0x${evm.bytecode.object}`, deployedBytecode: `0x${evm.deployedBytecode.object}` }
}
