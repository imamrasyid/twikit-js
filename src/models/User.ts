import { UserData } from '../types/interfaces';

export class User {
  public id!: string;
  public name!: string;
  public screenName!: string;
  public description!: string;
  public followersCount!: number;
  public followingCount!: number;
  public tweetsCount!: number;
  public verified!: boolean;
  public profileImageUrl!: string;
  public bannerUrl?: string;
  public createdAt!: Date;
  public location?: string;
  public url?: string;
  public protected!: boolean;
  public defaultProfile!: boolean;
  public defaultProfileImage!: boolean;

  // Additional properties from Python version
  public descriptionUrls!: any[];
  public urls!: any[];
  public pinnedTweetIds!: string[];
  public isBlueVerified!: boolean;
  public possiblySensitive!: boolean;
  public canDm!: boolean;
  public canMediaTag!: boolean;
  public wantRetweets!: boolean;
  public hasCustomTimelines!: boolean;
  public fastFollowersCount!: number;
  public normalFollowersCount!: number;
  public favouritesCount!: number;
  public listedCount!: number;
  public mediaCount!: number;
  public isTranslator!: boolean;
  public translatorType!: string;
  public withheldInCountries!: string[];

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    const legacy = data.legacy || data;

    this.id = data.rest_id || legacy.id_str;
    this.name = legacy.name || '';
    this.screenName = legacy.screen_name || '';
    this.description = legacy.description || '';

    // Counts
    this.followersCount = legacy.followers_count || 0;
    this.followingCount = legacy.friends_count || 0;
    this.tweetsCount = legacy.statuses_count || 0;
    this.fastFollowersCount = legacy.fast_followers_count || 0;
    this.normalFollowersCount = legacy.normal_followers_count || 0;
    this.favouritesCount = legacy.favourites_count || 0;
    this.listedCount = legacy.listed_count || 0;
    this.mediaCount = legacy.media_count || 0;

    // Verification status
    this.verified = legacy.verified || false;
    this.isBlueVerified = data.is_blue_verified || false;

    // Profile images
    this.profileImageUrl = legacy.profile_image_url_https || legacy.profile_image_url || '';
    this.bannerUrl = legacy.profile_banner_url;

    // Account info
    this.createdAt = new Date(legacy.created_at);
    this.location = legacy.location;
    this.url = legacy.url;
    this.protected = legacy.protected || false;
    this.defaultProfile = legacy.default_profile || false;
    this.defaultProfileImage = legacy.default_profile_image || false;

    // Additional properties
    this.descriptionUrls = legacy.entities?.description?.urls || [];
    this.urls = legacy.entities?.url?.urls || [];
    this.pinnedTweetIds = legacy.pinned_tweet_ids_str || [];
    this.possiblySensitive = legacy.possibly_sensitive || false;
    this.canDm = legacy.can_dm || false;
    this.canMediaTag = legacy.can_media_tag || false;
    this.wantRetweets = legacy.want_retweets || false;
    this.hasCustomTimelines = legacy.has_custom_timelines || false;
    this.isTranslator = legacy.is_translator || false;
    this.translatorType = legacy.translator_type || '';
    this.withheldInCountries = legacy.withheld_in_countries || [];
  }

  /**
   * Get high resolution profile image URL
   */
  get profileImageUrlHd(): string {
    return this.profileImageUrl.replace('_normal', '_400x400');
  }

  /**
   * Get the user's Twitter URL
   */
  get profileUrl(): string {
    return `https://twitter.com/${this.screenName}`;
  }

  /**
   * Get formatted join date
   */
  get joinDate(): string {
    return this.createdAt.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
    });
  }

  /**
   * Format follower count with K/M suffixes
   */
  get formattedFollowersCount(): string {
    return this.formatCount(this.followersCount);
  }

  /**
   * Format following count with K/M suffixes
   */
  get formattedFollowingCount(): string {
    return this.formatCount(this.followingCount);
  }

  /**
   * Format tweet count with K/M suffixes
   */
  get formattedTweetsCount(): string {
    return this.formatCount(this.tweetsCount);
  }

  private formatCount(count: number): string {
    if (count >= 1000000) {
      return `${(count / 1000000).toFixed(1)}M`;
    } else if (count >= 1000) {
      return `${(count / 1000).toFixed(1)}K`;
    }
    return count.toString();
  }

  /**
   * Check if user has a custom profile image
   */
  get hasCustomProfileImage(): boolean {
    return !this.defaultProfileImage;
  }

  /**
   * Check if user has a banner image
   */
  get hasBanner(): boolean {
    return !!this.bannerUrl;
  }

  // User interaction methods (like Python version)

  /**
   * Get user's tweets
   */
  async getTweets(
    tweetType: 'Tweets' | 'Replies' | 'Media' | 'Likes' = 'Tweets',
    count: number = 40
  ): Promise<any[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getUserTweets(this.id, tweetType, count);
  }

  /**
   * Follow this user
   */
  async follow(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.followUser(this.id);
  }

  /**
   * Unfollow this user
   */
  async unfollow(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.unfollowUser(this.id);
  }

  /**
   * Block this user
   */
  async block(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.blockUser(this.id);
  }

  /**
   * Unblock this user
   */
  async unblock(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.unblockUser(this.id);
  }

  /**
   * Mute this user
   */
  async mute(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.muteUser(this.id);
  }

  /**
   * Unmute this user
   */
  async unmute(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.unmuteUser(this.id);
  }

  /**
   * Get user's followers
   */
  async getFollowers(count: number = 20): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getUserFollowers(this.id, count);
  }

  /**
   * Get user's verified followers
   */
  async getVerifiedFollowers(count: number = 20): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getUserVerifiedFollowers(this.id, count);
  }

  /**
   * Get followers you might know
   */
  async getFollowersYouKnow(count: number = 20): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getUserFollowersYouKnow(this.id, count);
  }

  /**
   * Get users this user is following
   */
  async getFollowing(count: number = 20): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getUserFollowing(this.id, count);
  }

  /**
   * Get user's subscriptions
   */
  async getSubscriptions(count: number = 20): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getUserSubscriptions(this.id, count);
  }

  /**
   * Get latest followers
   */
  async getLatestFollowers(count?: number, cursor?: string): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getLatestFollowers(this.id, count, cursor);
  }

  /**
   * Get latest friends (following)
   */
  async getLatestFriends(count?: number, cursor?: string): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getLatestFriends(this.id, count, cursor);
  }

  /**
   * Send direct message to this user
   */
  async sendDm(text: string, mediaId?: string, replyTo?: string): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.sendDm(this.id, text, mediaId, replyTo);
  }

  /**
   * Get DM conversation history with this user
   */
  async getDmHistory(maxId?: string): Promise<any[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getDmHistory(this.id, maxId);
  }

  /**
   * Get user's highlighted tweets
   */
  async getHighlightsTweets(count: number = 20, cursor?: string): Promise<any[]> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    return await this._client.getUserHighlightsTweets(this.id, count, cursor);
  }

  /**
   * Update user data
   */
  async update(): Promise<void> {
    if (!this._client) {
      throw new Error('Client not available for user operations');
    }
    const newUser = await this._client.getUserById(this.id);
    Object.assign(this, newUser);
  }

  toString(): string {
    return `User(id=${this.id}, screenName=${this.screenName}, name="${this.name}")`;
  }

  toJSON(): UserData {
    return {
      id: this.id,
      name: this.name,
      screenName: this.screenName,
      description: this.description,
      followersCount: this.followersCount,
      followingCount: this.followingCount,
      tweetsCount: this.tweetsCount,
      verified: this.verified,
      profileImageUrl: this.profileImageUrl,
      bannerUrl: this.bannerUrl,
      createdAt: this.createdAt.toISOString(),
    };
  }
}
