#!/bin/bash

# Business Directory Feature Prompts Manager

PROGRESS_FILE="/opt/abudhabimalayalees/.prompts-progress"

# Initialize if doesn't exist
[ ! -f "$PROGRESS_FILE" ] && echo "0" > "$PROGRESS_FILE"

CURRENT=$(cat "$PROGRESS_FILE")

case "$1" in
  next)
    NEXT=$((CURRENT + 1))
    if [ $NEXT -gt 28 ]; then
      echo "✅ All 28 prompts completed!"
      exit 0
    fi
    
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo "📋 PROMPT $NEXT / 28"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    echo ""
    echo "👉 Copy the prompt below and paste into Claude Code:"
    echo ""
    echo "When done, run: ./manage-prompts.sh done $NEXT"
    echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
    ;;
    
  done)
    if [ -z "$2" ]; then
      echo "❌ Usage: ./manage-prompts.sh done <prompt_number>"
      exit 1
    fi
    
    echo "$2" > "$PROGRESS_FILE"
    NEXT=$((${2} + 1))
    echo "✅ Prompt $2 completed! ($2 / 28)"
    
    if [ $NEXT -le 28 ]; then
      echo "Next prompt: ./manage-prompts.sh next"
    else
      echo "🎉 All 28 prompts completed!"
    fi
    ;;
    
  status)
    PERCENT=$((CURRENT * 100 / 28))
    echo "Progress: $CURRENT / 28 ($PERCENT%)"
    [ $CURRENT -lt 28 ] && echo "Next: ./manage-prompts.sh next"
    ;;
    
  *)
    echo "Usage: $0 {next|done <num>|status}"
    ;;
esac
