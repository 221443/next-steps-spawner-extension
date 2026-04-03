export class FakeClipboard {
  private value = '';

  public async writeText(text: string): Promise<void> {
    this.value = text;
  }

  public async readText(): Promise<string> {
    return this.value;
  }
}