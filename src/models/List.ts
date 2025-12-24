export class List {
  public id!: string;
  public name!: string;
  public description!: string;
  public memberCount!: number;
  public subscriberCount!: number;
  public isPrivate!: boolean;
  public ownerId!: string;
  public createdAt!: Date;

  constructor(data: any) {
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    this.id = data.id_str;
    this.name = data.name;
    this.description = data.description || '';
    this.memberCount = data.member_count || 0;
    this.subscriberCount = data.subscriber_count || 0;
    this.isPrivate = data.mode === 'private';
    this.ownerId = data.user?.id_str;
    this.createdAt = new Date(data.created_at);
  }

  get url(): string {
    return `https://twitter.com/i/lists/${this.id}`;
  }

  toString(): string {
    return `List(id=${this.id}, name="${this.name}", members=${this.memberCount})`;
  }
}
