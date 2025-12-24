export interface LoginCredentials {
  authInfo1: string; // username or email
  authInfo2?: string; // email if username provided
  password: string;
  cookiesFile?: string;
}

export interface TweetData {
  id: string;
  text: string;
  createdAt: string;
  userId: string;
  userName: string;
  userScreenName: string;
  replyCount: number;
  retweetCount: number;
  likeCount: number;
  viewCount?: number;
  mediaIds?: string[];
  inReplyToTweetId?: string;
  quotedTweetId?: string;
}

export interface UserData {
  id: string;
  name: string;
  screenName: string;
  description: string;
  followersCount: number;
  followingCount: number;
  tweetsCount: number;
  verified: boolean;
  profileImageUrl: string;
  bannerUrl?: string;
  createdAt: string;
}

export interface SearchOptions {
  type?: 'Latest' | 'Top' | 'People' | 'Photos' | 'Videos';
  count?: number;
  cursor?: string;
}

export interface MediaUploadOptions {
  mediaType?: 'image' | 'video' | 'gif';
  altText?: string;
}

export interface TweetOptions {
  text: string;
  mediaIds?: string[];
  inReplyToTweetId?: string;
  quoteTweetId?: string;
}

export interface ClientConfig {
  language?: string;
  userAgent?: string;
  timeout?: number;
  proxy?: string;
}