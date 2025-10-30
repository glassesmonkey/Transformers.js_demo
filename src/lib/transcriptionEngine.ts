import { pipeline } from '@huggingface/transformers'
import { AudioChunk, AudioProcessor } from './audioProcessor'
import { ModelConfig } from '@/utils/modelConfig'

export interface TranscriptionProgress {
  currentChunk: number
  totalChunks: number
  currentChunkText: string
  estimatedTimeRemaining: number
  processingSpeed: number
}

export interface TranscriptionResult {
  text: string
  chunks: Array<{
    startTime: number
    endTime: number
    text: string
  }>
  processingTime: number
  modelUsed: string
}

export class TranscriptionEngine {
  private model: any = null
  private currentModelId: string | null = null
  private abortController: AbortController | null = null

  /**
   * 加载指定的模型
   */
  async loadModel(
    modelConfig: ModelConfig,
    onProgress?: (progress: number) => void
  ): Promise<void> {
    if (this.currentModelId === modelConfig.modelId && this.model) {
      return // 模型已加载
    }

    try {
      this.model = await pipeline(
        'automatic-speech-recognition',
        modelConfig.modelId,
        {
          progress_callback: onProgress ? (progressInfo: any) => {
            const progress = progressInfo.progress || progressInfo.fileProgress || 0
            onProgress(progress * 100)
          } : undefined,
          device: 'webgpu' in navigator ? 'webgpu' : 'wasm', // 优先使用 WebGPU
          dtype: 'q4' // 使用量化模型以提高性能
        }
      )
      this.currentModelId = modelConfig.modelId
    } catch (error) {
      console.error('模型加载失败:', error)
      throw new Error(`模型加载失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 转录单个音频块
   */
  private async transcribeChunk(
    chunk: AudioChunk,
    signal: AbortSignal
  ): Promise<{ text: string; chunks?: Array<{ timestamp: [number, number]; text: string }> }> {
    if (!this.model) {
      throw new Error('模型未加载')
    }

    try {
      const result = await this.model(chunk.data, {
        return_timestamps: true,
        chunk_length_s: 30,
        stride_length_s: 5,
        signal
      })

      return result
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('转录已取消')
      }
      console.error('音频块转录失败:', error)
      throw new Error(`音频块转录失败: ${error instanceof Error ? error.message : '未知错误'}`)
    }
  }

  /**
   * 转录完整音频
   */
  async transcribe(
    audioFile: File,
    onProgress?: (progress: TranscriptionProgress) => void,
    signal?: AbortSignal
  ): Promise<TranscriptionResult> {
    if (!this.model) {
      throw new Error('模型未加载')
    }

    const startTime = Date.now()
    this.abortController = new AbortController()
    const finalSignal = signal || this.abortController.signal

    try {
      // 处理音频文件
      const processedAudio = await AudioProcessor.processAudioFile(audioFile)

      if (onProgress) {
        onProgress({
          currentChunk: 0,
          totalChunks: processedAudio.chunks.length,
          currentChunkText: '正在处理音频...',
          estimatedTimeRemaining: 0,
          processingSpeed: 0
        })
      }

      // 转录每个音频块
      const results: Array<{ text: string; chunks?: Array<{ timestamp: [number, number]; text: string }> }> = []
      const chunkResults: Array<{ startTime: number; endTime: number; text: string }> = []

      for (let i = 0; i < processedAudio.chunks.length; i++) {
        const chunk = processedAudio.chunks[i]

        // 检查是否已取消
        if (finalSignal.aborted) {
          throw new Error('转录已取消')
        }

        try {
          const result = await this.transcribeChunk(chunk, finalSignal)
          results.push(result)

          // 提取带时间戳的块
          if (result.chunks) {
            for (const chunkResult of result.chunks) {
              chunkResults.push({
                startTime: chunk.startTime + chunkResult.timestamp[0],
                endTime: Math.min(chunk.startTime + chunkResult.timestamp[1], chunk.endTime),
                text: chunkResult.text
              })
            }
          } else {
            // 如果没有时间戳，使用整个块的时间
            chunkResults.push({
              startTime: chunk.startTime,
              endTime: chunk.endTime,
              text: result.text
            })
          }

          // 更新进度
          if (onProgress) {
            const elapsed = (Date.now() - startTime) / 1000
            const avgTimePerChunk = elapsed / (i + 1)
            const remainingChunks = processedAudio.chunks.length - i - 1
            const estimatedTimeRemaining = remainingChunks * avgTimePerChunk

            onProgress({
              currentChunk: i + 1,
              totalChunks: processedAudio.chunks.length,
              currentChunkText: result.text.substring(0, 100) + (result.text.length > 100 ? '...' : ''),
              estimatedTimeRemaining,
              processingSpeed: chunk.endTime / elapsed // 处理速度倍数
            })
          }
        } catch (error) {
          console.error(`音频块 ${i + 1} 转录失败:`, error)
          // 继续处理其他块，不中断整个过程
          continue
        }
      }

      // 合并结果
      const mergedText = AudioProcessor.mergeTranscriptionResults(results)

      const processingTime = (Date.now() - startTime) / 1000

      return {
        text: mergedText,
        chunks: chunkResults,
        processingTime,
        modelUsed: this.currentModelId || 'unknown'
      }
    } finally {
      this.abortController = null
    }
  }

  /**
   * 取消当前的转录任务
   */
  cancelTranscription(): void {
    if (this.abortController) {
      this.abortController.abort()
      this.abortController = null
    }
  }

  /**
   * 检查模型是否已加载
   */
  isModelLoaded(): boolean {
    return this.model !== null
  }

  /**
   * 获取当前模型ID
   */
  getCurrentModelId(): string | null {
    return this.currentModelId
  }

  /**
   * 清理资源
   */
  dispose(): void {
    this.cancelTranscription()
    this.model = null
    this.currentModelId = null
  }

  /**
   * 获取模型信息
   */
  getModelInfo(): { modelId: string | null; isLoaded: boolean } {
    return {
      modelId: this.currentModelId,
      isLoaded: this.isModelLoaded()
    }
  }

  /**
   * 流式转录（用于实时显示）
   */
  async transcribeWithStreaming(
    audioFile: File,
    onChunk: (chunk: { text: string; startTime: number; endTime: number }) => void,
    onProgress?: (progress: TranscriptionProgress) => void,
    signal?: AbortSignal
  ): Promise<TranscriptionResult> {
    if (!this.model) {
      throw new Error('模型未加载')
    }

    const startTime = Date.now()
    this.abortController = new AbortController()
    const finalSignal = signal || this.abortController.signal

    try {
      // 处理音频文件
      const processedAudio = await AudioProcessor.processAudioFile(audioFile)

      const allResults: Array<{ text: string; chunks?: Array<{ timestamp: [number, number]; text: string }> }> = []

      for (let i = 0; i < processedAudio.chunks.length; i++) {
        const chunk = processedAudio.chunks[i]

        if (finalSignal.aborted) {
          throw new Error('转录已取消')
        }

        try {
          const result = await this.transcribeChunk(chunk, finalSignal)
          allResults.push(result)

          // 流式返回结果
          if (result.chunks) {
            for (const chunkResult of result.chunks) {
              onChunk({
                text: chunkResult.text,
                startTime: chunk.startTime + chunkResult.timestamp[0],
                endTime: Math.min(chunk.startTime + chunkResult.timestamp[1], chunk.endTime)
              })
            }
          } else {
            onChunk({
              text: result.text,
              startTime: chunk.startTime,
              endTime: chunk.endTime
            })
          }

          // 更新进度
          if (onProgress) {
            const elapsed = (Date.now() - startTime) / 1000
            const avgTimePerChunk = elapsed / (i + 1)
            const remainingChunks = processedAudio.chunks.length - i - 1
            const estimatedTimeRemaining = remainingChunks * avgTimePerChunk

            onProgress({
              currentChunk: i + 1,
              totalChunks: processedAudio.chunks.length,
              currentChunkText: result.text.substring(0, 100) + (result.text.length > 100 ? '...' : ''),
              estimatedTimeRemaining,
              processingSpeed: chunk.endTime / elapsed
            })
          }
        } catch (error) {
          console.error(`音频块 ${i + 1} 转录失败:`, error)
          continue
        }
      }

      const mergedText = AudioProcessor.mergeTranscriptionResults(allResults)
      const processingTime = (Date.now() - startTime) / 1000

      // 构建最终的块列表
      const finalChunks: Array<{ startTime: number; endTime: number; text: string }> = []
      let currentTime = 0

      allResults.forEach((result, index) => {
        if (result.chunks) {
          result.chunks.forEach(chunkResult => {
            const chunkStartTime = (index * 25) + chunkResult.timestamp[0] // 25秒步长，考虑重叠
            const chunkEndTime = Math.min(
              (index * 25) + chunkResult.timestamp[1],
              (index + 1) * 30
            )

            finalChunks.push({
              startTime: chunkStartTime,
              endTime: chunkEndTime,
              text: chunkResult.text
            })
          })
        }
      })

      return {
        text: mergedText,
        chunks: finalChunks,
        processingTime,
        modelUsed: this.currentModelId || 'unknown'
      }
    } finally {
      this.abortController = null
    }
  }
}