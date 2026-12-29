const hre=require("hardhat");
const CFG={arbitrum:{provider:"0xa97684ead0e402dC232d5A977953DF7ECBaB3CDb",uni:"0xE592427A0AEce92De3Edee1F18E0157C05861564",sushi:"0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506"},sepolia:{provider:"0x012bAC54348C0E635dCAc9D5FB985A00406989D1",uni:"0xE592427A0AEce92De3Edee1F18E0157C05861564",sushi:"0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506"}};
async function main(){const c=CFG[hre.network.name];if(!c)throw new Error("Use --network arbitrum or sepolia");
const F=await hre.ethers.getContractFactory("FlashArbitrage");const x=await F.deploy(c.provider,c.uni,c.sushi);await x.waitForDeployment();
console.log("DEPLOYED:",await x.getAddress());console.log("1) Put in .env CONTRACT_ADDRESS=  2) Put in config.js");}
main().catch(e=>{console.error(e);process.exit(1)});