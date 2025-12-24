export class Message {
  public id!: string;
  public text!: string;
  public createdAt!: Date;
  public senderId!: string;
  public recipientId!: string;
  public mediaUrl?: string;
  public attachment?: any;

  private _client: any;

  constructor(data: any, client?: any) {
    this._client = client;
    this.parseFromApiResponse(data);
  }

  private parseFromApiResponse(data: any): void {
    this.id = data.id;
    this.text = data.message_data?.text || '';
    this.createdAt = new Date(parseInt(data.created_timestamp));
    this.senderId = data.message_data?.sender_id;
    this.recipientId = data.message_data?.target?.recipient_id;
    this.attachment = data.message_data?.attachment;

    // Handle media attachments
    const attachment = data.message_data?.attachment;
    if (attachment?.media) {
      this.mediaUrl = attachment.media.media_url_https;
    }
  }

  get isFromMe(): boolean {
    // This would need to be set based on the current user's ID
    return false; // Placeholder
  }

  /**
   * Reply to this message
   */
  async reply(text: string, mediaId?: string): Promise<Message> {
    if (!this._client) {
      throw new Error('Client not available for message operations');
    }
    return await this._client.sendDm(this.senderId, text, mediaId, this.id);
  }

  /**
   * Add reaction to message
   */
  async addReaction(emoji: string): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for message operations');
    }
    return await this._client.addReaction(this.id, emoji);
  }

  /**
   * Remove reaction from message
   */
  async removeReaction(emoji: string): Promise<any> {
    if (!this._client) {
      throw new Error('Client not available for message operations');
    }
    return await this._client.removeReaction(this.id, emoji);
  }

  toString(): string {
    return `Message(id=${this.id}, text="${this.text.substring(0, 50)}...")`;
  }
}
