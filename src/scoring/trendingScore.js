
import { CONFIG } from '../config.js';

export function calculateTrendingScore(stats) {
    if (!stats) return 0;

    const {
        buyVolume,
        sellVolume,
        buyCount,
        sellCount,
        uniqueTraders,
        lastPriceChange
    } = stats;

    const totalVolume = buyVolume + sellVolume;
    const totalTrades = buyCount + sellCount;

    if (totalTrades === 0) return 0;

    // 1. Buy Pressure (0-1)
    const buyPressure = buyCount / totalTrades;

    // 2. Volume Velocity (normalized)
    const volVelocity = Math.min(totalVolume / 1e18, 5) / 5; // Caps at 5 ETH

    // 3. Trade Frequency
    const tradeFreq = Math.min(totalTrades / 50, 1); // Caps at 50 trades in window

    // 4. Whale Factor
    const maxTrade = stats.maxEthAmount || 0;
    const whaleFactor = Math.min(maxTrade / 1e18, 1); // Caps at 1 ETH trade

    const score = (
        buyPressure * CONFIG.SCORING.WEIGHTS.BUY_PRESSURE +
        volVelocity * CONFIG.SCORING.WEIGHTS.VOLUME_VELOCITY +
        tradeFreq * CONFIG.SCORING.WEIGHTS.TRADE_FREQUENCY +
        whaleFactor * CONFIG.SCORING.WEIGHTS.WHALE_ACTIVITY
    ) * 100;

    return Math.round(score);
}

export function generateRiskFlags(stats, token) {
    const flags = [];

    if (stats.sellCount > stats.buyCount * 2) {
        flags.push({ type: 'CRITICAL', label: 'High Sell Pressure', icon: 'AlertTriangle' });
    }

    if (stats.buyVolume < 0.1 * 1e18 && stats.buyCount > 5) {
        flags.push({ type: 'WARNING', label: 'Low Liquidity', icon: 'Droplets' });
    }

    if (stats.uniqueTraders < 3 && stats.totalTrades > 10) {
        flags.push({ type: 'WARNING', label: 'Single Wallet Dominance', icon: 'User' });
    }

    if (stats.priceChange > 50) {
        flags.push({ type: 'INFO', label: 'Extreme Volatility', icon: 'Zap' });
    }

    return flags;
}
