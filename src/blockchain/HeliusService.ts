/**
 * Helius RPC Service for blockchain data integration with improved error handling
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
     * Handle HTTP response errors with user-friendly messages
     */
    private handleHttpError(response: Response, _context: string): void {
        if (response.status === 401) {
            this.logger.warn('⚠️  Helius API key invalid or expired.')
            this.logger.info('💡 To fix this:')
            this.logger.info('   1. Check your Helius API key at https://helius.dev')
            this.logger.info('   2. Generate a new key if needed')
            this.logger.info('   3. Update your configuration')
        } else if (response.status === 429) {
            this.logger.warn('⚠️  Helius API rate limit exceeded.')
            this.logger.info('💡 Wait a moment before trying again')
        } else if (response.status >= 500) {
            this.logger.warn('⚠️  Helius API server error.')
            this.logger.info('💡 Try again later - the service may be temporarily unavailable')
        } else {
            this.logger.warn(`⚠️  Helius API error: ${response.status}`)
        }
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
                this.handleHttpError(response, 'getTokenInfo')
                return null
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
                this.handleHttpError(response, 'getRecentTransactions')
                return []
            }

            const data = await response.json() as any

            if (data.error) {
                this.logger.warn(`Helius API error: ${data.error.message}`)
                return []
            }

            return data.result.map((tx: any) => ({
                signature: tx.signature,
                timestamp: tx.blockTime || 0,
                type: 'transfer',
                amount: undefined,
                fromAddress: undefined,
                toAddress: undefined,
            }))
        } catch (error) {
            this.logger.error(`Failed to get recent transactions: ${error}`)
            return []
        }
    }

    /**
     * Check if an address holds a specific token
     */
    async checkTokenHolder(address: string, mintAddress: string): Promise<boolean> {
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
                        address,
                        {
                            mint: mintAddress,
                        },
                        {
                            encoding: 'jsonParsed',
                        },
                    ],
                }),
            })

            if (!response.ok) {
                this.handleHttpError(response, 'checkTokenHolder')
                return false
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
     * Get token price information
     */
    async getTokenPrice(_mintAddress: string): Promise<number | null> {
        try {
            // This would require a different API endpoint for price data
            // For now, return null as this endpoint may not be available
            this.logger.debug('Token price lookup not implemented yet')
            return null
        } catch (error) {
            this.logger.error(`Failed to get token price: ${error}`)
            return null
        }
    }

    /**
     * Test the API connection
     */
    async testConnection(): Promise<boolean> {
        try {
            // Test with a simple getAccountInfo call
            const response = await fetch(`${this.baseUrl}/?api-key=${this.apiKey}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    jsonrpc: '2.0',
                    id: 1,
                    method: 'getHealth',
                }),
            })

            if (!response.ok) {
                this.handleHttpError(response, 'testConnection')
                return false
            }

            return true
        } catch (error) {
            this.logger.error(`Connection test failed: ${error}`)
            return false
        }
    }
}
