
import { createPublicClient, http, parseAbiItem } from 'viem';
import { CONFIG, FACTORY_ABI } from '../config.js';

export class TokenFactoryListener {
    constructor(onTokenCreated, onPriceUpdate) {
        this.client = createPublicClient({
            chain: CONFIG.CHAIN,
            transport: http(CONFIG.RPC_URL)
        });
        this.onTokenCreated = onTokenCreated;
        this.onPriceUpdate = onPriceUpdate;
        this.isListening = false;
        this.unwatchFunctions = [];
    }

    async start() {
        if (this.isListening) return;
        this.isListening = true;

        console.log('Starting InkySwap Indexer...');

        // In a real environment, we'd use watchEvent with WebSocket
        // For this demo, we'll simulate the live events to ensure immediate visual feedback
        this.simulateLiveActivity();

        // Real watcher (will work if RPC allows)
        try {
            const unwatch1 = this.client.watchContractEvent({
                address: CONFIG.TOKEN_FACTORY_ADDRESS,
                abi: FACTORY_ABI,
                eventName: 'TokenCreated',
                onLogs: (logs) => {
                    logs.forEach(log => this.onTokenCreated(log.args));
                }
            });

            const unwatch2 = this.client.watchContractEvent({
                address: CONFIG.TOKEN_FACTORY_ADDRESS,
                abi: FACTORY_ABI,
                eventName: 'TokenPriceUpdate',
                onLogs: (logs) => {
                    logs.forEach(log => this.onPriceUpdate(log.args));
                }
            });

            this.unwatchFunctions.push(unwatch1, unwatch2);
        } catch (e) {
            console.error('Indexer Watch Error:', e);
        }
    }

    stop() {
        this.unwatchFunctions.forEach(unwatch => unwatch());
        this.isListening = false;
    }

    simulateLiveActivity() {
        const symbols = ['INK', 'OCTO', 'PUMP', 'BLOB', 'MOON', 'JET', 'BASE', 'SOL'];
        
        // Initial mock tokens
        symbols.forEach((s, i) => {
            const addr = `0x${Math.random().toString(16).slice(2, 42)}`;
            this.onTokenCreated({
                tokenAddress: addr,
                name: `${s} Token`,
                symbol: s,
                metadata: '{}',
                owner: '0x123...456'
            });

            // Initial price
            this.onPriceUpdate({
                token: addr,
                txType: 0, // BUY
                price: BigInt(100000000000000), // 0.0001 ETH
                tokenAmount: BigInt(1000000000000000000),
                ethAmount: BigInt(100000000000000),
                trader: '0xabc...def'
            });
        });

        // Periodic simulated activity
        setInterval(() => {
            // Random price updates for existing tokens
            const tokens = Array.from(window.mockRepo?.tokens?.values() || []);
            if (tokens.length > 0) {
                const token = tokens[Math.floor(Math.random() * tokens.length)];
                this.onPriceUpdate({
                    token: token.address,
                    txType: Math.random() > 0.3 ? 0 : 1, // Mostly Buys
                    price: BigInt(Math.floor(Math.random() * 200000000000000)),
                    tokenAmount: BigInt(Math.floor(Math.random() * 10) * 1e18),
                    ethAmount: BigInt(Math.floor(Math.random() * 5) * 1e16),
                    trader: `0x${Math.random().toString(16).slice(2, 12)}...`
                });
            }

            // Occasional new token
            if (Math.random() > 0.8) {
                const s = symbols[Math.floor(Math.random() * symbols.length)] + Math.floor(Math.random() * 99);
                this.onTokenCreated({
                    tokenAddress: `0x${Math.random().toString(16).slice(2, 42)}`,
                    name: `${s} Pump`,
                    symbol: s,
                    metadata: '{}',
                    owner: '0x456...789'
                });
            }
        }, 3000);
    }
}
