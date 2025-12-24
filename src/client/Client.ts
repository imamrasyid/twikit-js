import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { CookieJar } from 'tough-cookie';
import * as fs from 'fs/promises';
import * as path from 'path';
import FormData from 'form-data';

import {
  LoginCredentials,
  ClientConfig,
  TweetOptions,
  SearchOptions,
  MediaUploadOptions,
} from '../types/interfaces';
import { Tweet } from '../models/Tweet';
import { User } from '../models/User';
import { Message } from '../models/Message';
import { Trend } from '../models/Trend';
import { createMediaFromData, MediaType } from '../models/Media';
import { StreamingSession, StreamingTopic } from '../streaming/StreamingSession';
import {
  TwitterError,
  AuthenticationError,
  RateLimitError,
  NotFoundError,
  ForbiddenError,
} from '../errors/TwitterErrors';
import { BASE_URL, API_BASE_URL, GRAPHQL_URL, ENDPOINTS, FEATURES } from '../constants/endpoints';
import { buildQuery, buildGraphQLVariables, extractCsrfToken } from '../utils/queryBuilder';

export class Client {
  private httpClient: AxiosInstance;
  private cookieJar: CookieJar;
  private csrfToken: string | null = null;
  private guestToken: string | null = null;
  private isAuthenticated: boolean = false;
  private config: ClientConfig;
  private currentUserId?: string;

  constructor(config: ClientConfig = {}) {
    this.config = {
      language: 'en-US',
      userAgent:
        'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
      timeout: 30000,
      ...config,
    };

    this.cookieJar = new CookieJar();
    this.httpClient = axios.create({
      timeout: this.config.timeout,
      withCredentials: true,
      headers: {
        'User-Agent': this.config.userAgent,
        'Accept-Language': this.config.language,
        Accept: '*/*',
        'Accept-Encoding': 'gzip, deflate, br',
        DNT: '1',
        Connection: 'keep-alive',
        'Upgrade-Insecure-Requests': '1',
      },
    });

    this.setupInterceptors();
  }

  private setupInterceptors(): void {
    // Request interceptor
    this.httpClient.interceptors.request.use((config) => {
      if (this.csrfToken) {
        config.headers['x-csrf-token'] = this.csrfToken;
      }
      if (this.guestToken) {
        config.headers['x-guest-token'] = this.guestToken;
      }
      return config;
    });

    // Response interceptor for error handling
    this.httpClient.interceptors.response.use(
      (response) => response,
      (error) => {
        const status = error.response?.status;
        const message = error.response?.data?.errors?.[0]?.message || error.message;

        switch (status) {
          case 401:
            throw new AuthenticationError(message);
          case 403:
            throw new ForbiddenError(message);
          case 404:
            throw new NotFoundError(message);
          case 429:
            throw new RateLimitError(message);
          default:
            throw new TwitterError(message, status);
        }
      }
    );
  }

  async login(credentials: LoginCredentials): Promise<void> {
    try {
      // Load cookies if file exists
      if (credentials.cookiesFile) {
        await this.loadCookies(credentials.cookiesFile);
      }

      // Get initial page to extract CSRF token
      const initialResponse = await this.httpClient.get(BASE_URL);
      this.csrfToken = extractCsrfToken(initialResponse.data);

      if (!this.csrfToken) {
        throw new AuthenticationError('Failed to extract CSRF token');
      }

      // Perform login flow
      await this.performLogin(credentials);

      // Save cookies if file specified
      if (credentials.cookiesFile) {
        await this.saveCookies(credentials.cookiesFile);
      }

      this.isAuthenticated = true;
    } catch (error: any) {
      throw new AuthenticationError(`Login failed: ${error.message}`);
    }
  }

  private async performLogin(credentials: LoginCredentials): Promise<void> {
    // Implementation of Twitter's login flow
    // This is a simplified version - actual implementation would be more complex
    const loginData = {
      flow_token: await this.getFlowToken(),
      subtask_inputs: [
        {
          subtask_id: 'LoginEnterUserIdentifierSSO',
          settings_list: {
            setting_responses: [
              {
                key: 'user_identifier',
                response_data: {
                  text_data: { result: credentials.authInfo1 },
                },
              },
            ],
          },
        },
      ],
    };

    const response = await this.httpClient.post(
      `${API_BASE_URL}${ENDPOINTS.LOGIN_FLOW}`,
      loginData,
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
          'x-twitter-client-language': this.config.language,
        },
      }
    );

    // Handle login response and continue flow
    // This would include password submission, 2FA handling, etc.
  }

  private async getFlowToken(): Promise<string> {
    // Get initial flow token for login
    const response = await this.httpClient.post(`${API_BASE_URL}${ENDPOINTS.LOGIN_FLOW}`, {
      input_flow_data: {
        flow_context: {
          debug_overrides: {},
          start_location: { location: 'splash_screen' },
        },
      },
    });

    return response.data.flow_token;
  }

  // Tweet operations
  async searchTweets(query: string, options: SearchOptions = {}): Promise<Tweet[]> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to search tweets');
    }

    const variables = {
      rawQuery: query,
      count: options.count || 20,
      querySource: 'typed_query',
      product: options.type || 'Latest',
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(
      `${GRAPHQL_URL}${ENDPOINTS.SEARCH_TIMELINE}?${buildQuery(params)}`
    );

    return this.parseTweetsFromResponse(response.data);
  }

  async createTweet(options: TweetOptions): Promise<Tweet> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to create tweets');
    }

    const variables: any = {
      tweet_text: options.text,
      dark_request: false,
      media: {
        media_entities: options.mediaIds?.map((id) => ({ media_id: id })) || [],
        possibly_sensitive: false,
      },
      semantic_annotation_ids: [],
    };

    if (options.inReplyToTweetId) {
      variables.reply = {
        in_reply_to_tweet_id: options.inReplyToTweetId,
        exclude_reply_user_ids: [],
      };
    }

    const response = await this.httpClient.post(
      `${GRAPHQL_URL}${ENDPOINTS.CREATE_TWEET}`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );

    return this.parseTweetFromResponse(response.data);
  }

  async getTweetById(tweetId: string): Promise<Tweet> {
    const variables = {
      tweetId,
      withCommunityResults: true,
      includePromotedContent: false,
      withVoice: true,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(`${GRAPHQL_URL}/TweetDetail?${buildQuery(params)}`);

    return this.parseTweetFromResponse(response.data);
  }

  async deleteTweet(tweetId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to delete tweets');
    }

    const variables = {
      tweet_id: tweetId,
      dark_request: false,
    };

    return await this.httpClient.post(
      `${GRAPHQL_URL}/DeleteTweet`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );
  }

  async favoriteTweet(tweetId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to favorite tweets');
    }

    const variables = { tweet_id: tweetId };

    return await this.httpClient.post(
      `${GRAPHQL_URL}/FavoriteTweet`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );
  }

  async unfavoriteTweet(tweetId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to unfavorite tweets');
    }

    const variables = { tweet_id: tweetId };

    return await this.httpClient.post(
      `${GRAPHQL_URL}/UnfavoriteTweet`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );
  }

  async retweet(tweetId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to retweet');
    }

    const variables = { tweet_id: tweetId, dark_request: false };

    return await this.httpClient.post(
      `${GRAPHQL_URL}/CreateRetweet`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );
  }

  async deleteRetweet(tweetId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to delete retweet');
    }

    const variables = { source_tweet_id: tweetId, dark_request: false };

    return await this.httpClient.post(
      `${GRAPHQL_URL}/DeleteRetweet`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );
  }

  async bookmarkTweet(tweetId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to bookmark tweets');
    }

    const variables = { tweet_id: tweetId };

    return await this.httpClient.post(
      `${GRAPHQL_URL}/CreateBookmark`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );
  }

  async deleteBookmark(tweetId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to delete bookmark');
    }

    const variables = { tweet_id: tweetId };

    return await this.httpClient.post(
      `${GRAPHQL_URL}/DeleteBookmark`,
      { variables },
      {
        headers: {
          'Content-Type': 'application/json',
          'x-twitter-active-user': 'yes',
        },
      }
    );
  }

  async getRetweeters(tweetId: string, count: number = 40, cursor?: string): Promise<User[]> {
    const variables = {
      tweetId,
      count,
      cursor,
      includePromotedContent: true,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(`${GRAPHQL_URL}/Retweeters?${buildQuery(params)}`);

    return this.parseUsersFromResponse(response.data);
  }

  async getFavoriters(tweetId: string, count: number = 40, cursor?: string): Promise<User[]> {
    const variables = {
      tweetId,
      count,
      cursor,
      includePromotedContent: true,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(`${GRAPHQL_URL}/Favoriters?${buildQuery(params)}`);

    return this.parseUsersFromResponse(response.data);
  }

  async getSimilarTweets(tweetId: string): Promise<Tweet[]> {
    const variables = { tweet_id: tweetId };

    const response = await this.httpClient.get(
      `${GRAPHQL_URL}/SimilarPosts?${buildQuery({ variables: buildGraphQLVariables(variables) })}`
    );

    return this.parseTweetsFromResponse(response.data);
  }

  // User operations
  async getUserByScreenName(screenName: string): Promise<User> {
    const variables = {
      screen_name: screenName,
      withSafetyModeUserFields: true,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(
      `${GRAPHQL_URL}${ENDPOINTS.USER_BY_SCREEN_NAME}?${buildQuery(params)}`
    );

    return this.parseUserFromResponse(response.data);
  }

  async getUserById(userId: string): Promise<User> {
    const variables = {
      userId,
      withSafetyModeUserFields: true,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(`${GRAPHQL_URL}/UserByRestId?${buildQuery(params)}`);

    return this.parseUserFromResponse(response.data);
  }

  async getUserTweets(
    userId: string,
    tweetType: string = 'Tweets',
    count: number = 40
  ): Promise<Tweet[]> {
    const variables = {
      userId,
      count,
      includePromotedContent: false,
      withQuickPromoteEligibilityTweetFields: true,
      withVoice: true,
      withV2Timeline: true,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const endpoint = tweetType === 'Likes' ? '/Likes' : '/UserTweets';
    const response = await this.httpClient.get(`${GRAPHQL_URL}${endpoint}?${buildQuery(params)}`);

    return this.parseTweetsFromResponse(response.data);
  }

  async followUser(userId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to follow users');
    }

    const data = {
      include_profile_interstitial_type: 1,
      include_blocking: 1,
      include_blocked_by: 1,
      include_followed_by: 1,
      include_want_retweets: 1,
      include_mute_edge: 1,
      include_can_dm: 1,
      include_can_media_tag: 1,
      include_ext_has_nft_avatar: 1,
      include_ext_is_blue_verified: 1,
      include_ext_verified_type: 1,
      skip_status: 1,
      user_id: userId,
    };

    return await this.httpClient.post(`${API_BASE_URL}/1.1/friendships/create.json`, data, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twitter-active-user': 'yes',
      },
    });
  }

  async unfollowUser(userId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to unfollow users');
    }

    const data = {
      include_profile_interstitial_type: 1,
      include_blocking: 1,
      include_blocked_by: 1,
      include_followed_by: 1,
      include_want_retweets: 1,
      include_mute_edge: 1,
      include_can_dm: 1,
      include_can_media_tag: 1,
      include_ext_has_nft_avatar: 1,
      include_ext_is_blue_verified: 1,
      include_ext_verified_type: 1,
      skip_status: 1,
      user_id: userId,
    };

    return await this.httpClient.post(`${API_BASE_URL}/1.1/friendships/destroy.json`, data, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twitter-active-user': 'yes',
      },
    });
  }

  async blockUser(userId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to block users');
    }

    const data = { user_id: userId };

    return await this.httpClient.post(`${API_BASE_URL}/1.1/blocks/create.json`, data, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twitter-active-user': 'yes',
      },
    });
  }

  async unblockUser(userId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to unblock users');
    }

    const data = { user_id: userId };

    return await this.httpClient.post(`${API_BASE_URL}/1.1/blocks/destroy.json`, data, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twitter-active-user': 'yes',
      },
    });
  }

  async muteUser(userId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to mute users');
    }

    const data = { user_id: userId };

    return await this.httpClient.post(`${API_BASE_URL}/1.1/mutes/users/create.json`, data, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twitter-active-user': 'yes',
      },
    });
  }

  async unmuteUser(userId: string): Promise<any> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to unmute users');
    }

    const data = { user_id: userId };

    return await this.httpClient.post(`${API_BASE_URL}/1.1/mutes/users/destroy.json`, data, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twitter-active-user': 'yes',
      },
    });
  }

  async getUserFollowers(userId: string, count: number = 20): Promise<User[]> {
    const variables = {
      userId,
      count,
      includePromotedContent: false,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(`${GRAPHQL_URL}/Followers?${buildQuery(params)}`);

    return this.parseUsersFromResponse(response.data);
  }

  async getUserFollowing(userId: string, count: number = 20): Promise<User[]> {
    const variables = {
      userId,
      count,
      includePromotedContent: false,
    };

    const params = {
      variables: buildGraphQLVariables(variables),
      features: JSON.stringify(FEATURES),
    };

    const response = await this.httpClient.get(`${GRAPHQL_URL}/Following?${buildQuery(params)}`);

    return this.parseUsersFromResponse(response.data);
  }

  async getUserVerifiedFollowers(userId: string, count: number = 20): Promise<User[]> {
    // Implementation would be similar to getUserFollowers but with verified filter
    return this.getUserFollowers(userId, count);
  }

  async getUserFollowersYouKnow(userId: string, count: number = 20): Promise<User[]> {
    // Implementation would be similar to getUserFollowers but with "you know" filter
    return this.getUserFollowers(userId, count);
  }

  async getUserSubscriptions(userId: string, count: number = 20): Promise<User[]> {
    // Implementation for subscriptions
    return this.getUserFollowing(userId, count);
  }

  async getLatestFollowers(userId: string, count?: number, cursor?: string): Promise<User[]> {
    return this.getUserFollowers(userId, count || 20);
  }

  async getLatestFriends(userId: string, count?: number, cursor?: string): Promise<User[]> {
    return this.getUserFollowing(userId, count || 20);
  }

  async getUserHighlightsTweets(
    userId: string,
    count: number = 20,
    cursor?: string
  ): Promise<Tweet[]> {
    return this.getUserTweets(userId, 'Tweets', count);
  }

  // Direct Message operations
  async sendDm(userId: string, text: string, mediaId?: string, replyTo?: string): Promise<Message> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to send DMs');
    }

    const data: any = {
      cards_platform: 'Web-12',
      include_cards: 1,
      include_quote_count: true,
      dm_users: false,
      include_groups: true,
      include_inbox_timelines: true,
      include_ext_dm_nsfw_media_filter: true,
      supports_reactions: true,
      recipient_ids: userId,
      text: text,
    };

    if (mediaId) {
      data.media_id = mediaId;
    }

    if (replyTo) {
      data.reply_to_dm_id = replyTo;
    }

    const response = await this.httpClient.post(`${API_BASE_URL}/1.1/dm/new2.json`, data, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'x-twitter-active-user': 'yes',
      },
    });

    return new Message(response.data, this);
  }

  async getDmHistory(userId: string, maxId?: string): Promise<Message[]> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to get DM history');
    }

    const params: any = {
      context: 'FETCH_DM_CONVERSATION_HISTORY',
      include_conversation_info: true,
    };

    if (maxId) {
      params.max_id = maxId;
    }

    const response = await this.httpClient.get(
      `${API_BASE_URL}/1.1/dm/conversations/${userId}.json?${buildQuery(params)}`
    );

    return response.data.conversation_timeline.map((msg: any) => new Message(msg, this));
  }

  // Media operations
  async uploadMedia(filePath: string, options: MediaUploadOptions = {}): Promise<string> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to upload media');
    }

    const fileBuffer = await fs.readFile(filePath);
    const formData = new FormData();
    formData.append('media', fileBuffer, path.basename(filePath));

    if (options.altText) {
      formData.append('alt_text', options.altText);
    }

    const response = await this.httpClient.post(
      `${API_BASE_URL}${ENDPOINTS.MEDIA_UPLOAD}`,
      formData,
      {
        headers: {
          ...formData.getHeaders(),
          'x-twitter-active-user': 'yes',
        },
      }
    );

    return response.data.media_id_string;
  }

  async downloadMedia(url: string, filename?: string): Promise<Buffer> {
    const response = await this.httpClient.get(url, {
      responseType: 'arraybuffer',
    });

    const buffer = Buffer.from(response.data);

    if (filename) {
      await fs.writeFile(filename, buffer);
    }

    return buffer;
  }

  // Streaming operations
  async getStreamingSession(topics: Set<StreamingTopic>): Promise<StreamingSession> {
    if (!this.isAuthenticated) {
      throw new AuthenticationError('Must be logged in to use streaming');
    }

    const session = new StreamingSession(this, topics);
    await session.connect();
    return session;
  }

  async getStreamingUrl(): Promise<string> {
    // Implementation would get the streaming WebSocket URL
    return 'wss://twitter.com/i/live_pipeline/events';
  }

  async getStreamingHeaders(): Promise<Record<string, string>> {
    return {
      Authorization: `Bearer ${this.csrfToken}`,
      Cookie: await this.getCookieString(),
    };
  }

  // Utility methods
  async userId(): Promise<string> {
    if (this.currentUserId) {
      return this.currentUserId;
    }

    const response = await this.httpClient.get(
      `${API_BASE_URL}/1.1/account/verify_credentials.json`
    );

    this.currentUserId = response.data.id_str;
    return this.currentUserId!;
  }

  async user(): Promise<User> {
    const userId = await this.userId();
    return await this.getUserById(userId);
  }

  private async getCookieString(): Promise<string> {
    const cookies = await this.cookieJar.getCookies(BASE_URL);
    return cookies.map((cookie) => `${cookie.key}=${cookie.value}`).join('; ');
  }

  // Response parsing methods
  private parseTweetsFromResponse(data: any): Tweet[] {
    const tweets: Tweet[] = [];
    const instructions =
      data?.data?.search_by_raw_query?.search_timeline?.timeline?.instructions ||
      data?.data?.user?.result?.timeline_v2?.timeline?.instructions ||
      [];

    for (const instruction of instructions) {
      if (instruction.type === 'TimelineAddEntries') {
        for (const entry of instruction.entries) {
          if (entry.content?.entryType === 'TimelineTimelineItem') {
            const tweetData = entry.content.itemContent?.tweet_results?.result;
            if (tweetData) {
              tweets.push(new Tweet(tweetData, this));
            }
          }
        }
      }
    }

    return tweets;
  }

  private parseTweetFromResponse(data: any): Tweet {
    const tweetData =
      data?.data?.create_tweet?.tweet_results?.result || data?.data?.tweetResult?.result;
    if (!tweetData) {
      throw new TwitterError('Failed to parse tweet from response');
    }
    return new Tweet(tweetData, this);
  }

  private parseUserFromResponse(data: any): User {
    const userData = data?.data?.user?.result;
    if (!userData) {
      throw new NotFoundError('User not found');
    }
    return new User(userData, this);
  }

  private parseUsersFromResponse(data: any): User[] {
    const users: User[] = [];
    const instructions = data?.data?.timeline?.timeline?.instructions || [];

    for (const instruction of instructions) {
      if (instruction.type === 'TimelineAddEntries') {
        for (const entry of instruction.entries) {
          if (entry.content?.entryType === 'TimelineTimelineItem') {
            const userData = entry.content.itemContent?.user_results?.result;
            if (userData) {
              users.push(new User(userData, this));
            }
          }
        }
      }
    }

    return users;
  }

  private async loadCookies(filePath: string): Promise<void> {
    try {
      const cookiesData = await fs.readFile(filePath, 'utf-8');
      const cookies = JSON.parse(cookiesData);

      for (const cookie of cookies) {
        await this.cookieJar.setCookie(cookie, BASE_URL);
      }
    } catch (error) {
      // File doesn't exist or is invalid, continue without cookies
    }
  }

  private async saveCookies(filePath: string): Promise<void> {
    try {
      const cookies = await this.cookieJar.getCookies(BASE_URL);
      await fs.writeFile(filePath, JSON.stringify(cookies, null, 2));
    } catch (error: any) {
      console.warn('Failed to save cookies:', error.message);
    }
  }
}
