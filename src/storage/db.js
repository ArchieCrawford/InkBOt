
import { calculateTrendingScore, generateRiskFlags } from '../scoring/trendingScore.js';

class MockRepo {
    constructor() {
        this.tokens = new Map();
        this.snapshots = new Map();
        this.alerts = [];
        this.tradeHistory = [];
        this.txRequests = new Map();
    }

    async addTxRequest(request) {
        const id = Math.random().toString(36).slice(2, 11);
        const newRequest = {
            id,
            ...request,
            status: 'pending',
            createdAt: new Date()
        };
        this.txRequests.set(id, newRequest);
        return newRequest;
    }

    getTxRequest(id) {
        return this.txRequests.get(id);
    }

    updateTxStatus(id, status, hash = null) {
        const req = this.txRequests.get(id);
        if (req) {
            req.status = status;
            if (hash) req.signedTxHash = hash;
            this.txRequests.set(id, req);
        }
    }

    async addToken(token) {
        if (!this.tokens.has(token.tokenAddress)) {
            const newToken = {
                address: token.tokenAddress,
                name: token.name,
                symbol: token.symbol,
                deployer: token.owner,
                createdAt: new Date(),
                stats: {
                    buyVolume: 0,
                    sellVolume: 0,
                    buyCount: 0,
                    sellCount: 0,
                    uniqueTraders: new Set(),
                    maxEthAmount: 0,
                    trades: []
                },
                score: 0,
                flags: []
            };
            this.tokens.set(token.tokenAddress, newToken);
            return newToken;
        }
    }

    async addPriceUpdate(update) {
        const token = this.tokens.get(update.token);
        if (!token) return;

        const ethAmount = Number(update.ethAmount);
        const isBuy = update.txType === 0;

        // Update stats
        if (isBuy) {
            token.stats.buyVolume += ethAmount;
            token.stats.buyCount++;
        } else {
            token.stats.sellVolume += ethAmount;
            token.stats.sellCount++;
        }

        token.stats.uniqueTraders.add(update.trader);
        if (ethAmount > token.stats.maxEthAmount) {
            token.stats.maxEthAmount = ethAmount;
        }

        const trade = {
            timestamp: new Date(),
            price: Number(update.price) / 1e18,
            ethAmount: ethAmount / 1e18,
            type: isBuy ? 'BUY' : 'SELL',
            trader: update.trader
        };

        token.stats.trades.unshift(trade);
        if (token.stats.trades.length > 100) token.stats.trades.pop();

        // Recalculate score & flags
        token.score = calculateTrendingScore(token.stats);
        token.flags = generateRiskFlags(token.stats, token);

        // Record for global trade history
        this.tradeHistory.unshift({ ...trade, symbol: token.symbol, address: token.address });
        if (this.tradeHistory.length > 50) this.tradeHistory.pop();

        this.checkAlertRules(token, trade);
    }

    checkAlertRules(token, trade) {
        if (token.score > 80 && !token.lastAlerted || (Date.now() - token.lastAlerted > 300000)) {
            const alert = {
                id: Date.now(),
                timestamp: new Date(),
                type: 'TRENDING',
                title: `🔥 $${token.symbol} Trending`,
                message: `$${token.symbol} (${token.name}) reached score ${token.score}/100!`,
                tokenAddress: token.address
            };
            this.alerts.unshift(alert);
            token.lastAlerted = Date.now();
            
            // Dispatch to "socials" (logged to console for demo)
            console.log(`[ALERT] Dispatching to Telegram/Bluesky: ${alert.title}`);
        }
    }

    getTokens() {
        return Array.from(this.tokens.values()).sort((a, b) => b.score - a.score);
    }

    getAlerts() {
        return this.alerts;
    }

    getGlobalTrades() {
        return this.tradeHistory;
    }
}

export const db = new MockRepo();
window.mockRepo = db; // Global access for simulation
