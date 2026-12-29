# Atveno Examples

Small, complete programs for the [Atveno](https://atveno.ai) Testnet: read the chain, send ATV, deploy a contract, follow its events and connect a wallet. Copy the one you need and build on it.

| I want to | viem | ethers | Foundry |
| --- | --- | --- | --- |
| Read blocks and balances | [read.js](javascript/viem/read.js) | [read.js](javascript/ethers/read.js) | [`cast`](#contracts-with-foundry) |
| Send ATV | [transfer.js](javascript/viem/transfer.js) | [transfer.js](javascript/ethers/transfer.js) | |
| Deploy and call a contract | [contract.js](javascript/viem/contract.js) | [contract.js](javascript/ethers/contract.js) | [contracts/](contracts/) |
| List contract events | [events.js](javascript/viem/events.js) | [events.js](javascript/ethers/events.js) | |

Two more do not depend on a library:

- **[wallet/index.html](wallet/index.html)** connects a browser wallet, and adds the Atveno Testnet to it if it is missing.
- **[check-london.js](javascript/check-london.js)** tells you whether compiled code can run on Atveno.

## Quick start

You need [Node.js](https://nodejs.org) 22 or newer. Reading needs no account and no ATV.

```bash
git clone https://github.com/atveno/examples.git
cd examples/javascript
npm ci
node viem/read.js
```

```text
Chain ID    20261117
Block       306341
Time        2026-12-29T08:10:40.000Z
Difficulty  3444989340895
Base fee    0.000000007 gwei
```

Every `viem/` script has a twin in `ethers/` that takes the same arguments.

## Send a transaction

1. Create a new account for testing. Never use a key that holds real funds.
2. Get Testnet ATV for it from the [faucet](https://faucet.atveno.ai).
3. Copy `.env.example` to `.env` and put the key in it. Git ignores `.env`.

```bash
node --env-file=.env viem/transfer.js 0xRecipient 0.01
node --env-file=.env viem/contract.js
node viem/events.js 0xContract 306000
```

`contract.js` compiles [Counter.sol](contracts/src/Counter.sol), deploys it, calls it once and prints its address. Give that address to `events.js`, with a block number from before the deployment.

## Contracts with Foundry

You need [Foundry](https://getfoundry.sh). The first command asks for your test key and a password, and stores the key encrypted.

```bash
cd contracts
forge test
cast wallet import atveno-test --interactive
forge create src/Counter.sol:Counter --rpc-url atveno --account atveno-test --broadcast
cast send 0xContract "increase()" --rpc-url atveno --account atveno-test
cast call 0xContract "value()(uint256)" --rpc-url atveno
```

For Hardhat and Remix settings, see [Compile & Deploy Contracts](https://docs.atveno.ai/en/build/contracts).

## Connect a wallet

Wallet extensions do not work on pages opened from disk, so serve the folder first, then open <http://localhost:8000>.

```bash
cd wallet
python3 -m http.server 8000 --bind 127.0.0.1
```

## What is different on Atveno

- **Compile for `london`.** Newer Solidity versions default to a later target and emit `PUSH0`, which Atveno does not have. Such a contract fails and uses up the gas. Check an artifact or a deployed address with `node check-london.js <address or file>`.
- **Read `latest` or a block number.** The `safe` and `finalized` tags are rejected.
- **Wait for confirmations.** A block can still be replaced, and every further block makes that less likely. Set `CONFIRMATIONS` in `.env` when the result matters.
- **Read logs in steps.** The public RPC limits the block range of one `eth_getLogs` call and the size of a batch.

More in [EVM Compatibility](https://docs.atveno.ai/en/build/differences).

## Network

| Setting | Value |
| --- | --- |
| Chain ID | `20261117` |
| RPC | `https://rpc-testnet.atveno.ai` |
| Explorer | [scan.atveno.ai](https://scan.atveno.ai) |
| Faucet | [faucet.atveno.ai](https://faucet.atveno.ai) |
| Current values | [Network Information](https://docs.atveno.ai/en/intro/network) |

The Testnet may be upgraded or reset, and Testnet ATV has no value.

## Run the tests

The tests start a local chain with Atveno's chain ID and London rules, and never touch the Testnet. They need Foundry for `anvil`.

```bash
cd javascript
npm test
```

## Help and license

Report a broken example in [Issues](https://github.com/atveno/examples/issues). Ask questions in [Discord](https://discord.com/invite/aCuKY5AUte). For a vulnerability, follow the [security policy](https://github.com/atveno/.github/blob/main/SECURITY.md).

The code is under the [MIT license](LICENSE). The Atveno name and logo are not covered by it.
