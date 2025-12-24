import { TweetData } from '../types/interfaces';
import { User } from './User';

export class Tweet {
  public id!: string;
  public text!: string;
  public fullText!: string;
  public createdAt!: Date;
  public user!: User;
  public replyCount!: number;
  public retweetCount!: number;
  public likeCount!: number;
  public quoteCount!: number;
  public bookmarkCount!: number;
  public viewCount?: number;
  public mediaIds!: string[];
  public inReplyToTweetId?: string;
  public quotedTweetId?: string;
  public quotedTweet?: Tweet;
  public retweetedTweet?: Tweet;
  public isRetweet!: boolean;
  public isQuoteTweet!: boolean;
  public favorited!: boolean;
  public bookmarked!: boolean;
  public possiblySensitive!: boolean;
  public lang?: string;
  public source?: string;
  public editTweetIds!: string[];
  public editableUntilMsecs?: number;
  public isTranslatable!: boolean;
  public isEditEligible!: boolean;
  public editsRemaining!: number;
  public hasCard!: boolean;
  public thumbnailTitle?: string;
  public thumbnailUrl?: string;
  public urls!: any[];
  public place?: any;
  public media!: any[];
  public poll?: any;
  public communityNote?: any;

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    // Handle different response formats
    const legacy = data.legacy || data;
    const core = data.core || {};
    const userResults = core.user_results?.result || data.user_results?.result;

    this.id = data.rest_id || legacy.id_str;
    this.text = legacy.full_text || legacy.text || '';
    this.fullText = this.extractFullText(data);
    this.createdAt = new Date(legacy.created_at);

    // Parse user data
    if (userResults) {
      this.user = new User(userResults, this._client);
    }

    // Engagement metrics
    this.replyCount = legacy.reply_count || 0;
    this.retweetCount = legacy.retweet_count || 0;
    this.likeCount = legacy.favorite_count || 0;
    this.quoteCount = legacy.quote_count || 0;
    this.bookmarkCount = legacy.bookmark_count || 0;
    this.viewCount = data.views?.count ? parseInt(data.views.count) : undefined;

    // Status flags
    this.favorited = legacy.favorited || false;
    this.bookmarked = legacy.bookmarked || false;
    this.possiblySensitive = legacy.possibly_sensitive || false;

    // Media
    this.mediaIds = this.extractMediaIds(legacy.entities?.media || []);
    this.media = this.extractMedia(legacy.entities?.media || []);

    // Reply and quote info
    this.inReplyToTweetId = legacy.in_reply_to_status_id_str;
    this.quotedTweetId = legacy.quoted_status_id_str;

    // Tweet type flags
    this.isRetweet = !!legacy.retweeted_status_id_str;
    this.isQuoteTweet = !!this.quotedTweetId;

    // Edit info
    this.editTweetIds = data.edit_control?.edit_tweet_ids || [];
    this.editableUntilMsecs = data.edit_control?.editable_until_msecs;
    this.isEditEligible = data.edit_control?.is_edit_eligible || false;
    this.editsRemaining = data.edit_control?.edits_remaining || 0;

    // Additional metadata
    this.lang = legacy.lang;
    this.source = this.parseSource(legacy.source);
    this.isTranslatable = data.is_translatable || false;

    // Card info
    this.hasCard = !!data.card;
    if (data.card) {
      this.extractCardInfo(data.card);
    }

    // URLs
    this.urls = this.extractUrls(data);

    // Handle quoted tweet
    if (data.quoted_status_result?.result) {
      this.quotedTweet = new Tweet(data.quoted_status_result.result, this._client);
    }

    // Handle retweet
    if (legacy.retweeted_status_result?.result) {
      this.retweetedTweet = new Tweet(legacy.retweeted_status_result.result, this._client);
    }

    // Community note
    this.communityNote = this.extractCommunityNote(data);

    // Poll
    if (data.card?.legacy?.name?.startsWith('poll')) {
      this.poll = this.extractPoll(data.card);
    }

    // Place
    if (legacy.place) {
      this.place = legacy.place;
    }
  }

  private extractFullText(data: any): string {
    const noteResults = data.note_tweet?.note_tweet_results;
    if (noteResults) {
      return noteResults.result.text;
    }
    return this.text;
  }

  private extractMediaIds(mediaEntities: any[]): string[] {
    return mediaEntities.map((media) => media.id_str).filter(Boolean);
  }

  private extractMedia(mediaEntities: any[]): any[] {
    return mediaEntities.map((media) => ({
      id: media.id_str,
      type: media.type,
      url: media.media_url_https,
      sizes: media.sizes,
    }));
  }

  private parseSource(source: string): string | undefined {
    if (!source) return undefined;

    // Extract source from HTML anchor tag
    const match = source.match(/>([^<]+)</);
    return match ? match[1] : source;
  }

  private extractCardInfo(card: any): void {
    const bindingValues = card.legacy?.binding_values;
    if (bindingValues) {
      const values = Array.isArray(bindingValues)
        ? bindingValues.reduce((acc, item) => ({ ...acc, [item.key]: item.value }), {})
        : bindingValues;

      this.thumbnailTitle = values.title?.string_value;
      this.thumbnailUrl = values.thumbnail_image_original?.image_value?.url;
    }
  }

  private extractUrls(data: any): any[] {
    const noteResults = data.note_tweet?.note_tweet_results;
    if (noteResults) {
      return noteResults.result.entity_set?.urls || [];
    }
    return data.legacy?.entities?.urls || [];
  }

  private extractCommunityNote(data: any): any {
    const communityNoteData = data.birdwatch_pivot;
    if (communityNoteData?.note) {
      return {
        id: communityNoteData.note.rest_id,
        text: communityNoteData.subtitle.text,
      };
    }
    return undefined;
  }

  private extractPoll(cardData: any): any {
    const legacy = cardData.legacy;
    const bindingValues = legacy.binding_values;

    const values = Array.isArray(bindingValues)
      ? bindingValues.reduce((acc, item) => ({ ...acc, [item.key]: item.value }), {})
      : bindingValues;

    const choicesMatch = legacy.name.match(/poll(\d)choice_text_only/);
    const choicesNumber = choicesMatch ? parseInt(choicesMatch[1]) : 2;

    const choices = [];
    for (let i = 1; i <= choicesNumber; i++) {
      choices.push({
        number: i.toString(),
        label: values[`choice${i}_label`]?.string_value || '',
        count: values[`choice${i}_count`]?.string_value || '0',
      });
    }

    return {
      id: cardData.rest_id,
      name: legacy.name,
      choices,
      durationMinutes: parseInt(values.duration_minutes?.string_value || '0'),
      endDatetimeUtc: values.end_datetime_utc?.string_value,
      countsAreFinal: values.counts_are_final?.boolean_value || false,
      selectedChoice: values.selected_choice?.string_value,
    };
  }

  /**
   * Get the display text without URLs and mentions for better readability
   */
  get displayText(): string {
    let text = this.fullText || this.text;

    // Remove URLs
    text = text.replace(/https?:\/\/[^\s]+/g, '');

    // Clean up extra whitespace
    text = text.replace(/\s+/g, ' ').trim();

    return text;
  }

  /**
   * Get all hashtags from the tweet
   */
  get hashtags(): string[] {
    const hashtagRegex = /#(\w+)/g;
    const matches = this.text.match(hashtagRegex);
    return matches ? matches.map((tag) => tag.substring(1)) : [];
  }

  /**
   * Get all mentions from the tweet
   */
  get mentions(): string[] {
    const mentionRegex = /@(\w+)/g;
    const matches = this.text.match(mentionRegex);
    return matches ? matches.map((mention) => mention.substring(1)) : [];
  }

  /**
   * Get the tweet URL
   */
  get url(): string {
    return `https://twitter.com/${this.user.screenName}/status/${this.id}`;
  }

  /**
   * Check if tweet has media
   */
  get hasMedia(): boolean {
    return this.mediaIds.length > 0;
  }

  /**
   * Get formatted creation date
   */
  get formattedDate(): string {
    return this.createdAt.toLocaleString();
  }

  // Tweet interaction methods (like Python version)

  /**
   * Delete the tweet
   */
  async delete(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.deleteTweet(this.id);
  }

  /**
   * Like/favorite the tweet
   */
  async favorite(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.favoriteTweet(this.id);
  }

  /**
   * Unlike/unfavorite the tweet
   */
  async unfavorite(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.unfavoriteTweet(this.id);
  }

  /**
   * Retweet the tweet
   */
  async retweet(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.retweet(this.id);
  }

  /**
   * Delete retweet
   */
  async deleteRetweet(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.deleteRetweet(this.id);
  }

  /**
   * Bookmark the tweet
   */
  async bookmark(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.bookmarkTweet(this.id);
  }

  /**
   * Remove bookmark
   */
  async deleteBookmark(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.deleteBookmark(this.id);
  }

  /**
   * Reply to the tweet
   */
  async reply(text: string, mediaIds?: string[]): Promise<Tweet> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.createTweet({
      text,
      mediaIds,
      inReplyToTweetId: this.id,
    });
  }

  /**
   * Get users who retweeted this tweet
   */
  async getRetweeters(count: number = 40, cursor?: string): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.getRetweeters(this.id, count, cursor);
  }

  /**
   * Get users who liked this tweet
   */
  async getFavoriters(count: number = 40, cursor?: string): Promise<User[]> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.getFavoriters(this.id, count, cursor);
  }

  /**
   * Get similar tweets (premium feature)
   */
  async getSimilarTweets(): Promise<Tweet[]> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    return await this._client.getSimilarTweets(this.id);
  }

  /**
   * Update tweet data
   */
  async update(): Promise<void> {
    if (!this._client) {
      throw new Error('Client not available for tweet operations');
    }
    const newTweet = await this._client.getTweetById(this.id);
    Object.assign(this, newTweet);
  }

  toString(): string {
    return `Tweet(id=${this.id}, user=${this.user.screenName}, text="${this.displayText.substring(0, 50)}...")`;
  }

  toJSON(): TweetData {
    return {
      id: this.id,
      text: this.text,
      createdAt: this.createdAt.toISOString(),
      userId: this.user.id,
      userName: this.user.name,
      userScreenName: this.user.screenName,
      replyCount: this.replyCount,
      retweetCount: this.retweetCount,
      likeCount: this.likeCount,
      viewCount: this.viewCount,
      mediaIds: this.mediaIds,
      inReplyToTweetId: this.inReplyToTweetId,
      quotedTweetId: this.quotedTweetId,
    };
  }
}

// Additional classes for completeness

export class ScheduledTweet {
  public id!: string;
  public executeAt!: number;
  public state!: string;
  public type!: string;
  public text!: string;
  public media!: any[];

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.id = data.rest_id;
    this.executeAt = data.scheduling_info.execute_at;
    this.state = data.scheduling_info.state;
    this.type = data.tweet_create_request.type;
    this.text = data.tweet_create_request.status;
    this.media = data.media_entities?.map((i: any) => i.media_info) || [];
  }

  async delete(): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available');
    }
    return await this._client.deleteScheduledTweet(this.id);
  }

  toString(): string {
    return `ScheduledTweet(id=${this.id})`;
  }
}

export class Poll {
  public id!: string;
  public name!: string;
  public choices!: any[];
  public durationMinutes!: number;
  public endDatetimeUtc!: string;
  public countsAreFinal!: boolean;
  public selectedChoice?: string;
  public tweet?: Tweet;

  private _client: any;

  constructor(data: any, client?: any, tweet?: Tweet) {
    this._client = client;
    this.tweet = tweet;

    const legacy = data.legacy;
    const bindingValues = Array.isArray(legacy.binding_values)
      ? legacy.binding_values.reduce(
          (acc: any, item: any) => ({ ...acc, [item.key]: item.value }),
          {}
        )
      : legacy.binding_values;

    this.id = data.rest_id;
    this.name = legacy.name;

    const choicesMatch = legacy.name.match(/poll(\d)choice_text_only/);
    const choicesNumber = choicesMatch ? parseInt(choicesMatch[1]) : 2;

    this.choices = [];
    for (let i = 1; i <= choicesNumber; i++) {
      this.choices.push({
        number: i.toString(),
        label: bindingValues[`choice${i}_label`]?.string_value || '',
        count: bindingValues[`choice${i}_count`]?.string_value || '0',
      });
    }

    this.durationMinutes = parseInt(bindingValues.duration_minutes?.string_value || '0');
    this.endDatetimeUtc = bindingValues.end_datetime_utc?.string_value;
    this.countsAreFinal = bindingValues.counts_are_final?.boolean_value || false;
    this.selectedChoice = bindingValues.selected_choice?.string_value;
  }

  async vote(selectedChoice: string): Promise<Poll> {
    if (!this._client || !this.tweet) {
      throw new Error('Client or tweet not available');
    }
    return await this._client.vote(selectedChoice, this.id, this.tweet.id, this.name);
  }

  toString(): string {
    return `Poll(id=${this.id})`;
  }
}

export class CommunityNote {
  public id!: string;
  public text!: string;
  public misleadingTags!: string[];
  public trustworthySources!: boolean;
  public helpfulTags!: string[];
  public createdAt!: number;
  public canAppeal!: boolean;
  public appealStatus!: string;
  public isMediaNote!: boolean;
  public mediaNoteMatches!: string;
  public birdwatchProfile!: any;
  public tweetId!: string;

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.id = data.rest_id;

    const dataV1 = data.data_v1;
    this.text = dataV1.summary.text;
    this.misleadingTags = dataV1.misleading_tags || [];
    this.trustworthySources = dataV1.trustworthy_sources || false;
    this.helpfulTags = data.helpful_tags || [];
    this.createdAt = data.created_at;
    this.canAppeal = data.can_appeal || false;
    this.appealStatus = data.appeal_status;
    this.isMediaNote = data.is_media_note || false;
    this.mediaNoteMatches = data.media_note_matches;
    this.birdwatchProfile = data.birdwatch_profile;
    this.tweetId = data.tweet_results.result.rest_id;
  }

  async update(): Promise<void> {
    if (!this._client) {
      throw new Error('Client not available');
    }
    const newNote = await this._client.getCommunityNote(this.id);
    Object.assign(this, newNote);
  }

  toString(): string {
    return `CommunityNote(id=${this.id})`;
  }
}
