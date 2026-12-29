const{expect}=require("chai");const hre=require("hardhat");
describe("FlashArbitrage",function(){it("deploys and starts enabled",async function(){
 const F=await hre.ethers.getContractFactory("FlashArbitrage");
 const c=await F.deploy("0xa97684ead0e402dC232d5A977953DF7ECBaB3CDb","0xE592427A0AEce92De3Edee1F18E0157C05861564","0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506");
 expect(await c.tradingEnabled()).to.equal(true);});});