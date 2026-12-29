require("dotenv").config();const{ethers}=require("ethers");
const A={WETH:"0x82aF49447D8a07e3bd95BD0d56f35241523fBab1",USDC:"0xaf88d065e77c8cC2239327C5EDb3A432268e5831",QUOTER:"0x61fFE014bA17989E743c5F6cB21bF9697530B21e",SUSHI:"0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506"};
const qAbi=["function quoteExactInputSingle((address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96)) external returns(uint256,uint160,uint32,uint256)"];
const sAbi=["function getAmountsOut(uint256,address[]) view returns(uint256[])"];
const cAbi=["function executeArbitrage(address,uint256,address,uint24,uint256,uint8) external","function tradingEnabled() view returns(bool)"];
async function uni(q,tin,tout,amt){const[r]=await q.quoteExactInputSingle.staticCall({tokenIn:tin,tokenOut:tout,amountIn:amt,fee:500,sqrtPriceLimitX96:0});return r;}
async function sushi(s,tin,tout,amt){const r=await s.getAmountsOut(amt,[tin,tout]);return r[1];}
async function main(){
 const provider=new ethers.JsonRpcProvider(process.env.ARBITRUM_RPC||"https://arb1.arbitrum.io/rpc");
 const wallet=process.env.PRIVATE_KEY?new ethers.Wallet(process.env.PRIVATE_KEY,provider):null;
 const q=new ethers.Contract(A.QUOTER,qAbi,provider),s=new ethers.Contract(A.SUSHI,sAbi,provider);
 const size=ethers.parseEther(process.env.TRADE_SIZE_ETH||"1"),minP=ethers.parseEther(process.env.MIN_PROFIT_ETH||"0.001");
 const dry=(process.env.DRY_RUN||"true")==="true",secs=Number(process.env.SCAN_SECONDS||12);
 console.log(`TRADING123 scanner Arbitrum WETH/USDC UniV3<->SushiV2 dryRun=${dry} size=${ethers.formatEther(size)} minProfit=${ethers.formatEther(minP)}`);
 if(!dry&&(!wallet||!process.env.CONTRACT_ADDRESS))throw new Error("Live mode needs PRIVATE_KEY + CONTRACT_ADDRESS in .env");
 while(true){try{
  const premium=size*5n/10000n; // Aave V3 0.05%
  // Dir0 Uni->Sushi, Dir1 Sushi->Uni
  const mid0=await uni(q,A.WETH,A.USDC,size);const back0=await sushi(s,A.USDC,A.WETH,mid0);
  const mid1=await sushi(s,A.WETH,A.USDC,size);const back1=await uni(q,A.USDC,A.WETH,mid1);
  const net0=back0-size-premium,net1=back1-size-premium;
  const best=net0>net1?{dir:0,net:net0,back:back0}:{dir:1,net:net1,back:back1};
  // rough gas buffer: 450k gas
  const feeData=await provider.getFeeData();const gasCost=(feeData.gasPrice||0n)*450000n;
  const netAfterGas=best.net-gasCost;
  console.log(new Date().toISOString(),`dir0 ${ethers.formatEther(net0)} dir1 ${ethers.formatEther(net1)} bestDir=${best.dir} afterGasEst ${ethers.formatEther(netAfterGas)} ETH`);
  if(netAfterGas>minP){
    console.log(">>> OPPORTUNITY",ethers.formatEther(netAfterGas),"ETH");
    if(!dry){const c=new ethers.Contract(process.env.CONTRACT_ADDRESS,cAbi,wallet);
      if(!(await c.tradingEnabled())){console.log("Paused on-chain, skipping");}
      else{const tx=await c.executeArbitrage(A.WETH,size,A.USDC,500,minP,best.dir);console.log("TX",tx.hash);await tx.wait();console.log("CONFIRMED");}}
  }
 }catch(e){console.error("scan error:",e.shortMessage||e.message)}
 await new Promise(r=>setTimeout(r,secs*1000));}}
main();