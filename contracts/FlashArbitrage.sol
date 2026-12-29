// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;
import {IPool} from "@aave/core-v3/contracts/interfaces/IPool.sol";
import {IFlashLoanSimpleReceiver} from "@aave/core-v3/contracts/flashloan/interfaces/IFlashLoanSimpleReceiver.sol";
import {IPoolAddressesProvider} from "@aave/core-v3/contracts/interfaces/IPoolAddressesProvider.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";
interface IV3Router{struct P{address tokenIn;address tokenOut;uint24 fee;address recipient;uint256 amountIn;uint256 amountOutMinimum;uint160 sqrtPriceLimitX96;}function exactInputSingle(P calldata)external payable returns(uint256);}
interface IV2Router{function swapExactTokensForTokens(uint256,uint256,address[] calldata,address,uint256)external returns(uint256[] memory);}
/// direction 0 = buy mid on UniswapV3, sell on SushiV2. direction 1 = reverse.
contract FlashArbitrage is IFlashLoanSimpleReceiver,Ownable{
 IPool public immutable POOL; IPoolAddressesProvider public immutable ADDRESSES_PROVIDER;
 address public immutable uniV3; address public immutable sushiV2; bool public tradingEnabled=true;
 event ArbitrageExecuted(address asset,uint256 amount,uint256 profit,uint8 direction);
 constructor(address provider,address _uni,address _sushi)Ownable(msg.sender){ADDRESSES_PROVIDER=IPoolAddressesProvider(provider);POOL=IPool(ADDRESSES_PROVIDER.getPool());uniV3=_uni;sushiV2=_sushi;}
 function setTradingEnabled(bool e)external onlyOwner{tradingEnabled=e;}
 function executeArbitrage(address asset,uint256 amount,address tokenMid,uint24 fee,uint256 minProfit,uint8 direction)external onlyOwner{
  require(tradingEnabled,"Paused");require(direction<2,"Bad dir");
  POOL.flashLoanSimple(address(this),asset,amount,abi.encode(tokenMid,fee,minProfit,direction),0);}
 function _v3(address tin,address tout,uint24 fee,uint256 amt,uint256 minOut)internal returns(uint256){IERC20(tin).approve(uniV3,amt);return IV3Router(uniV3).exactInputSingle(IV3Router.P(tin,tout,fee,address(this),amt,minOut,0));}
 function _v2(address tin,address tout,uint256 amt,uint256 minOut)internal returns(uint256){IERC20(tin).approve(sushiV2,amt);address[] memory path=new address[](2);path[0]=tin;path[1]=tout;uint256[] memory out=IV2Router(sushiV2).swapExactTokensForTokens(amt,minOut,path,address(this),block.timestamp+300);return out[1];}
 function executeOperation(address asset,uint256 amount,uint256 premium,address initiator,bytes calldata params)external override returns(bool){
  require(msg.sender==address(POOL),"Only Aave");require(initiator==address(this),"Only self");
  (address tokenMid,uint24 fee,uint256 minProfit,uint8 direction)=abi.decode(params,(address,uint24,uint256,uint8));
  uint256 owed=amount+premium;uint256 mid;uint256 finalAmt;
  if(direction==0){mid=_v3(asset,tokenMid,fee,amount,0);finalAmt=_v2(tokenMid,asset,mid,owed+minProfit);}
  else{mid=_v2(asset,tokenMid,amount,0);finalAmt=_v3(tokenMid,asset,fee,mid,owed+minProfit);}
  uint256 profit=finalAmt-owed;IERC20(asset).approve(address(POOL),owed);
  if(profit>0)IERC20(asset).transfer(owner(),profit);
  emit ArbitrageExecuted(asset,amount,profit,direction);return true;}
 function withdraw(address t)external onlyOwner{IERC20(t).transfer(owner(),IERC20(t).balanceOf(address(this)));}
 function withdrawETH()external onlyOwner{payable(owner()).transfer(address(this).balance);}
 receive()external payable{}}
