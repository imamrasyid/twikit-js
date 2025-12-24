export class Trend {
  public name: string;
  public query: string;
  public tweetVolume?: number;
  public rank: number;

  constructor(data: any, rank: number = 0) {
    this.name = data.name;
    this.query = data.query;
    this.tweetVolume = data.tweet_volume;
    this.rank = rank;
  }

  get formattedVolume(): string {
    if (!this.tweetVolume) return 'N/A';
    
    if (this.tweetVolume >= 1000000) {
      return `${(this.tweetVolume / 1000000).toFixed(1)}M`;
    } else if (this.tweetVolume >= 1000) {
      return `${(this.tweetVolume / 1000).toFixed(1)}K`;
    }
    return this.tweetVolume.toString();
  }

  toString(): string {
    return `Trend(rank=${this.rank}, name="${this.name}", volume=${this.formattedVolume})`;
  }
}