let signer;const cfg=window.TRADING123||{};
document.getElementById("contract").textContent=cfg.contractAddress?("Contract: "+cfg.contractAddress):"Contract: not set yet - edit config.js after deploying";
async function connect(){if(!window.ethereum)return alert("Install MetaMask");
 try{await window.ethereum.request({method:"wallet_switchEthereumChain",params:[{chainId:"0xa4b1"}]});}catch(e){}
 const p=new ethers.BrowserProvider(window.ethereum);await p.send("eth_requestAccounts",[]);signer=await p.getSigner();
 const a=await signer.getAddress();document.getElementById("addr").textContent=a;
 document.getElementById("bal").textContent=Number(ethers.formatEther(await p.getBalance(a))).toFixed(4)+" ETH";
 const net=await p.getNetwork();document.getElementById("status").textContent=net.chainId==42161n?"Arbitrum connected":"Wrong network - switch to Arbitrum";
 if(cfg.contractAddress){try{const c=new ethers.Contract(cfg.contractAddress,["function tradingEnabled() view returns(bool)"],p);document.getElementById("status").textContent=(await c.tradingEnabled())?"Trading enabled":"PAUSED";}catch(e){}}}
document.getElementById("connect").onclick=connect;
async function setEnabled(v){if(!signer)await connect();if(!cfg.contractAddress)return alert("Set contractAddress in config.js first");
 const c=new ethers.Contract(cfg.contractAddress,["function setTradingEnabled(bool) external"],signer);const tx=await c.setTradingEnabled(v);await tx.wait();alert(v?"Resumed":"Paused");connect();}
document.getElementById("stop").onclick=()=>setEnabled(false);
document.getElementById("start").onclick=()=>setEnabled(true);