// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
// SINGLE FILE VERSION FOR REMIX - no imports needed
interface IPool{function flashLoanSimple(address,address,uint256,bytes calldata,uint16)external;}
interface IProvider{function getPool()external view returns(address);}
interface IERC20{function approve(address,uint256)external returns(bool);function transfer(address,uint256)external returns(bool);function balanceOf(address)external view returns(uint256);}
interface IV3{struct P{address tokenIn;address tokenOut;uint24 fee;address recipient;uint256 amountIn;uint256 amountOutMinimum;uint160 sqrtPriceLimitX96;}function exactInputSingle(P calldata)external payable returns(uint256);}
interface IV2{function swapExactTokensForTokens(uint256,uint256,address[] calldata,address,uint256)external returns(uint256[] memory);}
contract FlashArbitrage{
 address public owner; IPool public POOL; address public uniV3; address public sushiV2; bool public tradingEnabled=true;
 event ArbitrageExecuted(address asset,uint256 amount,uint256 profit,uint8 direction);
 modifier onlyOwner(){require(msg.sender==owner,"Not owner");_;}
 constructor(address provider,address _uni,address _sushi){owner=msg.sender;POOL=IPool(IProvider(provider).getPool());uniV3=_uni;sushiV2=_sushi;}
 function setTradingEnabled(bool e)external onlyOwner{tradingEnabled=e;}
 function executeArbitrage(address asset,uint256 amount,address tokenMid,uint24 fee,uint256 minProfit,uint8 direction)external onlyOwner{
  require(tradingEnabled,"Paused");require(direction<2,"Bad dir");
  POOL.flashLoanSimple(address(this),asset,amount,abi.encode(tokenMid,fee,minProfit,direction),0);}
 function _v3(address a,address b,uint24 fee,uint256 amt,uint256 minOut)internal returns(uint256){IERC20(a).approve(uniV3,amt);return IV3(uniV3).exactInputSingle(IV3.P(a,b,fee,address(this),amt,minOut,0));}
 function _v2(address a,address b,uint256 amt,uint256 minOut)internal returns(uint256){IERC20(a).approve(sushiV2,amt);address[] memory p=new address[](2);p[0]=a;p[1]=b;return IV2(sushiV2).swapExactTokensForTokens(amt,minOut,p,address(this),block.timestamp+300)[1];}
 function executeOperation(address asset,uint256 amount,uint256 premium,address initiator,bytes calldata params)external returns(bool){
  require(msg.sender==address(POOL),"Only Aave");require(initiator==address(this),"Only self");
  (address tokenMid,uint24 fee,uint256 minProfit,uint8 direction)=abi.decode(params,(address,uint24,uint256,uint8));
  uint256 owed=amount+premium;uint256 mid;uint256 finalAmt;
  if(direction==0){mid=_v3(asset,tokenMid,fee,amount,0);finalAmt=_v2(tokenMid,asset,mid,owed+minProfit);}
  else{mid=_v2(asset,tokenMid,amount,0);finalAmt=_v3(tokenMid,asset,fee,mid,owed+minProfit);}
  uint256 profit=finalAmt-owed;IERC20(asset).approve(address(POOL),owed);
  if(profit>0)IERC20(asset).transfer(owner,profit);
  emit ArbitrageExecuted(asset,amount,profit,direction);return true;}
 function withdraw(address t)external onlyOwner{IERC20(t).transfer(owner,IERC20(t).balanceOf(address(this)));}
 receive()external payable{}}
