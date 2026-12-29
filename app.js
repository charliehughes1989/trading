const cfg=window.TRADING123||{};
const A={WETH:"0x82aF49447D8a07e3bd95BD0d56f35241523fBab1",USDC:"0xaf88d065e77c8cC2239327C5EDb3A432268e5831",QUOTER:"0x61fFE014bA17989E743c5F6cB21bF9697530B21e",SUSHI:"0x1b02dA8Cb0d097eB8D57A175b88c7D8b47997506"};
const provider=new ethers.JsonRpcProvider(cfg.rpc||"https://arb1.arbitrum.io/rpc");
const quoter=new ethers.Contract(A.QUOTER,["function quoteExactInputSingle((address tokenIn,address tokenOut,uint256 amountIn,uint24 fee,uint160 sqrtPriceLimitX96)) external returns(uint256,uint160,uint32,uint256)"],provider);
const sushi=new ethers.Contract(A.SUSHI,["function getAmountsOut(uint256,address[]) view returns(uint256[])"],provider);
document.getElementById("contract").textContent=cfg.contractAddress?("Contract: "+cfg.contractAddress):"Contract: not set yet - edit config.js after deploying";
const chart=new Chart(document.getElementById("chart"),{type:"line",data:{labels:[],datasets:[{label:"Net profit ETH",data:[],borderColor:"#f6851b",tension:.3}]},options:{scales:{x:{ticks:{color:"#aaa"}},y:{ticks:{color:"#aaa"}}},plugins:{legend:{labels:{color:"#fff"}}}}});
async function uni(tin,tout,amt){const r=await quoter.quoteExactInputSingle.staticCall({tokenIn:tin,tokenOut:tout,amountIn:amt,fee:500,sqrtPriceLimitX96:0});return r[0];}
async function sus(tin,tout,amt){return (await sushi.getAmountsOut(amt,[tin,tout]))[1];}
async function scan(){
 try{
  const size=ethers.parseEther(cfg.tradeSizeEth||"1"), premium=size*5n/10000n;
  const mid0=await uni(A.WETH,A.USDC,size), back0=await sus(A.USDC,A.WETH,mid0);
  const mid1=await sus(A.WETH,A.USDC,size), back1=await uni(A.USDC,A.WETH,mid1);
  const fee=await provider.getFeeData(), gas=(fee.gasPrice||0n)*450000n;
  const net0=back0-size-premium-gas, net1=back1-size-premium-gas;
  const best=net0>net1?{dir:"Uni -> Sushi",net:net0,back:back0}:{dir:"Sushi -> Uni",net:net1,back:back1};
  const netEth=Number(ethers.formatEther(best.net));
  const el=document.getElementById("best");el.textContent=netEth.toFixed(6)+" ETH";el.className="big "+(netEth>0.001?"pos":"neg");
  document.getElementById("price").textContent="$"+Number(ethers.formatUnits(mid0,6)).toFixed(2);
  const time=new Date().toLocaleTimeString();document.getElementById("updated").textContent="Last scan "+time;
  chart.data.labels.push(time);chart.data.datasets[0].data.push(netEth);
  if(chart.data.labels.length>30){chart.data.labels.shift();chart.data.datasets[0].data.shift();}chart.update();
  const row=document.createElement("tr");
  row.innerHTML=`<td>${time}</td><td>${best.dir}</td><td>${Number(ethers.formatEther(best.back)).toFixed(6)}</td><td class="${netEth>0?"pos":"neg"}">${netEth.toFixed(6)} ETH</td><td>${netEth>0.001?"YES":"No"}</td>`;
  const tb=document.getElementById("scans");tb.prepend(row);while(tb.rows.length>10)tb.deleteRow(-1);
 }catch(e){document.getElementById("updated").textContent="Scan error, retrying...";}
}
scan();setInterval(scan,12000);
async function loadTrades(){
 if(!cfg.contractAddress)return;
 try{const c=new ethers.Contract(cfg.contractAddress,["event ArbitrageExecuted(address asset,uint256 amount,uint256 profit,uint8 direction)","function tradingEnabled() view returns(bool)"],provider);
 document.getElementById("status").textContent=(await c.tradingEnabled())?"Trading enabled":"PAUSED";
 const ev=await c.queryFilter(c.filters.ArbitrageExecuted(),-50000);
 (document.getElementById("trades")||{innerHTML:"",textContent:""}).innerHTML=ev.length?ev.slice(-10).reverse().map(e=>`Block ${e.blockNumber} - profit ${ethers.formatEther(e.args.profit)} ETH - <a style="color:#f6851b" href="https://arbiscan.io/tx/${e.transactionHash}" target="_blank">view tx</a>`).join("<br>"):"Contract connected. No trades yet - they will appear here live.";
 c.on("ArbitrageExecuted",()=>loadTrades());
 }catch(e){(document.getElementById("trades")||{innerHTML:"",textContent:""}).textContent="Could not load trades. Check contract address in config.js.";}
}
loadTrades();
let signer;
async function connect(){if(!window.ethereum)return alert("Install MetaMask");
 try{await window.ethereum.request({method:"wallet_switchEthereumChain",params:[{chainId:"0xa4b1"}]});}catch(e){}
 const p=new ethers.BrowserProvider(window.ethereum);await p.send("eth_requestAccounts",[]);signer=await p.getSigner();
 const a=await signer.getAddress();document.getElementById("addr").textContent=a;
 document.getElementById("bal").textContent=Number(ethers.formatEther(await p.getBalance(a))).toFixed(4)+" ETH";}
document.getElementById("connect").onclick=connect;
async function setEnabled(v){if(!cfg.contractAddress)return alert("Deploy contract and set config.js first");if(!signer)await connect();
 const c=new ethers.Contract(cfg.contractAddress,["function setTradingEnabled(bool) external"],signer);await (await c.setTradingEnabled(v)).wait();alert(v?"Resumed":"Paused");loadTrades();}
document.getElementById("stop").onclick=()=>setEnabled(false);
document.getElementById("start").onclick=()=>setEnabled(true);