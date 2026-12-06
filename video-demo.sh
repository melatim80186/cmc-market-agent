#!/bin/bash
# On-screen demo for the CMC hackathon video.
# Run inside xterm under Xvfb; CMC_API_KEY comes from the environment
# (passed by the recorder via the stored connector surrogate, never printed).
cd ~/workspace/bug-bounty/makefun/hackathon-push/cmc-agents || exit 1
GREEN='\033[1;32m'
NC='\033[0m'

run() {
  echo -e "${GREEN}\$ $*${NC}"
  sleep 1
  "$@"
}

clear
echo "CMC Market Agent — live demo (CoinMarketCap API)"
sleep 2
run npm run brief
sleep 5
clear
run npm run demo
sleep 6
clear
run npm run ask -- "price of BTC and ETH"
sleep 5
clear
echo -e "${GREEN}\$ git log --oneline -2${NC}"
sleep 1
git log --oneline -2
echo
echo "github.com/melatim80186/cmc-market-agent"
sleep 5
