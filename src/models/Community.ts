export class Community {
  public id!: string;
  public name!: string;
  public description!: string;
  public memberCount!: number;
  public isJoined!: boolean;
  public createdAt!: Date;
  public bannerUrl?: string;

  constructor(data: any) {
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    this.id = data.id_str;
    this.name = data.name;
    this.description = data.description || '';
    this.memberCount = data.member_count || 0;
    this.isJoined = data.is_joined || false;
    this.createdAt = new Date(data.created_at);
    this.bannerUrl = data.banner_url;
  }

  get url(): string {
    return `https://twitter.com/i/communities/${this.id}`;
  }

  toString(): string {
    return `Community(id=${this.id}, name="${this.name}", members=${this.memberCount})`;
  }
}
