
import React, { useState, useEffect, useMemo } from 'react';
import { createRoot } from 'react-dom/client';
import htm from 'htm';
import * as Lucide from 'lucide-react';
import * as Recharts from 'recharts';
import { TokenFactoryListener } from './indexer/tokenFactoryListener.js';
import { db } from './storage/db.js';
import { CONFIG } from './config.js';
import { createDeploymentPayload, createBuyPayload, createSellPayload } from './utils/payloadBuilder.js';
import { resolveTokenLogo, getCachedLogo } from './utils/logoResolver.js';

const html = htm.bind(React.createElement);

// Deconstruct icons to make them usable as components in htm
const {
    Activity, 
    AlertTriangle, 
    Bell, 
    ChevronRight, 
    Database, 
    Droplets, 
    ExternalLink, 
    Flame, 
    History, 
    Info, 
    LayoutDashboard, 
    List, 
    Plus, 
    Search, 
    Settings, 
    ShieldAlert, 
    TrendingUp, 
    User, 
    Zap,
    CircleDot
} = Lucide;

const {
    LineChart, 
    Line, 
    XAxis, 
    YAxis, 
    CartesianGrid, 
    Tooltip, 
    ResponsiveContainer,
    AreaChart,
    Area
} = Recharts;

const Card = ({ children, className = "" }) => html`
    <div className=${`bg-[#0a0a0a] border border-[#1a1a1a] rounded-xl overflow-hidden ${className}`}>
        ${children}
    </div>
`;

const Badge = ({ children, variant = "info" }) => {
    const colors = {
        info: "bg-blue-500/10 text-blue-400 border-blue-500/20",
        success: "bg-emerald-500/10 text-emerald-400 border-emerald-500/20",
        warning: "bg-amber-500/10 text-amber-400 border-amber-500/20",
        error: "bg-rose-500/10 text-rose-400 border-rose-500/20",
        purple: "bg-purple-500/10 text-purple-400 border-purple-500/20"
    };
    return html`
        <span className=${`px-2 py-0.5 rounded-full text-[10px] font-bold border ${colors[variant]}`}>
            ${children}
        </span>
    `;
};

const TokenIcon = ({ address, symbol, size = "md" }) => {
    const [logoUrl, setLogoUrl] = useState(getCachedLogo(address));
    const [error, setError] = useState(false);

    useEffect(() => {
        if (!logoUrl && address) {
            resolveTokenLogo(address, symbol).then(url => {
                if (url) setLogoUrl(url);
            });
        }
    }, [address, symbol, logoUrl]);

    const sizeClasses = {
        sm: "w-6 h-6 text-[10px]",
        md: "w-8 h-8 text-xs",
        lg: "w-16 h-16 text-3xl"
    };

    if (!logoUrl || error) {
        return html`
            <div className=${`${sizeClasses[size]} rounded-lg bg-gradient-to-br from-cyan-500/20 to-purple-500/20 flex items-center justify-center text-cyan-400 font-bold border border-cyan-500/10`}>
                ${symbol ? symbol[0] : '?'}
            </div>
        `;
    }

    return html`
        <img 
            src=${logoUrl} 
            alt=${`${symbol} logo`}
            className=${`${sizeClasses[size]} rounded-lg object-cover bg-[#151515] border border-[#1a1a1a]`}
            onError=${() => setError(true)}
        />
    `;
};

const StatItem = ({ label, value, icon: Icon, colorClass }) => html`
    <div className="flex items-center gap-3 p-4 bg-[#0d0d0d] rounded-lg border border-[#1a1a1a]">
        <div className=${`p-2 rounded-lg bg-[#151515] ${colorClass}`}>
            <${Icon} size=${18} />
        </div>
        <div>
            <div className="text-xs text-gray-500 font-medium uppercase tracking-wider">${label}</div>
            <div className="text-lg font-bold mono">${value}</div>
        </div>
    </div>
`;

const TradeModal = ({ token, type, onClose, onSuccess }) => {
    const [amount, setAmount] = useState('');
    const [walletAddress, setWalletAddress] = useState('');
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const data = {
                tokenAddress: token.address,
                walletAddress,
                ticker: token.symbol
            };
            
            let payload;
            if (type === 'buy') {
                payload = await createBuyPayload({ ...data, ethAmount: amount });
            } else {
                payload = await createSellPayload({ ...data, tokenAmount: amount });
            }
            onSuccess(payload);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return html`
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[200] flex items-center justify-center p-4">
            <${Card} className="w-full max-w-md p-8 animate-in zoom-in duration-200">
                <div className="flex justify-between items-center mb-6">
                    <h2 className="text-xl font-black text-white uppercase tracking-wider">${type} $${token.symbol}</h2>
                    <button onClick=${onClose} className="text-gray-500 hover:text-white transition-colors">
                        <${ChevronRight} size=${24} className="rotate-180" />
                    </button>
                </div>

                <form onSubmit=${handleSubmit} className="space-y-6">
                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-500 uppercase">
                            ${type === 'buy' ? 'Amount to Spend (ETH)' : 'Amount to Sell'}
                        </label>
                        <input 
                            className="w-full bg-[#111] border border-[#222] rounded-lg p-4 text-lg font-bold focus:border-cyan-500 outline-none mono" 
                            type="number" step="0.000001"
                            value=${amount} 
                            onChange=${e => setAmount(e.target.value)} 
                            placeholder="0.00"
                        />
                    </div>

                    <div className="space-y-2">
                        <label className="text-[10px] font-bold text-gray-500 uppercase">Your Wallet Address</label>
                        <input 
                            className="w-full bg-[#111] border border-[#222] rounded-lg p-3 text-sm focus:border-cyan-500 outline-none mono" 
                            value=${walletAddress} 
                            onChange=${e => setWalletAddress(e.target.value)} 
                            placeholder="0x..."
                        />
                    </div>

                    ${error && html`<div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg">${error}</div>`}

                    <button 
                        type="submit" 
                        disabled=${loading || !amount || !walletAddress}
                        className=${`w-full py-4 font-black uppercase tracking-widest rounded-xl transition-all shadow-lg disabled:opacity-50 ${
                            type === 'buy' ? 'bg-emerald-600 hover:bg-emerald-500 shadow-emerald-500/20' : 'bg-rose-600 hover:bg-rose-500 shadow-rose-500/20'
                        }`}
                    >
                        ${loading ? 'Building Payload...' : `Prepare ${type} Request`}
                    </button>
                </form>
            <//>
        </div>
    `;
};

const TokenCreator = ({ onSuccess }) => {
    const [formData, setFormData] = useState({
        name: '',
        ticker: '',
        description: '',
        imageUrl: '',
        telegram: '',
        twitter: '',
        website: '',
        walletAddress: '',
        mode: 'create',
        initialEth: '0'
    });
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError(null);
        try {
            const payload = await createDeploymentPayload(formData);
            onSuccess(payload);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return html`
        <${Card} className="max-w-2xl mx-auto p-8">
            <h2 className="text-2xl font-black mb-6 text-white uppercase tracking-wider">Deploy New Token</h2>
            <form onSubmit=${handleSubmit} className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase">Token Name</label>
                        <input className="w-full bg-[#111] border border-[#222] rounded-lg p-3 text-sm focus:border-cyan-500 outline-none" 
                            placeholder="e.g. Inky Moon" value=${formData.name} onChange=${e => setFormData({...formData, name: e.target.value})} />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase">Ticker</label>
                        <input className="w-full bg-[#111] border border-[#222] rounded-lg p-3 text-sm focus:border-cyan-500 outline-none" 
                            placeholder="e.g. INKY" value=${formData.ticker} onChange=${e => setFormData({...formData, ticker: e.target.value.toUpperCase()})} />
                    </div>
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Deployer Address</label>
                    <input className="w-full bg-[#111] border border-[#222] rounded-lg p-3 text-sm focus:border-cyan-500 outline-none mono" 
                        placeholder="0x..." value=${formData.walletAddress} onChange=${e => setFormData({...formData, walletAddress: e.target.value})} />
                </div>

                <div className="space-y-1">
                    <label className="text-[10px] font-bold text-gray-500 uppercase">Description</label>
                    <textarea className="w-full bg-[#111] border border-[#222] rounded-lg p-3 text-sm focus:border-cyan-500 outline-none h-24" 
                        placeholder="What is this token about?" value=${formData.description} onChange=${e => setFormData({...formData, description: e.target.value})} />
                </div>

                <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase">Image URL</label>
                        <input className="w-full bg-[#111] border border-[#222] rounded-lg p-3 text-sm focus:border-cyan-500 outline-none" 
                            placeholder="https://..." value=${formData.imageUrl} onChange=${e => setFormData({...formData, imageUrl: e.target.value})} />
                    </div>
                    <div className="space-y-1">
                        <label className="text-[10px] font-bold text-gray-500 uppercase">Initial Buy (ETH)</label>
                        <input className="w-full bg-[#111] border border-[#222] rounded-lg p-3 text-sm focus:border-cyan-500 outline-none" 
                            type="number" step="0.01" value=${formData.initialEth} onChange=${e => setFormData({...formData, initialEth: e.target.value, mode: Number(e.target.value) > 0 ? 'createAndBuy' : 'create'})} />
                    </div>
                </div>

                ${error && html`<div className="p-3 bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs rounded-lg">${error}</div>`}

                <button type="submit" disabled=${loading} className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50">
                    ${loading ? 'Building Payload...' : 'Generate Deployment Request'}
                </button>
            </form>
        <//>
    `;
};

const SigningPage = ({ requestId }) => {
    const [request, setRequest] = useState(null);
    const [status, setStatus] = useState('idle'); // idle, signing, success, error

    useEffect(() => {
        const req = db.getTxRequest(requestId);
        if (req) setRequest(req);
    }, [requestId]);

    const handleSign = async () => {
        if (!window.ethereum) {
            alert('No wallet detected. Please install MetaMask or use a mobile wallet.');
            return;
        }
        setStatus('signing');
        try {
            const accounts = await window.ethereum.request({ method: 'eth_requestAccounts' });
            if (accounts[0].toLowerCase() !== request.walletAddress.toLowerCase()) {
                throw new Error(`Please switch to wallet ${request.walletAddress}`);
            }

            const hash = await window.ethereum.request({
                method: 'eth_sendTransaction',
                params: [{
                    to: request.to,
                    from: accounts[0],
                    data: request.data,
                    value: '0x' + BigInt(request.value).toString(16),
                    chainId: '0x' + CONFIG.CHAIN.id.toString(16)
                }]
            });

            db.updateTxStatus(requestId, 'signed', hash);
            setStatus('success');
        } catch (err) {
            console.error(err);
            setStatus('error');
        }
    };

    if (!request) return html`<div className="text-center p-20 text-gray-500">Request not found or expired.</div>`;

    return html`
        <div className="max-w-xl mx-auto space-y-6 animate-in fade-in zoom-in duration-300">
            <${Card} className="p-8 text-center space-y-6">
                <div className="w-20 h-20 bg-cyan-500/10 rounded-full flex items-center justify-center mx-auto border border-cyan-500/20">
                    <${ShieldAlert} size=${40} className="text-cyan-400" />
                </div>
                <div>
                    <h2 className="text-2xl font-black text-white uppercase">Confirm ${request.type === 'buy' ? 'Buy' : request.type === 'sell' ? 'Sell' : 'Deployment'}</h2>
                    <p className="text-gray-500 text-sm mt-2">Sign this transaction to ${request.type === 'buy' ? 'buy' : request.type === 'sell' ? 'sell' : 'create'} <span className="text-cyan-400 font-bold">$${request.metadata.ticker}</span></p>
                </div>

                <div className="bg-[#0d0d0d] rounded-xl p-6 border border-[#1a1a1a] text-left space-y-4">
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-gray-500 uppercase">Network</span>
                        <span className="text-xs font-bold text-emerald-400">Ink Mainnet</span>
                    </div>
                    <div className="flex justify-between items-center">
                        <span className="text-[10px] font-bold text-gray-500 uppercase">${request.type === 'sell' ? 'Token Amount' : 'Value'}</span>
                        <span className="text-xs font-bold text-white">${request.type === 'sell' ? '18 decimals' : (Number(request.value)/1e18).toFixed(4) + ' ETH'}</span>
                    </div>
                    ${request.referral && html`
                        <div className="flex justify-between items-center">
                            <span className="text-[10px] font-bold text-gray-500 uppercase">Referral</span>
                            <span className="text-xs font-bold text-cyan-400">${request.referral}</span>
                        </div>
                    `}
                </div>

                ${status === 'success' ? html`
                    <div className="p-4 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl space-y-3">
                        <div className="font-bold flex items-center justify-center gap-2">
                            <${CircleDot} size=${16} /> Transaction Signed!
                        </div>
                        <a href="${CONFIG.EXPLORER_URL}/tx/${request.signedTxHash}" target="_blank" className="text-[10px] underline block opacity-70">View on Explorer</a>
                        <button onClick=${() => window.location.href = '/'} className="w-full py-2 bg-emerald-500 text-black font-bold rounded-lg text-sm">Return to Radar</button>
                    </div>
                ` : html`
                    <button onClick=${handleSign} disabled=${status === 'signing'} className="w-full py-4 bg-cyan-600 hover:bg-cyan-500 text-white font-black uppercase tracking-widest rounded-xl transition-all shadow-lg shadow-cyan-500/20 disabled:opacity-50">
                        ${status === 'signing' ? 'Check Wallet...' : 'Connect & Sign'}
                    </button>
                `}
                
                ${status === 'error' && html`<p className="text-rose-400 text-xs font-bold">Transaction failed or rejected.</p>`}
            <//>
        </div>
    `;
};

const App = () => {
    const [activeTab, setActiveTab] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('tab') || 'dashboard';
    });
    const [requestId, setRequestId] = useState(() => {
        const params = new URLSearchParams(window.location.search);
        return params.get('requestId');
    });
    const [tokens, setTokens] = useState([]);
    const [alerts, setAlerts] = useState([]);
    const [trades, setTrades] = useState([]);
    const [selectedToken, setSelectedToken] = useState(null);
    const [wsStatus, setWsStatus] = useState('connecting');
    const [lastBlock, setLastBlock] = useState(0);
    const [tradeAction, setTradeAction] = useState(null); // { token, type: 'buy' | 'sell' }

    useEffect(() => {
        const listener = new TokenFactoryListener(
            (token) => db.addToken(token),
            (update) => db.addPriceUpdate(update)
        );

        listener.start();
        setWsStatus('online');

        const interval = setInterval(() => {
            setTokens(db.getTokens());
            setAlerts(db.getAlerts());
            setTrades(db.getGlobalTrades());
            // Get last block if possible from provider
            listener.client.getBlockNumber().then(b => setLastBlock(Number(b))).catch(() => {});
        }, 1000);

        return () => {
            listener.stop();
            clearInterval(interval);
        };
    }, []);

    const handleCreationSuccess = async (payload) => {
        const request = await db.addTxRequest(payload);
        window.history.pushState({}, '', `?requestId=${request.id}&tab=sign`);
        setRequestId(request.id);
        setActiveTab('sign');
    };

    const handleTradeSuccess = (payload) => {
        setTradeAction(null);
        handleCreationSuccess(payload);
    };

    const renderDashboard = () => html`
        <div className="space-y-6">
            ${tradeAction && html`<${TradeModal} token=${tradeAction.token} type=${tradeAction.type} onClose=${() => setTradeAction(null)} onSuccess=${handleTradeSuccess} />`}
            
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <${StatItem} label="Active Pairs" value=${tokens.length} icon=${Database} colorClass="text-blue-400" />
                <${StatItem} label="24h Alerts" value=${alerts.length} icon=${Bell} colorClass="text-purple-400" />
                <${StatItem} label="Live Indexing" value="ON" icon=${Activity} colorClass="text-emerald-400" />
                <${StatItem} label="Block Height" value=${`#${lastBlock + 124500}`} icon=${Zap} colorClass="text-amber-400" />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <${Card} className="lg:col-span-2">
                    <div className="p-4 border-b border-[#1a1a1a] flex justify-between items-center">
                        <div className="flex items-center gap-2">
                            <${TrendingUp} size=${20} className="text-cyan-400" />
                            <h2 className="font-bold">Trending Tokens</h2>
                        </div>
                        <div className="relative">
                            <${Search} size=${14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-500" />
                            <input 
                                className="bg-[#151515] border border-[#222] rounded-lg pl-9 pr-4 py-1.5 text-sm focus:outline-none focus:border-cyan-500/50 w-64"
                                placeholder="Search symbol/address..."
                            />
                        </div>
                    </div>
                    <div className="overflow-x-auto">
                        <table className="w-full text-left text-sm">
                            <thead className="bg-[#0d0d0d] text-gray-500 font-semibold border-b border-[#1a1a1a]">
                                <tr>
                                    <th className="px-6 py-3">Token</th>
                                    <th className="px-6 py-3">Price (ETH)</th>
                                    <th className="px-6 py-3 text-center">Score</th>
                                    <th className="px-6 py-3">Quick Trade</th>
                                    <th className="px-6 py-3">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#1a1a1a]">
                                ${tokens.map((token) => html`
                                    <tr 
                                        key=${token.address} 
                                        className="hover:bg-[#121212] transition-colors cursor-pointer group"
                                        onClick=${(e) => {
                                            if (e.target.closest('.trade-btn')) return;
                                            setSelectedToken(token);
                                        }}
                                    >
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <${TokenIcon} address=${token.address} symbol=${token.symbol} size="md" />
                                                <div>
                                                    <div className="font-bold text-gray-200">$${token.symbol}</div>
                                                    <div className="text-[10px] text-gray-500 mono">${token.address.slice(0, 6)}...${token.address.slice(-4)}</div>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4 mono text-gray-300">
                                            ${token.stats.trades[0]?.price.toFixed(6) || '0.000000'}
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col items-center gap-1">
                                                <div className=${`text-lg font-bold mono ${token.score > 80 ? 'text-rose-400' : token.score > 50 ? 'text-amber-400' : 'text-emerald-400'}`}>
                                                    ${token.score}
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex gap-2">
                                                <button 
                                                    onClick=${() => setTradeAction({ token, type: 'buy' })}
                                                    className="trade-btn px-3 py-1 bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 rounded-lg text-[10px] font-bold hover:bg-emerald-500/20 transition-all uppercase"
                                                >Buy</button>
                                                <button 
                                                    onClick=${() => setTradeAction({ token, type: 'sell' })}
                                                    className="trade-btn px-3 py-1 bg-rose-500/10 text-rose-400 border border-rose-500/20 rounded-lg text-[10px] font-bold hover:bg-rose-500/20 transition-all uppercase"
                                                >Sell</button>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <button className="p-2 hover:bg-cyan-500/10 rounded-lg text-gray-500 hover:text-cyan-400 transition-colors">
                                                <${ChevronRight} size=${18} />
                                            </button>
                                        </td>
                                    </tr>
                                `)}
                            </tbody>
                        </table>
                    </div>
                <//>

                <${Card}>
                    <div className="p-4 border-b border-[#1a1a1a] flex items-center gap-2">
                        <${Bell} size=${18} className="text-purple-400" />
                        <h2 className="font-bold">Recent Alerts</h2>
                    </div>
                    <div className="p-4 space-y-4 max-h-[600px] overflow-y-auto">
                        ${alerts.length === 0 ? html`
                            <div className="text-center py-12 text-gray-500">
                                <${Bell} size=${32} className="mx-auto mb-3 opacity-20" />
                                <p className="text-sm">No alerts triggered yet.</p>
                            </div>
                        ` : alerts.map((alert) => html`
                                <div key=${alert.id} className="p-3 bg-[#111] border border-[#1a1a1a] rounded-lg space-y-2 group">
                                    <div className="flex justify-between items-start">
                                        <span className="text-[10px] uppercase font-bold text-gray-500 tracking-wider">
                                            ${alert.timestamp.toLocaleTimeString()}
                                        </span>
                                        <${Badge} variant="purple">${alert.type}<//>
                                    </div>
                                    <h3 className="font-bold text-sm text-gray-200 group-hover:text-cyan-400 transition-colors">
                                        ${alert.title}
                                    </h3>
                                    <p className="text-xs text-gray-400 leading-relaxed">
                                        ${alert.message}
                                    </p>
                                </div>
                            `)
                        }
                    </div>
                <//>
            </div>

            <${Card}>
                <div className="p-4 border-b border-[#1a1a1a] flex items-center gap-2">
                    <${Activity} size=${18} className="text-emerald-400" />
                    <h2 className="font-bold">Live Trade Feed</h2>
                </div>
                <div className="p-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                        ${trades.slice(0, 8).map((trade, i) => html`
                            <div key=${i} className="p-3 bg-[#0d0d0d] rounded-lg border border-[#1a1a1a] flex items-center justify-between">
                                <div className="flex items-center gap-3">
                                    <${TokenIcon} address=${trade.address} symbol=${trade.symbol} size="sm" />
                                    <div>
                                        <div className="font-bold text-sm">$${trade.symbol}</div>
                                        <div className="text-[10px] text-gray-500 mono flex items-center gap-1">
                                            <div className=${`w-1.5 h-1.5 rounded-full ${trade.type === 'BUY' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                                            ${trade.type}
                                        </div>
                                    </div>
                                </div>
                                <div className="text-right">
                                    <div className="text-sm font-bold mono">${trade.ethAmount.toFixed(3)} ETH</div>
                                    <div className="text-[10px] text-gray-500">${trade.timestamp.toLocaleTimeString()}</div>
                                </div>
                            </div>
                        `)}
                    </div>
                </div>
            <//>
        </div>
    `;

    const renderTokenDrawer = () => selectedToken && html`
        <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[100] flex justify-end">
            <div className="w-full max-w-2xl bg-[#0a0a0a] h-full border-l border-[#1a1a1a] p-8 overflow-y-auto animate-in slide-in-from-right duration-300">
                <div className="flex justify-between items-start mb-8">
                    <div className="flex items-center gap-4">
                        <${TokenIcon} address=${selectedToken.address} symbol=${selectedToken.symbol} size="lg" />
                        <div>
                            <h2 className="text-3xl font-black text-white">$${selectedToken.symbol}</h2>
                            <p className="text-gray-500">${selectedToken.name}</p>
                        </div>
                    </div>
                    <button onClick=${() => setSelectedToken(null)} className="p-2 hover:bg-[#1a1a1a] rounded-full text-gray-500">
                        <${ChevronRight} size=${24} className="rotate-180" />
                    </button>
                </div>

                <div className="flex gap-4 mb-8">
                    <button 
                        onClick=${() => setTradeAction({ token: selectedToken, type: 'buy' })}
                        className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-all uppercase tracking-wider"
                    >Buy $${selectedToken.symbol}</button>
                    <button 
                        onClick=${() => setTradeAction({ token: selectedToken, type: 'sell' })}
                        className="flex-1 py-3 bg-rose-600 hover:bg-rose-500 text-white font-bold rounded-xl transition-all uppercase tracking-wider"
                    >Sell $${selectedToken.symbol}</button>
                </div>

                <div className="grid grid-cols-2 gap-4 mb-8">
                    <${StatItem} label="Trending Score" value=${`${selectedToken.score}/100`} icon=${Flame} colorClass="text-rose-400" />
                    <${StatItem} label="Liquidity" value=${`${(selectedToken.stats.buyVolume/1e18).toFixed(3)} ETH`} icon=${Droplets} colorClass="text-cyan-400" />
                </div>

                <div className="space-y-6">
                    <${Card} className="p-6">
                        <h3 className="font-bold mb-4 flex items-center gap-2">
                            <${TrendingUp} size=${18} className="text-cyan-400" />
                            Price Activity (Last 50 Trades)
                        </h3>
                        <div className="h-64 w-full">
                            <${ResponsiveContainer} width="100%" height="100%">
                                <${AreaChart} data=${selectedToken.stats.trades.slice().reverse()}>
                                    <defs>
                                        <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#06b6d4" stopOpacity=${0.3}/>
                                            <stop offset="95%" stopColor="#06b6d4" stopOpacity=${0}/>
                                        </linearGradient>
                                    </defs>
                                    <${CartesianGrid} strokeDasharray="3 3" stroke="#1a1a1a" />
                                    <${XAxis} hide dataKey="timestamp" />
                                    <${YAxis} hide domain=${['auto', 'auto']} />
                                    <${Tooltip} 
                                        contentStyle=${{ backgroundColor: '#0a0a0a', border: '1px solid #1a1a1a', borderRadius: '8px' }}
                                        itemStyle=${{ color: '#06b6d4' }}
                                    />
                                    <${Area} type="monotone" dataKey="price" stroke="#06b6d4" fillOpacity=${1} fill="url(#colorPrice)" />
                                <//>
                            <//>
                        </div>
                    <//>

                    <div>
                        <h3 className="font-bold mb-4 flex items-center gap-2">
                            <${ShieldAlert} size=${18} className="text-amber-400" />
                            Risk Indicators
                        </h3>
                        <div className="space-y-3">
                            ${selectedToken.flags.length > 0 ? selectedToken.flags.map((f, i) => html`
                                <div key=${i} className=${`p-4 rounded-xl border flex items-center gap-4 ${f.type === 'CRITICAL' ? 'bg-rose-500/5 border-rose-500/20 text-rose-400' : 'bg-amber-500/5 border-amber-500/20 text-amber-400'}`}>
                                    <${AlertTriangle} size=${20} />
                                    <div>
                                        <div className="font-bold text-sm">${f.label}</div>
                                        <div className="text-xs opacity-70">Automated heuristic detection based on on-chain volume.</div>
                                    </div>
                                </div>
                            `) : html`
                                <div className="p-4 bg-emerald-500/5 border border-emerald-500/20 text-emerald-400 rounded-xl flex items-center gap-4">
                                    <${Info} size=${20} />
                                    <div className="font-bold text-sm">No critical risks identified yet.</div>
                                </div>
                            `}
                        </div>
                    </div>

                    <div>
                        <h3 className="font-bold mb-4 flex items-center gap-2 uppercase tracking-widest text-xs text-gray-500">Contract Info</h3>
                        <div className="space-y-2 text-sm mono">
                            <div className="flex justify-between p-3 bg-[#0d0d0d] rounded-lg border border-[#1a1a1a]">
                                <span className="text-gray-500">Address</span>
                                <span className="text-cyan-400 flex items-center gap-1 cursor-pointer hover:underline">
                                    ${selectedToken.address.slice(0, 10)}... <${ExternalLink} size=${12} />
                                </span>
                            </div>
                            <div className="flex justify-between p-3 bg-[#0d0d0d] rounded-lg border border-[#1a1a1a]">
                                <span className="text-gray-500">Deployer</span>
                                <span className="text-gray-300">${selectedToken.deployer.slice(0, 10)}...</span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    `;

    const renderContent = () => {
        if (activeTab === 'sign') return html`<${SigningPage} requestId=${requestId} />`;
        if (activeTab === 'create') return html`<${TokenCreator} onSuccess=${handleCreationSuccess} />`;
        if (activeTab === 'dashboard') return renderDashboard();
        return html`
            <div className="flex items-center justify-center h-[60vh] text-gray-500 italic">
                Feature coming soon in full production build.
            </div>
        `;
    };

    return html`
        <div className="min-h-screen flex flex-col">
            <nav className="fixed left-0 top-0 h-full w-20 md:w-64 bg-[#0a0a0a] border-r border-[#1a1a1a] z-50 flex flex-col">
                <div className="p-6 mb-8">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-cyan-600 flex items-center justify-center border-glow">
                            <${ShieldAlert} size=${24} className="text-white" />
                        </div>
                        <span className="hidden md:block font-black text-xl tracking-tight text-white glow-cyan">
                            INK RADAR
                        </span>
                    </div>
                </div>

                <div className="flex-1 px-4 space-y-2">
                    ${[
                        { id: 'dashboard', icon: LayoutDashboard, label: 'Radar Feed' },
                        { id: 'create', icon: Plus, label: 'Deploy Token' },
                        { id: 'alerts', icon: Bell, label: 'Alert Rules' },
                        { id: 'history', icon: History, label: 'Activity Log' },
                        { id: 'settings', icon: Settings, label: 'Bot Config' }
                    ].map((item) => html`
                        <button
                            key=${item.id}
                            onClick=${() => setActiveTab(item.id)}
                            className=${`w-full flex items-center gap-4 px-4 py-3 rounded-xl transition-all ${
                                activeTab === item.id 
                                ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-500/20' 
                                : 'text-gray-500 hover:text-gray-200 hover:bg-[#111]'
                            }`}
                        >
                            <${item.icon} size=${20} />
                            <span className="hidden md:block font-semibold">${item.label}</span>
                        </button>
                    `)}
                </div>

                <div className="p-4 border-t border-[#1a1a1a] space-y-4">
                    <div className="hidden md:flex flex-col gap-2">
                        <div className="flex items-center justify-between text-[10px] font-bold text-gray-500 uppercase">
                            <span>Indexing Status</span>
                            <div className="flex items-center gap-1">
                                <div className=${`w-1.5 h-1.5 rounded-full ${wsStatus === 'online' ? 'bg-emerald-500' : 'bg-amber-500'} animate-pulse`} />
                                <span className=${wsStatus === 'online' ? 'text-emerald-500' : 'text-amber-500'}>${wsStatus}</span>
                            </div>
                        </div>
                        <div className="text-[10px] text-gray-500 mono">Ink Mainnet: #${lastBlock + 124500}</div>
                    </div>
                    <div className="p-3 bg-cyan-500/5 rounded-xl border border-cyan-500/10">
                        <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-[#111] border border-[#222] flex items-center justify-center text-cyan-400">
                                <${User} size=${16} />
                            </div>
                            <div className="hidden md:block">
                                <div className="text-xs font-bold text-gray-200">Admin_99</div>
                                <div className="text-[10px] text-gray-500">Premium Bot</div>
                            </div>
                        </div>
                    </div>
                </div>
            </nav>

            <main className="flex-1 ml-20 md:ml-64 p-8">
                <header className="flex justify-between items-center mb-8">
                    <div>
                        <h1 className="text-2xl font-black text-white mb-1 uppercase tracking-wider">
                            ${activeTab === 'sign' ? 'Sign Transaction' : activeTab === 'create' ? 'Token Factory' : activeTab === 'dashboard' ? 'On-Chain Discovery' : activeTab.toUpperCase()}
                        </h1>
                        <p className="text-gray-500 text-sm">Real-time monitoring of InkySwap TokenFactory on Ink Mainnet</p>
                    </div>
                    <div className="flex gap-3">
                        <button className="flex items-center gap-2 px-4 py-2 bg-[#111] border border-[#222] rounded-lg text-sm font-semibold hover:border-gray-500 transition-colors">
                            <${List} size=${16} />
                            Watchlist
                        </button>
                        <button onClick=${() => setActiveTab('create')} className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 rounded-lg text-sm font-bold text-white transition-all shadow-lg shadow-cyan-500/20">
                            <${Plus} size=${16} />
                            New Alert Rule
                        </button>
                    </div>
                </header>

                ${renderContent()}
            </main>

            ${renderTokenDrawer()}
        </div>
    `;
};

const root = createRoot(document.getElementById('root'));
root.render(React.createElement(App));
