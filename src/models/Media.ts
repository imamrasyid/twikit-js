export interface MediaSize {
  w: number;
  h: number;
  resize: string;
}

export interface MediaSizes {
  thumb: MediaSize;
  small: MediaSize;
  medium: MediaSize;
  large: MediaSize;
}

export class Photo {
  public id!: string;
  public type!: string;
  public url!: string;
  public sizes!: MediaSizes;
  public altText?: string;

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    this.id = data.id_str;
    this.type = data.type;
    this.url = data.media_url_https;
    this.sizes = data.sizes;
    this.altText = data.ext_alt_text;
  }

  /**
   * Download the photo
   */
  async download(filename?: string): Promise<Buffer> {
    if (!this._client) {
      throw new Error('Client not available for media operations');
    }
    return await this._client.downloadMedia(this.url, filename);
  }

  toString(): string {
    return `Photo(id=${this.id}, url=${this.url})`;
  }
}

export class Video {
  public id!: string;
  public type!: string;
  public url!: string;
  public sizes!: MediaSizes;
  public streams!: VideoStream[];
  public durationMs!: number;
  public altText?: string;

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    this.id = data.id_str;
    this.type = data.type;
    this.url = data.media_url_https;
    this.sizes = data.sizes;
    this.altText = data.ext_alt_text;
    this.durationMs = data.video_info?.duration_millis || 0;

    // Parse video streams
    this.streams =
      data.video_info?.variants?.map((variant: any) => new VideoStream(variant, this._client)) ||
      [];
  }

  /**
   * Get the highest quality stream
   */
  get bestStream(): VideoStream | undefined {
    return this.streams
      .filter((stream) => stream.bitrate)
      .sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0];
  }

  /**
   * Download the video
   */
  async download(filename?: string): Promise<Buffer> {
    const stream = this.bestStream;
    if (!stream) {
      throw new Error('No video stream available');
    }
    return await stream.download(filename);
  }

  toString(): string {
    return `Video(id=${this.id}, duration=${this.durationMs}ms)`;
  }
}

export class VideoStream {
  public url!: string;
  public contentType!: string;
  public bitrate?: number;

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.url = data.url;
    this.contentType = data.content_type;
    this.bitrate = data.bitrate;
  }

  /**
   * Download the video stream
   */
  async download(filename?: string): Promise<Buffer> {
    if (!this._client) {
      throw new Error('Client not available for media operations');
    }
    return await this._client.downloadMedia(this.url, filename);
  }

  toString(): string {
    return `VideoStream(url=${this.url}, bitrate=${this.bitrate})`;
  }
}

export class AnimatedGif {
  public id!: string;
  public type!: string;
  public url!: string;
  public sizes!: MediaSizes;
  public streams!: VideoStream[];
  public altText?: string;

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    this.id = data.id_str;
    this.type = data.type;
    this.url = data.media_url_https;
    this.sizes = data.sizes;
    this.altText = data.ext_alt_text;

    // Parse video streams (GIFs are stored as videos)
    this.streams =
      data.video_info?.variants?.map((variant: any) => new VideoStream(variant, this._client)) ||
      [];
  }

  /**
   * Download the animated GIF
   */
  async download(filename?: string): Promise<Buffer> {
    const stream = this.streams[0]; // GIFs usually have one stream
    if (!stream) {
      throw new Error('No GIF stream available');
    }
    return await stream.download(filename);
  }

  toString(): string {
    return `AnimatedGif(id=${this.id})`;
  }
}

export type MediaType = Photo | Video | AnimatedGif;

export function createMediaFromData(data: any, client?: any): MediaType | null {
  switch (data.type) {
    case 'photo':
      return new Photo(data, client);
    case 'video':
      return new Video(data, client);
    case 'animated_gif':
      return new AnimatedGif(data, client);
    default:
      return null;
  }
}
