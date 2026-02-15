
import { encodeFunctionData, isAddress, parseUnits } from 'viem';
import { CONFIG, FACTORY_ABI } from '../config.js';
import { db } from '../storage/db.js';

export const validateTokenMetadata = (data) => {
    const errors = [];
    if (!data.name || data.name.trim().length === 0) errors.push('Name is required');
    if (!data.ticker || !/^[A-Z0-9]{1,10}$/.test(data.ticker)) errors.push('Ticker must be 1-10 uppercase alphanumeric characters');
    if (!data.walletAddress || !isAddress(data.walletAddress)) errors.push('Valid wallet address is required');
    
    const urlPattern = /^(https?:\/\/)?([\da-z.-]+)\.([a-z.]{2,6})([/\w .-]*)*\/?$/;
    if (data.imageUrl && !urlPattern.test(data.imageUrl)) errors.push('Invalid Image URL');
    
    return errors;
};

export const createDeploymentPayload = async (data) => {
    const errors = validateTokenMetadata(data);
    if (errors.length > 0) {
        throw new Error(errors.join(', '));
    }

    const mode = data.mode === 'createAndBuy' ? 'createAndBuyToken' : 'createToken';
    const initialEth = data.initialEth || '0';
    const value = parseUnits(initialEth, 18);

    const metadata = {
        name: data.name,
        ticker: data.ticker,
        description: data.description || '',
        imageUrl: data.imageUrl || '',
        telegram: data.telegram || '',
        twitter: data.twitter || '',
        website: data.website || '',
        owner: data.walletAddress,
        createdAt: BigInt(Math.floor(Date.now() / 1000))
    };

    const callData = encodeFunctionData({
        abi: FACTORY_ABI,
        functionName: mode,
        args: [metadata, CONFIG.REFERRAL_CODE]
    });

    const txRequest = await db.addTxRequest({
        metadata,
        referral: CONFIG.REFERRAL_CODE,
        mode: data.mode,
        to: CONFIG.TOKEN_FACTORY_ADDRESS,
        data: callData,
        value: value.toString(),
        walletAddress: data.walletAddress
    });

    return {
        requestId: txRequest.id,
        chainId: CONFIG.CHAIN.id,
        to: CONFIG.TOKEN_FACTORY_ADDRESS,
        data: callData,
        value: '0x' + value.toString(16),
        signingLink: `${window.location.origin}/?tab=sign&requestId=${txRequest.id}`
    };
};

export const createBuyPayload = async (data) => {
    if (!isAddress(data.tokenAddress)) throw new Error('Invalid token address');
    if (!isAddress(data.walletAddress)) throw new Error('Invalid wallet address');
    const ethAmount = parseUnits(data.ethAmount || '0', 18);
    if (ethAmount <= 0n) throw new Error('Buy amount must be greater than 0');

    const callData = encodeFunctionData({
        abi: FACTORY_ABI,
        functionName: 'buy',
        args: [data.tokenAddress, ethAmount, CONFIG.REFERRAL_CODE]
    });

    const txRequest = await db.addTxRequest({
        type: 'buy',
        tokenAddress: data.tokenAddress,
        referral: CONFIG.REFERRAL_CODE,
        to: CONFIG.TOKEN_FACTORY_ADDRESS,
        data: callData,
        value: ethAmount.toString(),
        walletAddress: data.walletAddress,
        metadata: { ticker: data.ticker || 'Token' }
    });

    return {
        requestId: txRequest.id,
        chainId: CONFIG.CHAIN.id,
        to: CONFIG.TOKEN_FACTORY_ADDRESS,
        data: callData,
        value: '0x' + ethAmount.toString(16),
        signingLink: `${window.location.origin}/?tab=sign&requestId=${txRequest.id}`
    };
};

export const createSellPayload = async (data) => {
    if (!isAddress(data.tokenAddress)) throw new Error('Invalid token address');
    if (!isAddress(data.walletAddress)) throw new Error('Invalid wallet address');
    const tokenAmount = parseUnits(data.tokenAmount || '0', 18); // Assuming 18 decimals for simplicity in this helper
    if (tokenAmount <= 0n) throw new Error('Sell amount must be greater than 0');

    const callData = encodeFunctionData({
        abi: FACTORY_ABI,
        functionName: 'sell',
        args: [data.tokenAddress, tokenAmount]
    });

    const txRequest = await db.addTxRequest({
        type: 'sell',
        tokenAddress: data.tokenAddress,
        to: CONFIG.TOKEN_FACTORY_ADDRESS,
        data: callData,
        value: '0',
        walletAddress: data.walletAddress,
        metadata: { ticker: data.ticker || 'Token' }
    });

    return {
        requestId: txRequest.id,
        chainId: CONFIG.CHAIN.id,
        to: CONFIG.TOKEN_FACTORY_ADDRESS,
        data: callData,
        value: '0x0',
        signingLink: `${window.location.origin}/?tab=sign&requestId=${txRequest.id}`
    };
};
