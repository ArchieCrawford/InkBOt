/**
 * Logo Resolver for Ink Ecosystem Tokens
 * Implements a prioritized fallback resolution logic: 
 * 1) InkyPump API: Fetches metadata for specific pump tokens (image_url field).
 * 2) InkySwap Token List: Fallback to the global DEX token list (logoURI field).
 * 3) Default Icon: Styled placeholder if no remote asset is found.
 * 
 * Includes a 15-minute in-memory cache to prevent redundant API calls.
 */

const LOGO_CACHE = new Map();
const CACHE_DURATION = 15 * 60 * 1000; // 15 minutes

const DEFAULT_INK_ICON = 'https://rosebud.ai/assets/inky-mascot.webp?YuFl'; 

export async function resolveTokenLogo(address, symbol) {
    if (!address) return DEFAULT_INK_ICON;
    
    const now = Date.now();
    const cached = LOGO_CACHE.get(address.toLowerCase());
    
    if (cached && (now - cached.timestamp < CACHE_DURATION)) {
        return cached.url;
    }

    try {
        // 1) Try InkyPump metadata
        // API Docs: https://docs.inkyswap.com/api-reference/inkypump/get-token
        const pumpResp = await fetch(`https://inkypump.com/api/token?address=${address}`);
        if (pumpResp.ok) {
            const json = await pumpResp.json();
            if (json && json.image_url) {
                LOGO_CACHE.set(address.toLowerCase(), { url: json.image_url, timestamp: now });
                return json.image_url;
            }
        }

        // 2) Fallback to InkySwap token list
        const listResp = await fetch(`https://inkyswap.com/api/tokens`);
        if (listResp.ok) {
            const data = await listResp.json();
            const tokens = data.tokens || [];
            const match = tokens.find(t => t.address.toLowerCase() === address.toLowerCase());
            if (match && match.logoURI) {
                LOGO_CACHE.set(address.toLowerCase(), { url: match.logoURI, timestamp: now });
                return match.logoURI;
            }
        }
    } catch (error) {
        console.warn(`Failed to resolve logo for ${symbol} (${address}):`, error);
    }

    // 3) Final fallback
    return DEFAULT_INK_ICON;
}

export function getCachedLogo(address) {
    const cached = LOGO_CACHE.get(address?.toLowerCase());
    return cached ? cached.url : null;
}
