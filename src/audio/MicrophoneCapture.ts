export class MicrophoneCapture {
  private mediaStream: MediaStream | null = null;

  async start(): Promise<MediaStream> {
    this.mediaStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
        channelCount: 1,
      },
      video: false,
    });
    return this.mediaStream;
  }

  stop(): void {
    this.mediaStream?.getTracks().forEach((track) => track.stop());
    this.mediaStream = null;
  }

  get stream(): MediaStream | null {
    return this.mediaStream;
  }
}
