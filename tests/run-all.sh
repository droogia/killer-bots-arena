#!/bin/sh
# Headless test suites (Node 18+). Run from anywhere: sh tests/run-all.sh
cd "$(dirname "$0")"
GAME=../killer-bots-arena.html
echo "== BotASM compiler + interpreter";  node asmtest.js "$GAME" | grep -E "FAIL|matches"
echo "== Weapons + preset tournament";    node wtest.js "$GAME" | grep -E "FAIL|win rate|all passed|FAILED"
echo "== Bot specs / builder rules";      node btest.js "$GAME" | grep -E "FAIL|all passed|FAILED"
echo "== BOTASM.md manual vs game";      node doctest.js "$GAME" ../BOTASM.md | grep -E "FAIL|examples|all passed|FAILED"
echo "== Sudden death";                   node sdtest.js "$GAME" | grep -E "FAIL|time-outs|all passed|FAILED"
