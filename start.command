#!/bin/bash
cd "$(dirname "$0")/frontend" || exit 1

# Finder에서 실행하면 PATH가 짧아서 Homebrew, nvm 경로를 직접 추가
export PATH="/opt/homebrew/bin:/usr/local/bin:$PATH"
[ -s "$HOME/.nvm/nvm.sh" ] && . "$HOME/.nvm/nvm.sh"

wait_key() {
  read -n 1 -s -r -p "아무 키나 누르면 창이 닫혀요."
  echo
}

if ! command -v node >/dev/null 2>&1; then
  echo "Node.js가 설치되어 있지 않아요."
  if command -v brew >/dev/null 2>&1; then
    echo "Homebrew로 설치할게요..."
    if brew install node; then
      echo "설치가 끝났어요."
    else
      echo "설치에 실패했어요."
      wait_key
      exit 1
    fi
  else
    echo "열리는 페이지에서 LTS 버전(macOS 설치 파일)을 받아 설치한 뒤 start.command를 다시 실행해 주세요."
    open "https://nodejs.org/ko"
    wait_key
    exit 1
  fi
fi

# 설치 안 됐거나, 다른 OS에서 설치됐거나, 의존성이 바뀌었으면 다시 설치
if [ ! -x node_modules/.bin/vite ] || ! cmp -s package-lock.json node_modules/.lock-copy-mac; then
  echo "필요한 파일을 설치하고 있어요. 처음에는 몇 분 걸릴 수 있어요..."
  if ! npm ci --no-audit --no-fund; then
    echo
    echo "설치에 실패했어요. 인터넷 연결을 확인하고 다시 실행해 주세요."
    wait_key
    exit 1
  fi
  cp package-lock.json node_modules/.lock-copy-mac
fi

echo
echo "실행 중이에요. 잠시 뒤 브라우저가 열려요."
echo "끝내려면 이 창에서 Control+C를 누르거나 창을 닫으세요."
echo
npm run dev -- --open
