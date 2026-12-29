// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
interface IPool{function flashLoanSimple(address,address,uint256,bytes calldata,uint16)external;}
interface IProvider{function getPool()external view returns(address);}
interface IERC20{function approve(address,uint256)external returns(bool);function transfer(address,uint256)external returns(bool);function balanceOf(address)external view returns(uint256);}
interface IV3{struct P{address tokenIn;address tokenOut;uint24 fee;address recipient;uint256 amountIn;uint256 amountOutMinimum;uint160 sqrtPriceLimitX96;}function exactInputSingle(P calldata)external payable returns(uint256);}
interface IV2{function swapExactTokensForTokens(uint256,uint256,address[] calldata,address,uint256)external returns(uint256[] memory);}
contract FlashArbitrage{
 address public owner; IPool public POOL; address public uniV3; address public sushiV2; bool public tradingEnabled=true;
 struct Params{address tokenMid;uint24 fee;uint256 minProfit;uint8 direction;}
 event ArbitrageExecuted(address asset,uint256 amount,uint256 profit,uint8 direction);
 modifier onlyOwner(){require(msg.sender==owner,"Not owner");_;}
 constructor(address provider,address _uni,address _sushi){owner=msg.sender;POOL=IPool(IProvider(provider).getPool());uniV3=_uni;sushiV2=_sushi;}
 function setTradingEnabled(bool e)external onlyOwner{tradingEnabled=e;}
 function executeArbitrage(address asset,uint256 amount,address tokenMid,uint24 fee,uint256 minProfit,uint8 direction)external onlyOwner{
  require(tradingEnabled,"Paused");
  POOL.flashLoanSimple(address(this),asset,amount,abi.encode(Params(tokenMid,fee,minProfit,direction)),0);}
 function _v3(address a,address b,uint24 fee,uint256 amt,uint256 minOut)internal returns(uint256){
  IERC20(a).approve(uniV3,amt);
  IV3.P memory p=IV3.P(a,b,fee,address(this),amt,minOut,0);
  return IV3(uniV3).exactInputSingle(p);}
 function _v2(address a,address b,uint256 amt,uint256 minOut)internal returns(uint256){
  IERC20(a).approve(sushiV2,amt);
  address[] memory path=new address[](2);path[0]=a;path[1]=b;
  return IV2(sushiV2).swapExactTokensForTokens(amt,minOut,path,address(this),block.timestamp+300)[1];}
 function _run(address asset,uint256 amount,uint256 owed,Params memory p)internal returns(uint256){
  if(p.direction==0){
   uint256 mid=_v3(asset,p.tokenMid,p.fee,amount,0);
   return _v2(p.tokenMid,asset,mid,owed+p.minProfit);
  }else{
   uint256 mid=_v2(asset,p.tokenMid,amount,0);
   return _v3(p.tokenMid,asset,p.fee,mid,owed+p.minProfit);
  }}
 function executeOperation(address asset,uint256 amount,uint256 premium,address initiator,bytes calldata data)external returns(bool){
  require(msg.sender==address(POOL),"Only Aave");
  require(initiator==address(this),"Only self");
  Params memory p=abi.decode(data,(Params));
  uint256 owed=amount+premium;
  uint256 finalAmt=_run(asset,amount,owed,p);
  IERC20(asset).approve(address(POOL),owed);
  if(finalAmt>owed)IERC20(asset).transfer(owner,finalAmt-owed);
  emit ArbitrageExecuted(asset,amount,finalAmt-owed,p.direction);
  return true;}
 function withdraw(address t)external onlyOwner{IERC20(t).transfer(owner,IERC20(t).balanceOf(address(this)));}
 receive()external payable{}}
