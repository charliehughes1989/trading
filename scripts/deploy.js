const fs = require("fs");
const solc = require("solc");
const { ethers } = require("ethers");

async function main() {
  if (!process.env.PRIVATE_KEY) throw new Error("Missing PRIVATE_KEY secret in GitHub");
  const source = fs.readFileSync("contracts/FlashArbitrage.sol", "utf8");
  const input = {
    language: "Solidity",
    sources: { "FlashArbitrage.sol": { content: source } },
    settings: { optimizer: { enabled: true, runs: 200 },
      outputSelection: { "*": { "*": ["abi", "evm.bytecode.object"] } } }
  };
  const out = JSON.parse(solc.compile(JSON.stringify(input)));
  const errors = (out.errors || []).filter(e => e.severity === "error");
  if (errors.length) throw new Error(errors.map(e => e.formattedMessage).join("\n"));
  const c = out.contracts["FlashArbitrage.sol"]["FlashArbitrage"];
  const provider = new ethers.JsonRpcProvider("https://arb1.arbitrum.io/rpc");
  const wallet = new ethers.Wallet(process.env.PRIVATE_KEY.trim(), provider);
  const bal = await provider.getBalance(wallet.address);
  console.log("Deploying from:", wallet.address);
  console.log("Arbitrum ETH balance:", ethers.formatEther(bal));
  if (bal < ethers.parseEther("0.0005")) throw new Error("Not enough Arbitrum ETH in bot account");
  const factory = new ethers.ContractFactory(c.abi, c.evm.bytecode.object, wallet);
  const contract = await factory.deploy(
    "0xa97684ead0e402dC232d5A977953DF7ECBaB3CDb",
    "0xE592427A0AEce92De3Edee1F18E0157C05861564",
    "0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506"
  );
  await contract.waitForDeployment();
  console.log("========================================");
  console.log("DEPLOYED SUCCESSFULLY");
  console.log("CONTRACT ADDRESS:", await contract.getAddress());
  console.log("========================================");
}
main().catch(e => { console.error(e); process.exit(1); });
