// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
interface IERC20{function approve(address,uint256)external returns(bool);function balanceOf(address)external view returns(uint256);function transfer(address,uint256)external returns(bool);}
interface IProvider{function getPool()external view returns(address);}
interface IPool{function flashLoanSimple(address,address,uint256,bytes calldata,uint16)external;}
interface IUni{struct P{address tokenIn;address tokenOut;uint24 fee;address recipient;uint256 deadline;uint256 amountIn;uint256 amountOutMinimum;uint160 sqrtPriceLimitX96;}function exactInputSingle(P calldata)external payable returns(uint256);}
interface ISushi{function swapExactTokensForTokens(uint256,uint256,address[] calldata,address,uint256)external returns(uint256[] memory);}
contract FlashArbitrage{
 address public owner; address public pool; address public uni; address public sushi;
 constructor(address provider,address _uni,address _sushi){owner=msg.sender;pool=IProvider(provider).getPool();uni=_uni;sushi=_sushi;}
 modifier onlyOwner(){require(msg.sender==owner,"Not owner");_;}
 function startArbitrage(address asset,uint256 amount,address tokenOut,uint24 fee,bool uniFirst,uint256 minProfit)external onlyOwner{
  bytes memory params=abi.encode(tokenOut,fee,uniFirst,minProfit);
  IPool(pool).flashLoanSimple(address(this),asset,amount,params,0);
 }
 function executeOperation(address asset,uint256 amount,uint256 premium,address initiator,bytes calldata params)external returns(bool){
  require(msg.sender==pool,"Only Aave"); require(initiator==address(this),"Only self");
  (address tokenOut,uint24 fee,bool uniFirst,uint256 minProfit)=abi.decode(params,(address,uint24,bool,uint256));
  uint256 mid;
  if(uniFirst){mid=_uniSwap(asset,tokenOut,amount,fee); _sushiSwap(tokenOut,asset,mid);}
  else{mid=_sushiSwap(asset,tokenOut,amount); _uniSwap(tokenOut,asset,mid,fee);}
  uint256 repay=amount+premium; uint256 bal=IERC20(asset).balanceOf(address(this));
  require(bal>=repay+minProfit,"Not profitable");
  uint256 profit=bal-repay;
  if(profit>0){require(IERC20(asset).transfer(owner,profit),"Profit transfer failed");}
  require(IERC20(asset).approve(pool,repay),"Approve failed");
  return true;
 }
 function _uniSwap(address a,address b,uint256 amt,uint24 fee)internal returns(uint256){
  require(IERC20(a).approve(uni,amt),"Approve failed");
  return IUni(uni).exactInputSingle(IUni.P(a,b,fee,address(this),block.timestamp+300,amt,0,0));
 }
 function _sushiSwap(address a,address b,uint256 amt)internal returns(uint256){
  require(IERC20(a).approve(sushi,amt),"Approve failed");
  address[] memory path=new address[](2); path[0]=a; path[1]=b;
  uint256[] memory out=ISushi(sushi).swapExactTokensForTokens(amt,0,path,address(this),block.timestamp+300);
  return out[1];
 }
 function withdraw(address token)external onlyOwner{uint256 b=IERC20(token).balanceOf(address(this));require(IERC20(token).transfer(owner,b),"Transfer failed");}
 receive()external payable{}
}
