export class Notification {
  public id!: string;
  public type!: string;
  public text!: string;
  public createdAt!: Date;
  public userId?: string;
  public tweetId?: string;
  public isRead!: boolean;

  constructor(data: any) {
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    this.id = data.id;
    this.type =
      data.template?.aggregateUserActionsV1?.targetObjects?.[0]?.tweet?.notificationDisplayType ||
      'unknown';
    this.text = data.message?.text || '';
    this.createdAt = new Date(data.timestampMs ? parseInt(data.timestampMs) : Date.now());
    this.isRead =
      !data.clientEventInfo?.details?.guideDetails?.transparentGuideDetails?.trendMetadata?.metaData
        ?.reading_state_token;

    // Extract user and tweet IDs from the notification data
    const userResults = data.template?.aggregateUserActionsV1?.fromUsers?.[0];
    if (userResults) {
      this.userId = userResults.user?.rest_id;
    }

    const tweetResults = data.template?.aggregateUserActionsV1?.targetObjects?.[0]?.tweet;
    if (tweetResults) {
      this.tweetId = tweetResults.rest_id;
    }
  }

  toString(): string {
    return `Notification(id=${this.id}, type=${this.type}, text="${this.text.substring(0, 50)}...")`;
  }
}
