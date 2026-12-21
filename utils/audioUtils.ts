import { Mp3Encoder } from '@breezystack/lamejs';

// This module should only be used in a browser environment.
const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

/**
 * Plays an AudioBuffer using the shared AudioContext.
 * @param buffer The AudioBuffer to play.
 */
export const playAudioBuffer = (buffer: AudioBuffer): void => {
    const source = audioCtx.createBufferSource();
    source.buffer = buffer;
    source.connect(audioCtx.destination);
    source.start(0);
};

/**
 * Creates a Web Audio API AudioBuffer from raw PCM data (16-bit signed int, 24kHz, mono).
 * @param pcmData The raw PCM data in an ArrayBuffer.
 * @returns An AudioBuffer that can be played.
 */
export const createAudioBufferFromPcm = (pcmData: ArrayBuffer): AudioBuffer => {
    const samples = pcmData.byteLength / 2; // 2 bytes per 16-bit sample
    const audioBuffer = audioCtx.createBuffer(1, samples, 24000);
    const channelData = audioBuffer.getChannelData(0);
    const pcmView = new Int16Array(pcmData);

    for (let i = 0; i < samples; i++) {
        // Normalize the 16-bit signed integer to a float between -1.0 and 1.0
        channelData[i] = pcmView[i] / 32768.0;
    }
    return audioBuffer;
};

/**
 * Merges multiple AudioBuffers into a single AudioBuffer.
 * @param buffers An array of AudioBuffers to concatenate.
 * @returns A new AudioBuffer containing the merged audio.
 */
export const mergeAudioBuffers = (buffers: AudioBuffer[]): AudioBuffer => {
    if (buffers.length === 0) {
        return audioCtx.createBuffer(1, 1, 24000);
    }
    if (buffers.length === 1) {
        return buffers[0];
    }

    const totalLength = buffers.reduce((acc, buffer) => acc + buffer.length, 0);
    const mergedBuffer = audioCtx.createBuffer(1, totalLength, 24000);
    const channelData = mergedBuffer.getChannelData(0);

    let offset = 0;
    for (const buffer of buffers) {
        channelData.set(buffer.getChannelData(0), offset);
        offset += buffer.length;
    }

    return mergedBuffer;
};

const writeString = (view: DataView, offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
        view.setUint8(offset + i, str.charCodeAt(i));
    }
};

const floatTo16BitPCM = (output: DataView, offset: number, input: Float32Array) => {
    for (let i = 0; i < input.length; i++, offset += 2) {
        const s = Math.max(-1, Math.min(1, input[i]));
        // Convert to 16-bit signed integer
        output.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7FFF, true);
    }
};

/**
 * Converts an AudioBuffer to a WAV file Blob.
 * @param buffer The AudioBuffer to convert.
 * @returns A Blob representing the WAV file.
 */
export const audioBufferToWav = (buffer: AudioBuffer): Blob => {
    const numOfChan = buffer.numberOfChannels;
    const sampleRate = buffer.sampleRate;
    const format = 1; // PCM
    const bitDepth = 16;
    const byteRate = sampleRate * numOfChan * (bitDepth / 8);
    const blockAlign = numOfChan * (bitDepth / 8);

    const dataSize = buffer.length * numOfChan * (bitDepth / 8);
    const fileSize = 44 + dataSize;

    const arrayBuffer = new ArrayBuffer(fileSize);
    const view = new DataView(arrayBuffer);

    let offset = 0;

    // RIFF header
    writeString(view, offset, 'RIFF'); offset += 4;
    view.setUint32(offset, fileSize - 8, true); offset += 4;
    writeString(view, offset, 'WAVE'); offset += 4;

    // fmt chunk
    writeString(view, offset, 'fmt '); offset += 4;
    view.setUint32(offset, 16, true); offset += 4; // chunk size
    view.setUint16(offset, format, true); offset += 2;
    view.setUint16(offset, numOfChan, true); offset += 2;
    view.setUint32(offset, sampleRate, true); offset += 4;
    view.setUint32(offset, byteRate, true); offset += 4;
    view.setUint16(offset, blockAlign, true); offset += 2;
    view.setUint16(offset, bitDepth, true); offset += 2;

    // data chunk
    writeString(view, offset, 'data'); offset += 4;
    view.setUint32(offset, dataSize, true); offset += 4;

    // Write PCM data
    floatTo16BitPCM(view, offset, buffer.getChannelData(0));

    return new Blob([view], { type: 'audio/wav' });
};

/**
 * Converts a mono AudioBuffer to an MP3 file Blob using lamejs.
 * @param buffer The AudioBuffer to encode.
 * @param kbps Target MP3 bitrate in kbps (default: 128).
 * @returns A Blob representing the MP3 file.
 */
export const audioBufferToMp3 = (buffer: AudioBuffer, kbps = 128): Blob => {
    const channels = 1;
    const sampleRate = buffer.sampleRate;
    const channelData = buffer.getChannelData(0);
    const samples = new Int16Array(channelData.length);

    for (let i = 0; i < channelData.length; i++) {
        const s = Math.max(-1, Math.min(1, channelData[i]));
        samples[i] = s < 0 ? s * 0x8000 : s * 0x7FFF;
    }

    const encoder = new Mp3Encoder(channels, sampleRate, kbps);
    const sampleBlockSize = 1152;
    const mp3Chunks: BlobPart[] = [];

    for (let i = 0; i < samples.length; i += sampleBlockSize) {
        const chunk = samples.subarray(i, i + sampleBlockSize);
        const mp3Buf = encoder.encodeBuffer(chunk);
        if (mp3Buf.length > 0) {
            mp3Chunks.push(new Uint8Array(mp3Buf));
        }
    }

    const endBuf = encoder.flush();
    if (endBuf.length > 0) {
        mp3Chunks.push(new Uint8Array(endBuf));
    }

    return new Blob(mp3Chunks, { type: 'audio/mpeg' });
};