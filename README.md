# TRADING123 FINAL

## Website (GitHub Pages) - this part is ready now
Upload these 3 files to the ROOT of your GitHub repo, replacing the old ones:
- index.html
- app.js
- config.js
Then wait 2 minutes and open https://charliehughes1989.github.io/Trading/ with Ctrl+Shift+R.
Live chart, live scans, ETH price, MetaMask connect all work straight away.

## Trading (next stage, when ready)
Website alone cannot trade automatically. You also need:
1. contracts/FlashArbitrage.sol deployed on Arbitrum (Remix, single file, no imports)
2. scanner/index.js running on your laptop or a free Oracle Cloud server
Put the deployed contract address in config.js and re-upload that one file.
