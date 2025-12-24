import WebSocket from 'ws';
import { EventEmitter } from 'events';

export interface StreamingTopic {
  topic: string;
  params?: Record<string, any>;
}

export class Topic {
  static dmUpdate(conversationId: string): StreamingTopic {
    return {
      topic: 'dm_update',
      params: { conversation_id: conversationId },
    };
  }

  static tweetEngagement(tweetId: string): StreamingTopic {
    return {
      topic: 'tweet_engagement',
      params: { tweet_id: tweetId },
    };
  }

  static userUpdate(userId: string): StreamingTopic {
    return {
      topic: 'user_update',
      params: { user_id: userId },
    };
  }
}

export interface Payload {
  dmUpdate?: {
    userId: string;
    messageId: string;
    text: string;
    createdAt: string;
  };
  tweetEngagement?: {
    tweetId: string;
    likeCount: number;
    retweetCount: number;
    replyCount: number;
  };
  userUpdate?: {
    userId: string;
    followersCount: number;
    followingCount: number;
  };
}

export class StreamingSession extends EventEmitter {
  private ws?: WebSocket;
  private topics: Set<StreamingTopic>;
  private autoReconnect: boolean;
  private reconnectAttempts: number = 0;
  private maxReconnectAttempts: number = 5;
  private reconnectDelay: number = 1000;

  private _client: any;

  constructor(client: any, topics: Set<StreamingTopic>, autoReconnect: boolean = true) {
    super();
    this._client = client;
    this.topics = topics;
    this.autoReconnect = autoReconnect;
  }

  async connect(): Promise<void> {
    const streamingUrl = await this._client.getStreamingUrl();

    this.ws = new WebSocket(streamingUrl, {
      headers: await this._client.getStreamingHeaders(),
    });

    this.ws.on('open', () => {
      this.emit('connected');
      this.reconnectAttempts = 0;
      this.subscribeToTopics();
    });

    this.ws.on('message', (data: WebSocket.Data) => {
      try {
        const message = JSON.parse(data.toString());
        this.handleMessage(message);
      } catch (error) {
        this.emit('error', error);
      }
    });

    this.ws.on('close', () => {
      this.emit('disconnected');
      if (this.autoReconnect && this.reconnectAttempts < this.maxReconnectAttempts) {
        setTimeout(
          () => this.reconnect(),
          this.reconnectDelay * Math.pow(2, this.reconnectAttempts)
        );
      }
    });

    this.ws.on('error', (error) => {
      this.emit('error', error);
    });
  }

  async reconnect(): Promise<void> {
    this.reconnectAttempts++;
    this.emit('reconnecting', this.reconnectAttempts);
    await this.connect();
  }

  private subscribeToTopics(): void {
    if (!this.ws) return;

    const subscribeMessage = {
      action: 'subscribe',
      topics: Array.from(this.topics),
    };

    this.ws.send(JSON.stringify(subscribeMessage));
  }

  async updateSubscriptions(
    subscribe?: Set<StreamingTopic>,
    unsubscribe?: Set<StreamingTopic>
  ): Promise<void> {
    if (!this.ws) return;

    if (subscribe) {
      subscribe.forEach((topic) => this.topics.add(topic));
    }

    if (unsubscribe) {
      unsubscribe.forEach((topic) => this.topics.delete(topic));
    }

    const updateMessage = {
      action: 'update_subscriptions',
      subscribe: subscribe ? Array.from(subscribe) : [],
      unsubscribe: unsubscribe ? Array.from(unsubscribe) : [],
    };

    this.ws.send(JSON.stringify(updateMessage));
  }

  private handleMessage(message: any): void {
    const payload = this.parsePayload(message);
    if (payload) {
      this.emit('message', message.topic, payload);
    }
  }

  private parsePayload(message: any): Payload | null {
    switch (message.topic) {
      case 'dm_update':
        return {
          dmUpdate: {
            userId: message.data.user_id,
            messageId: message.data.message_id,
            text: message.data.text,
            createdAt: message.data.created_at,
          },
        };

      case 'tweet_engagement':
        return {
          tweetEngagement: {
            tweetId: message.data.tweet_id,
            likeCount: message.data.like_count,
            retweetCount: message.data.retweet_count,
            replyCount: message.data.reply_count,
          },
        };

      case 'user_update':
        return {
          userUpdate: {
            userId: message.data.user_id,
            followersCount: message.data.followers_count,
            followingCount: message.data.following_count,
          },
        };

      default:
        return null;
    }
  }

  async *[Symbol.asyncIterator](): AsyncGenerator<[string, Payload]> {
    while (true) {
      const [topic, payload] = await new Promise<[string, Payload]>((resolve) => {
        this.once('message', resolve);
      });
      yield [topic, payload];
    }
  }

  disconnect(): void {
    if (this.ws) {
      this.autoReconnect = false;
      this.ws.close();
      this.ws = undefined;
    }
  }

  isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }
}
