export interface AudioChunk {
  data: Float32Array
  startTime: number
  endTime: number
  index: number
}

export interface ProcessedAudio {
  chunks: AudioChunk[]
  duration: number
  sampleRate: number
  originalSampleRate: number
}

export class AudioProcessor {
  /**
   * 将音频文件转换为 Float32Array 格式
   */
  static async processAudioFile(file: File): Promise<ProcessedAudio> {
    try {
      // 创建音频上下文
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()

      // 读取文件为 ArrayBuffer
      const arrayBuffer = await file.arrayBuffer()

      // 解码音频数据
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)

      // 重采样到 16kHz（Whisper 的标准采样率）
      const processedBuffer = await this.resample(audioBuffer, 16000)

      // 转换为单声道
      const monoBuffer = this.toMono(processedBuffer)

      // 分块处理
      const chunks = this.createChunks(monoBuffer, 16000)

      return {
        chunks,
        duration: audioBuffer.duration,
        sampleRate: 16000,
        originalSampleRate: audioBuffer.sampleRate
      }
    } catch (error) {
      console.error('音频处理失败:', error)
      throw new Error(`音频处理失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 重采样音频到目标采样率
   */
  static async resample(audioBuffer: AudioBuffer, targetSampleRate: number): Promise<AudioBuffer> {
    if (audioBuffer.sampleRate === targetSampleRate) {
      return audioBuffer
    }

    // 创建离线音频上下文进行重采样
    const offlineContext = new OfflineAudioContext(
      audioBuffer.numberOfChannels,
      Math.floor(audioBuffer.length * targetSampleRate / audioBuffer.sampleRate),
      targetSampleRate
    )

    // 创建源节点
    const source = offlineContext.createBufferSource()
    source.buffer = audioBuffer

    // 连接到输出
    source.connect(offlineContext.destination)
    source.start()

    // 渲染音频
    return await offlineContext.startRendering()
  }

  /**
   * 将多声道音频转换为单声道
   */
  static toMono(audioBuffer: AudioBuffer): Float32Array {
    const numberOfChannels = audioBuffer.numberOfChannels
    const length = audioBuffer.length

    if (numberOfChannels === 1) {
      return audioBuffer.getChannelData(0)
    }

    // 多声道混合为单声道
    const monoData = new Float32Array(length)

    for (let i = 0; i < length; i++) {
      let sum = 0
      for (let channel = 0; channel < numberOfChannels; channel++) {
        sum += audioBuffer.getChannelData(channel)[i]
      }
      monoData[i] = sum / numberOfChannels
    }

    return monoData
  }

  /**
   * 将音频数据分块，支持重叠
   */
  static createChunks(
    audioData: Float32Array,
    sampleRate: number,
    chunkDuration: number = 30,
    overlapDuration: number = 5
  ): AudioChunk[] {
    const chunkSamples = chunkDuration * sampleRate
    const overlapSamples = overlapDuration * sampleRate
    const stepSamples = chunkSamples - overlapSamples

    const chunks: AudioChunk[] = []

    for (let start = 0; start < audioData.length; start += stepSamples) {
      const end = Math.min(start + chunkSamples, audioData.length)

      if (end - start < overlapSamples) {
        // 最后一块如果太小就跳过
        break
      }

      const chunkData = audioData.slice(start, end)

      chunks.push({
        data: chunkData,
        startTime: start / sampleRate,
        endTime: end / sampleRate,
        index: chunks.length
      })

      if (end >= audioData.length) {
        break
      }
    }

    return chunks
  }

  /**
   * 合并转录结果，处理重叠部分
   */
  static mergeTranscriptionResults(
    results: Array<{
      text: string
      chunks?: Array<{ timestamp: [number, number]; text: string }>
    }>,
    overlapDuration: number = 5
  ): string {
    if (results.length === 0) {
      return ''
    }

    if (results.length === 1) {
      return results[0].text
    }

    let mergedText = results[0].text

    for (let i = 1; i < results.length; i++) {
      const currentResult = results[i]
      const previousResult = results[i - 1]

      // 尝试智能合并，避免重复
      mergedText = this.smartMerge(mergedText, currentResult.text, overlapDuration)
    }

    return mergedText
  }

  /**
   * 智能合并两个文本，处理重叠部分
   */
  private static smartMerge(
    previousText: string,
    currentText: string,
    overlapDuration: number
  ): string {
    // 简单的合并策略：寻找最佳重叠点
    const words1 = previousText.split(' ')
    const words2 = currentText.split(' ')

    let bestOverlap = 0
    let bestMatch = -1

    // 寻找最长的公共子序列
    for (let i = Math.max(0, words1.length - 20); i < words1.length; i++) {
      for (let j = 0; j < Math.min(20, words2.length); j++) {
        let overlap = 0
        while (
          i + overlap < words1.length &&
          j + overlap < words2.length &&
          words1[i + overlap].toLowerCase() === words2[j + overlap].toLowerCase()
        ) {
          overlap++
        }

        if (overlap > bestOverlap && overlap >= 3) {
          bestOverlap = overlap
          bestMatch = j
        }
      }
    }

    if (bestMatch > 0) {
      // 找到了重叠，合并文本
      const overlappingWords = words2.slice(bestMatch, bestMatch + bestOverlap)
      const remainingWords = words2.slice(bestMatch + bestOverlap)
      return previousText + ' ' + remainingWords.join(' ')
    } else {
      // 没有找到明显的重叠，直接添加
      return previousText + ' ' + currentText
    }
  }

  /**
   * 计算音频文件的预估处理时间
   */
  static estimateProcessingTime(
    duration: number,
    modelParameters: string
  ): number {
    // 基于模型参数和处理时长的简单估算
    const params = parseInt(modelParameters.replace('M', ''))
    const baseRatio = params / 74 // 基于whisper-base的基准

    // 基准比例：1秒音频大约需要2-10秒处理时间（取决于模型大小）
    const processingRatio = baseRatio * 3

    return duration * processingRatio
  }

  /**
   * 格式化时间显示
   */
  static formatTime(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = Math.floor(seconds % 60)

    if (hours > 0) {
      return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
    } else {
      return `${minutes}:${secs.toString().padStart(2, '0')}`
    }
  }

  /**
   * 验证音频文件
   */
  static validateAudioFile(file: File): { valid: boolean; error?: string } {
    const supportedTypes = [
      'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/wave', 'audio/m4a', 'audio/x-m4a',
      'audio/mp4', 'audio/flac', 'audio/ogg', 'audio/webm', 'audio/x-matroska'
    ]

    // 检查 MIME 类型或文件扩展名
    const isSupportedByMime = supportedTypes.includes(file.type)
    const fileName = file.name.toLowerCase()
    const supportedExtensions = ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'webm']
    const hasSupportedExtension = supportedExtensions.some(ext =>
      fileName.endsWith(`.${ext}`)
    )

    if (!isSupportedByMime && !hasSupportedExtension) {
      return {
        valid: false,
        error: `不支持的文件格式: ${file.type}。支持的格式: MP3, WAV, M4A, FLAC, OGG, WebM`
      }
    }

    const maxSize = 100 * 1024 * 1024 // 100MB
    if (file.size > maxSize) {
      return {
        valid: false,
        error: `文件太大: ${(file.size / 1024 / 1024).toFixed(1)}MB。最大支持: 100MB`
      }
    }

    return { valid: true }
  }
}