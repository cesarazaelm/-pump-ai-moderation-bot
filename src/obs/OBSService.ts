import WebSocket from 'ws';

export interface OBSWebSocketMessage {
    op: number;
    d?: any;
    [key: string]: any;
}

export class OBSService {
    private ws?: WebSocket;
    private isConnected = false;
    private requestId = 0;

    constructor(
        private webSocketUrl: string,
        private password: string
    ) { }

    async connect(): Promise<void> {
        return new Promise((resolve, reject) => {
            try {
                // Validate and fix URL format
                let url = this.webSocketUrl.trim();
                if (!url.startsWith('ws://') && !url.startsWith('wss://')) {
                    url = `ws://${url}`;
                }

                // Add default port if not specified
                if (!url.includes(':') || url.endsWith('://')) {
                    url = url.replace(/\/$/, ':4455');
                }

                console.log(`📺 Connecting to OBS WebSocket: ${url}`);
                this.ws = new WebSocket(url);

                this.ws.on('open', async () => {
                    console.log('📺 Connected to OBS WebSocket');

                    // Authenticate
                    await this.authenticate();
                    this.isConnected = true;
                    resolve();
                });

                this.ws.on('message', (data) => {
                    try {
                        const message = JSON.parse(data.toString());
                        this.handleMessage(message);
                    } catch (error) {
                        console.error('Error parsing OBS message:', error);
                    }
                });

                this.ws.on('close', () => {
                    console.log('📺 OBS WebSocket disconnected');
                    this.isConnected = false;
                });

                this.ws.on('error', (error) => {
                    console.error('OBS WebSocket error:', error);
                    console.log('💡 Make sure OBS WebSocket server is running and accessible');
                    console.log('💡 Check your OBS WebSocket settings: Tools > WebSocket Server Settings');
                    reject(new Error(`OBS WebSocket connection failed: ${error.message}`));
                });

            } catch (error) {
                reject(error);
            }
        });
    }

    private async authenticate(): Promise<void> {
        return new Promise((resolve, reject) => {
            if (!this.ws) {
                reject(new Error('WebSocket not connected'));
                return;
            }

            const authMessage: OBSWebSocketMessage = {
                op: 1,
                d: {
                    rpcVersion: 1,
                    authentication: this.password
                }
            };

            this.ws.send(JSON.stringify(authMessage));

            // Wait for authentication response
            const timeout = setTimeout(() => {
                reject(new Error('OBS authentication timeout'));
            }, 5000);

            const onMessage = (data: WebSocket.Data) => {
                try {
                    const response = JSON.parse(data.toString());
                    if (response.op === 2) { // Authentication response
                        clearTimeout(timeout);
                        this.ws?.removeListener('message', onMessage);
                        resolve();
                    }
                } catch (error) {
                    // Continue waiting for auth response
                }
            };

            this.ws.on('message', onMessage);
        });
    }

    private handleMessage(message: OBSWebSocketMessage): void {
        switch (message.op) {
            case 0: // Hello
                console.log('📺 OBS WebSocket hello received');
                break;
            case 2: // Authentication response
                console.log('📺 OBS authentication successful');
                break;
            case 5: // Request response
                // Handle request responses if needed
                break;
        }
    }

    async updateTextSource(sourceName: string, text: string): Promise<void> {
        if (!this.isConnected || !this.ws) {
            throw new Error('OBS WebSocket not connected');
        }

        return new Promise((resolve, reject) => {
            const requestId = ++this.requestId;

            const request: OBSWebSocketMessage = {
                op: 6, // Request
                d: {
                    requestType: 'SetInputSettings',
                    requestId: requestId,
                    requestData: {
                        inputName: sourceName,
                        inputSettings: {
                            text: text
                        }
                    }
                }
            };

            this.ws!.send(JSON.stringify(request));

            // Wait for response
            const timeout = setTimeout(() => {
                reject(new Error('OBS request timeout'));
            }, 5000);

            const onMessage = (data: WebSocket.Data) => {
                try {
                    const response = JSON.parse(data.toString());
                    if (response.op === 7 && response.d?.requestId === requestId) {
                        clearTimeout(timeout);
                        this.ws?.removeListener('message', onMessage);

                        if (response.d?.requestStatus?.result) {
                            resolve();
                        } else {
                            reject(new Error('OBS request failed'));
                        }
                    }
                } catch (error) {
                    // Continue waiting for response
                }
            };

            this.ws!.on('message', onMessage);
        });
    }

    async switchScene(sceneName: string): Promise<void> {
        if (!this.isConnected || !this.ws) {
            throw new Error('OBS WebSocket not connected');
        }

        return new Promise((resolve, reject) => {
            const requestId = ++this.requestId;

            const request: OBSWebSocketMessage = {
                op: 6, // Request
                d: {
                    requestType: 'SetCurrentProgramScene',
                    requestId: requestId,
                    requestData: {
                        sceneName: sceneName
                    }
                }
            };

            this.ws!.send(JSON.stringify(request));

            // Wait for response
            const timeout = setTimeout(() => {
                reject(new Error('OBS request timeout'));
            }, 5000);

            const onMessage = (data: WebSocket.Data) => {
                try {
                    const response = JSON.parse(data.toString());
                    if (response.op === 7 && response.d?.requestId === requestId) {
                        clearTimeout(timeout);
                        this.ws?.removeListener('message', onMessage);

                        if (response.d?.requestStatus?.result) {
                            resolve();
                        } else {
                            reject(new Error('OBS request failed'));
                        }
                    }
                } catch (error) {
                    // Continue waiting for response
                }
            };

            this.ws!.on('message', onMessage);
        });
    }

    async getScenes(): Promise<string[]> {
        if (!this.isConnected || !this.ws) {
            throw new Error('OBS WebSocket not connected');
        }

        return new Promise((resolve, reject) => {
            const requestId = ++this.requestId;

            const request: OBSWebSocketMessage = {
                op: 6, // Request
                d: {
                    requestType: 'GetSceneList',
                    requestId: requestId
                }
            };

            this.ws!.send(JSON.stringify(request));

            // Wait for response
            const timeout = setTimeout(() => {
                reject(new Error('OBS request timeout'));
            }, 5000);

            const onMessage = (data: WebSocket.Data) => {
                try {
                    const response = JSON.parse(data.toString());
                    if (response.op === 7 && response.d?.requestId === requestId) {
                        clearTimeout(timeout);
                        this.ws?.removeListener('message', onMessage);

                        if (response.d?.requestStatus?.result) {
                            const scenes = response.d?.responseData?.scenes || [];
                            resolve(scenes.map((scene: any) => scene.sceneName));
                        } else {
                            reject(new Error('OBS request failed'));
                        }
                    }
                } catch (error) {
                    // Continue waiting for response
                }
            };

            this.ws!.on('message', onMessage);
        });
    }

    async disconnect(): Promise<void> {
        if (this.ws) {
            this.ws.close();
            this.isConnected = false;
        }
    }

    isConnectedToOBS(): boolean {
        return this.isConnected;
    }
}
