# Ink On-Chain Radar: Discovery & Alerts Bot

A production-ready real-time indexing and alerting system for the Ink ecosystem, specifically targeting the **InkySwap TokenFactory**.

## 🚀 Overview

This bot monitors the Ink mainnet directly via the `TokenFactory` contract. It bypasses scraping by listening to on-chain events (`TokenCreated`, `TokenPriceUpdate`) and computing real-time analytics for every token launched.

### Core Features
- **Real-Time Indexer**: Subscribes to TokenFactory events via `viem`.
- **Trending Score Engine**: Calculates a 0-100 score based on buy/sell pressure, volume velocity, and whale activity.
- **Risk Indicators**: Automated heuristics to flag low liquidity, high sell pressure, and wallet dominance.
- **Alert Dispatcher**: Integrated logic for Telegram and Bluesky notifications.
- **Web Dashboard**: High-fidelity React monitoring interface with live feeds and token depth analysis.

## 🛠 Tech Stack
- **Indexer**: `viem` (Type-safe Ethereum library)
- **Frontend**: React 18, Tailwind CSS, Lucide Icons, Recharts
- **Environment**: ESM Modules (Zero-build deployment)
- **Logic**: TypeScript-ready JavaScript

## 🏗 Project Structure
- `/src/indexer/`: On-chain event listeners and RPC connectivity.
- `/src/scoring/`: Logic for trending scores and risk heuristics.
- `/src/storage/`: Data persistence layer (IndexedDB/Mock for demo).
- `/src/main.js`: Main React application and bot bootstrap.
- `/src/config.js`: Contract addresses, ABIs, and network constants.

## 📝 Setup for Production
1. Update `INK_WS_RPC_URL` in `config.js` with your private RPC for higher rate limits.
2. Replace the `socials/` mocks with real API calls to Telegram/Bluesky.
3. For server-side deployment, wrap the indexer in a Node.js Fastify process and replace the mock storage with a SQLite `repo.ts`.

## 🛡 Disclaimer
Indicators provided by the bot are heuristics only. They do not constitute financial advice. Always DYOR before interacting with new on-chain tokens.
