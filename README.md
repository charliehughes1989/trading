# TRADING123 - Complete

Aave V3 flash-loan arbitrage on **Arbitrum**: Uniswap V3 <-> SushiSwap V2, WETH/USDC.
Dashboard at repo root for GitHub Pages. Scanner runs separately (GitHub Pages cannot run it).

> Educational software. No guarantee of profit. Arbitrage is competitive; most scans will show no opportunity after fees/gas. Start in DRY_RUN.

## Upload to GitHub
1. Unzip this file.
2. On GitHub: New repository > name it `trading123` > Create.
3. Upload **the contents** of the unzipped folder (not the folder itself, not node_modules, never .env).
4. Settings > Pages > Branch: `main` / `(root)` > Save. Your dashboard will be at `https://YOURNAME.github.io/trading123/`

## Run locally / on a VPS
```bash
npm install
cp .env.example .env   # Windows: copy .env.example .env
# edit .env: new hot wallet PRIVATE_KEY only, small gas funds
npm run compile
npm run scanner        # DRY_RUN=true by default, sends nothing
```

## Deploy contract
```bash
npm run deploy:sepolia    # test first
npm run deploy:arbitrum   # real, costs gas
```
Then put the address in `.env` CONTRACT_ADDRESS and in `config.js`, re-upload config.js to GitHub.

## Go live (only when you understand it)
Set `DRY_RUN=false` in .env, run `npm run scanner`. Contract reverts if profit < MIN_PROFIT_ETH, so a failed arb costs gas only. Emergency stop from dashboard (owner wallet).

## Files
- index.html / app.js / config.js - MetaMask dashboard (GitHub Pages)
- contracts/FlashArbitrage.sol - Aave V3 receiver, both directions
- scanner/index.js - quotes both directions every block, subtracts 0.05% Aave premium + gas estimate
- scripts/deploy.js - Sepolia / Arbitrum deploy
