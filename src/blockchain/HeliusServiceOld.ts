/**
 * Helius RPC Service for blockchain data integration
 */

import { Logger } from '../types/index.js'

export interface TokenInfo {
    mintAddress: string
    name: string
    symbol: string
    decimals: number
    supply: string
    holderCount: number
}

export interface TransactionInfo {
    signature: string
    timestamp: number
    type: string
    amount?: number
    fromAddress?: string
    toAddress?: string
}

export class HeliusService {
    private apiKey: string
    private baseUrl: string
    private logger: Logger

    constructor(apiKey: string, logger: Logger) {
        this.apiKey = apiKey
        this.baseUrl = 'https://pump-fe.helius-rpc.com'
        this.logger = logger
    }

    /**
     * Get token information for a given mint address
     */
    async getTokenInfo(mintAddress: string): Promise<TokenInfo | null> {
        try {
            const response = await fetch(`${this.baseUrl}/?api-key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: 1,
                    method: 'getAsset',
                    params: {
                        id: mintAddress,
                    },
                }),
            })

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }

            const data = await response.json() as any

            if (data.error) {
                this.logger.warn(`Helius API error: ${data.error.message}`)
                return null
            }

            const asset = data.result
            return {
                mintAddress: asset.id,
                name: asset.content?.metadata?.name || 'Unknown',
                symbol: asset.content?.metadata?.symbol || 'UNK',
                decimals: asset.content?.metadata?.decimals || 6,
                supply: asset.token_info?.supply || '0',
                holderCount: asset.token_info?.holder_count || 0,
            }
        } catch (error) {
            this.logger.error(`Failed to get token info: ${error}`)
            return null
        }
    }

    /**
     * Get recent transactions for a token
     */
    async getRecentTransactions(mintAddress: string, limit: number = 10): Promise<TransactionInfo[]> {
        try {
            const response = await fetch(`${this.baseUrl}/?api-key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: 1,
                    method: 'getSignaturesForAddress',
                    params: [
                        mintAddress,
                        {
                            limit,
                        },
                    ],
                }),
            })

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }

            const data = await response.json() as any

            if (data.error) {
                this.logger.warn(`Helius API error: ${data.error.message}`)
                return []
            }

            return data.result.map((tx: any) => ({
                signature: tx.signature,
                timestamp: tx.blockTime * 1000, // Convert to milliseconds
                type: tx.err ? 'failed' : 'success',
                amount: undefined, // Would need additional API calls to get this
                fromAddress: undefined,
                toAddress: undefined,
            }))
        } catch (error) {
            this.logger.error(`Failed to get recent transactions: ${error}`)
            return []
        }
    }

    /**
     * Check if a wallet address is a known holder of the token
     */
    async isTokenHolder(mintAddress: string, walletAddress: string): Promise<boolean> {
        try {
            const response = await fetch(`${this.baseUrl}/?api-key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: 1,
                    method: 'getTokenAccountsByOwner',
                    params: [
                        walletAddress,
                        {
                            mint: mintAddress,
                        },
                    ],
                }),
            })

            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`)
            }

            const data = await response.json() as any

            if (data.error) {
                this.logger.warn(`Helius API error: ${data.error.message}`)
                return false
            }

            return data.result.value && data.result.value.length > 0
        } catch (error) {
            this.logger.error(`Failed to check token holder: ${error}`)
            return false
        }
    }

    /**
     * Get token price information (if available)
     */
    async getTokenPrice(mintAddress: string): Promise<number | null> {
        try {
            // This would require additional API calls to get price data
            // For now, return null as price data might not be available
            this.logger.debug(`Price lookup not implemented for ${mintAddress}`)
            return null
        } catch (error) {
            this.logger.error(`Failed to get token price: ${error}`)
            return null
        }
    }
}
