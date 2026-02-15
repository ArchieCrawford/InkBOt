
import { defineChain } from 'viem';

export const inkMainnet = defineChain({
  id: 57073,
  name: 'Ink',
  network: 'ink',
  nativeCurrency: {
    decimals: 18,
    name: 'Ether',
    symbol: 'ETH',
  },
  rpcUrls: {
    default: {
      http: ['https://rpc-mainnet.inkonchain.com'],
      webSocket: ['wss://rpc-mainnet.inkonchain.com/ws'],
    },
    public: {
      http: ['https://rpc-mainnet.inkonchain.com'],
      webSocket: ['wss://rpc-mainnet.inkonchain.com/ws'],
    },
  },
  blockExplorers: {
    default: { name: 'InkScan', url: 'https://explorer.inkonchain.com' },
  },
});

export const CONFIG = {
    TOKEN_FACTORY_ADDRESS: '0x1D74317d760f2c72A94386f50E8D10f2C902b899',
    RPC_URL: 'https://rpc-mainnet.inkonchain.com',
    WS_RPC_URL: 'wss://rpc-mainnet.inkonchain.com/ws',
    EXPLORER_URL: 'https://explorer.inkonchain.com',
    CHAIN: inkMainnet,
    REFRESH_INTERVAL: 5000,
    REFERRAL_CODE: 'INKRADAR',
    SCORING: {
        WEIGHTS: {
            BUY_PRESSURE: 0.4,
            VOLUME_VELOCITY: 0.3,
            WHALE_ACTIVITY: 0.2,
            TRADE_FREQUENCY: 0.1
        }
    }
};

export const FACTORY_ABI = [
    {
        name: 'createToken',
        type: 'function',
        stateMutability: 'payable',
        inputs: [
            {
                name: 'metadata',
                type: 'tuple',
                components: [
                    { name: 'name', type: 'string' },
                    { name: 'ticker', type: 'string' },
                    { name: 'description', type: 'string' },
                    { name: 'imageUrl', type: 'string' },
                    { name: 'telegram', type: 'string' },
                    { name: 'twitter', type: 'string' },
                    { name: 'website', type: 'string' },
                    { name: 'owner', type: 'address' },
                    { name: 'createdAt', type: 'uint256' }
                ]
            },
            { name: '_referral', type: 'string' }
        ],
        outputs: [{ name: '', type: 'address' }]
    },
    {
        name: 'createAndBuyToken',
        type: 'function',
        stateMutability: 'payable',
        inputs: [
            {
                name: 'metadata',
                type: 'tuple',
                components: [
                    { name: 'name', type: 'string' },
                    { name: 'ticker', type: 'string' },
                    { name: 'description', type: 'string' },
                    { name: 'imageUrl', type: 'string' },
                    { name: 'telegram', type: 'string' },
                    { name: 'twitter', type: 'string' },
                    { name: 'website', type: 'string' },
                    { name: 'owner', type: 'address' },
                    { name: 'createdAt', type: 'uint256' }
                ]
            },
            { name: '_referral', type: 'string' }
        ],
        outputs: [{ name: '', type: 'address' }]
    },
    {
        name: 'buy',
        type: 'function',
        stateMutability: 'payable',
        inputs: [
            { name: 'tokenAddress', type: 'address' },
            { name: 'ethAmount', type: 'uint256' },
            { name: '_referral', type: 'string' }
        ],
        outputs: [{ name: '', type: 'uint256' }]
    },
    {
        name: 'sell',
        type: 'function',
        stateMutability: 'nonpayable',
        inputs: [
            { name: 'tokenAddress', type: 'address' },
            { name: 'tokenAmount', type: 'uint256' }
        ],
        outputs: [{ name: '', type: 'uint256' }]
    },
    {
        anonymous: false,
        inputs: [
            { indexed: true, name: 'tokenAddress', type: 'address' },
            { indexed: false, name: 'name', type: 'string' },
            { indexed: false, name: 'symbol', type: 'string' },
            { indexed: false, name: 'metadata', type: 'string' },
            { indexed: true, name: 'owner', type: 'address' }
        ],
        name: 'TokenCreated',
        type: 'event'
    },
    {
        anonymous: false,
        inputs: [
            { indexed: true, name: 'token', type: 'address' },
            { indexed: false, name: 'txType', type: 'uint8' },
            { indexed: false, name: 'price', type: 'uint256' },
            { indexed: false, name: 'tokenAmount', type: 'uint256' },
            { indexed: false, name: 'ethAmount', type: 'uint256' },
            { indexed: true, name: 'trader', type: 'address' }
        ],
        name: 'TokenPriceUpdate',
        type: 'event'
    },
    {
        inputs: [
            { name: 'tokenAddress', type: 'address' },
            { name: 'ethAmount', type: 'uint256' }
        ],
        name: 'getQuoteBuy',
        outputs: [{ name: '', type: 'uint256' }],
        stateMutability: 'view',
        type: 'function'
    },
    {
        inputs: [
            { name: 'tokenAddress', type: 'address' },
            { name: 'tokenAmount', type: 'uint256' }
        ],
        name: 'getQuoteSell',
        outputs: [{ name: '', type: 'uint256' }],
        stateMutability: 'view',
        type: 'function'
    }
];
