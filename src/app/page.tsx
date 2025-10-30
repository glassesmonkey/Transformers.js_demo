'use client'

import React, { useState, useCallback, useEffect } from 'react'
import { Mic, Settings, Play, Square } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { AudioUploader } from '@/components/AudioUploader'
import { ModelSelector } from '@/components/ModelSelector'
import { ProgressTracker } from '@/components/ProgressTracker'
import { ResultDisplay } from '@/components/ResultDisplay'
import { TranscriptionEngine, TranscriptionProgress, TranscriptionResult } from '@/lib/transcriptionEngine'
import { DEFAULT_MODEL, ModelConfig, AudioFile } from '@/utils/modelConfig'

export default function Home() {
  const [selectedModel, setSelectedModel] = useState<ModelConfig>(DEFAULT_MODEL)
  const [audioFile, setAudioFile] = useState<AudioFile | null>(null)
  const [isModelLoading, setIsModelLoading] = useState(false)
  const [modelLoadingProgress, setModelLoadingProgress] = useState(0)
  const [isTranscribing, setIsTranscribing] = useState(false)
  const [transcriptionProgress, setTranscriptionProgress] = useState<TranscriptionProgress>({
    currentChunk: 0,
    totalChunks: 0,
    currentChunkText: '',
    estimatedTimeRemaining: 0,
    processingSpeed: 0
  })
  const [transcriptionResult, setTranscriptionResult] = useState<TranscriptionResult | null>(null)
  const [error, setError] = useState<string>('')
  const [transcriptionEngine] = useState(() => new TranscriptionEngine())

  // 组件卸载时清理资源
  useEffect(() => {
    return () => {
      transcriptionEngine.dispose()
    }
  }, [transcriptionEngine])

  // 预加载模型
  useEffect(() => {
    loadModel(selectedModel)
  }, [])

  const loadModel = async (model: ModelConfig) => {
    if (transcriptionEngine.getCurrentModelId() === model.modelId) {
      return // 模型已加载
    }

    setIsModelLoading(true)
    setModelLoadingProgress(0)
    setError('')

    try {
      await transcriptionEngine.loadModel(model, (progress) => {
        setModelLoadingProgress(progress)
      })
    } catch (error) {
      console.error('模型加载失败:', error)
      setError(`模型加载失败: ${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setIsModelLoading(false)
    }
  }

  const handleModelChange = async (model: ModelConfig) => {
    setSelectedModel(model)
    await loadModel(model)
  }

  const handleFileSelect = (file: AudioFile) => {
    setAudioFile(file)
    setTranscriptionResult(null)
    setError('')
  }

  const handleTranscriptionProgress = useCallback((progress: TranscriptionProgress) => {
    setTranscriptionProgress(progress)
  }, [])

  const startTranscription = async () => {
    if (!audioFile || !transcriptionEngine.isModelLoaded()) {
      return
    }

    setIsTranscribing(true)
    setError('')
    setTranscriptionResult(null)

    try {
      const result = await transcriptionEngine.transcribe(
        audioFile.file,
        handleTranscriptionProgress
      )
      setTranscriptionResult(result)
    } catch (error) {
      console.error('转录失败:', error)
      setError(`转录失败: ${error instanceof Error ? error.message : '未知错误'}`)
    } finally {
      setIsTranscribing(false)
    }
  }

  const cancelTranscription = () => {
    transcriptionEngine.cancelTranscription()
    setIsTranscribing(false)
  }

  const resetAll = () => {
    setAudioFile(null)
    setTranscriptionResult(null)
    setError('')
    setTranscriptionProgress({
      currentChunk: 0,
      totalChunks: 0,
      currentChunkText: '',
      estimatedTimeRemaining: 0,
      processingSpeed: 0
    })
  }

  const canStartTranscription = audioFile && transcriptionEngine.isModelLoaded() && !isTranscribing

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b bg-card">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="p-2 bg-primary/10 rounded-lg">
                <Mic className="h-6 w-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">语音转文字 Demo</h1>
                <p className="text-sm text-muted-foreground">
                  基于 Transformers.js 的前端语音识别解决方案
                </p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-sm text-muted-foreground">
                当前模型: <span className="font-medium">{selectedModel.name}</span>
              </div>
              <div className="w-2 h-2 rounded-full bg-green-500"></div>
              <span className="text-sm text-green-500">就绪</span>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <div className="space-y-8">
          {/* 错误提示 */}
          {error && (
            <div className="max-w-2xl mx-auto p-4 bg-destructive/10 border border-destructive/20 rounded-lg">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}

          {/* 步骤1: 模型选择 */}
          <section>
            <div className="text-center mb-6">
              <h2 className="text-xl font-semibold mb-2">步骤 1: 选择语音识别模型</h2>
              <p className="text-muted-foreground">
                选择适合您需求的模型。较大的模型提供更好的准确度，但需要更长的处理时间。
              </p>
            </div>
            <ModelSelector
              selectedModel={selectedModel}
              onModelChange={handleModelChange}
              isLoading={isModelLoading}
              loadingProgress={modelLoadingProgress}
              disabled={isTranscribing}
            />
          </section>

          {/* 步骤2: 音频上传 */}
          {!transcriptionResult && (
            <section>
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold mb-2">步骤 2: 上传音频文件</h2>
                <p className="text-muted-foreground">
                  支持多种音频格式，最大文件大小 100MB。系统会自动处理音频格式转换。
                </p>
              </div>
              <AudioUploader
                onFileSelect={handleFileSelect}
                isProcessing={isTranscribing}
              />
            </section>
          )}

          {/* 开始转录按钮 */}
          {audioFile && !transcriptionResult && (
            <section className="text-center">
              <div className="max-w-md mx-auto p-6 bg-card border rounded-lg">
                <h3 className="text-lg font-semibold mb-4">准备开始转录</h3>
                <div className="space-y-4">
                  <div className="text-sm text-muted-foreground">
                    <p>文件: {audioFile.file.name}</p>
                    <p>模型: {selectedModel.name}</p>
                    {audioFile.duration && (
                      <p>预计处理时间: 约 {Math.ceil(audioFile.duration * 2)} 秒</p>
                    )}
                  </div>
                  <div className="flex space-x-3">
                    <Button
                      size="lg"
                      onClick={startTranscription}
                      disabled={!canStartTranscription}
                      className="flex-1"
                    >
                      <Play className="h-4 w-4 mr-2" />
                      开始转录
                    </Button>
                    {isTranscribing && (
                      <Button
                        size="lg"
                        variant="destructive"
                        onClick={cancelTranscription}
                      >
                        <Square className="h-4 w-4 mr-2" />
                        取消
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* 转录进度 */}
          {isTranscribing && (
            <section>
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold mb-2">正在转录音频</h2>
                <p className="text-muted-foreground">
                  请耐心等待，处理时间取决于音频长度和模型复杂度。
                </p>
              </div>
              <ProgressTracker
                progress={transcriptionProgress}
                isActive={isTranscribing}
                audioFileName={audioFile?.file.name}
                audioDuration={audioFile?.duration}
              />
            </section>
          )}

          {/* 转录结果 */}
          {transcriptionResult && (
            <section>
              <div className="text-center mb-6">
                <h2 className="text-xl font-semibold mb-2">转录完成</h2>
                <p className="text-muted-foreground">
                  您的音频已成功转录。可以编辑、复制或下载结果。
                </p>
              </div>
              <ResultDisplay
                result={transcriptionResult}
                isProcessing={false}
                onReset={resetAll}
              />
            </section>
          )}

          {/* 功能说明 */}
          {!audioFile && !transcriptionResult && (
            <section className="max-w-4xl mx-auto">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="p-6 bg-card border rounded-lg text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Settings className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">智能模型选择</h3>
                  <p className="text-sm text-muted-foreground">
                    提供6种不同的Whisper模型，从快速到高精度，满足不同场景需求
                  </p>
                </div>

                <div className="p-6 bg-card border rounded-lg text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Mic className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">长音频支持</h3>
                  <p className="text-sm text-muted-foreground">
                    支持处理30分钟的长音频文件，自动分块并行处理，确保高效率
                  </p>
                </div>

                <div className="p-6 bg-card border rounded-lg text-center">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mx-auto mb-4">
                    <Play className="h-6 w-6 text-primary" />
                  </div>
                  <h3 className="font-semibold mb-2">实时进度跟踪</h3>
                  <p className="text-sm text-muted-foreground">
                    实时显示处理进度、预估剩余时间和当前转录内容
                  </p>
                </div>
              </div>
            </section>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t bg-card mt-16">
        <div className="container mx-auto px-4 py-6">
          <div className="text-center text-sm text-muted-foreground">
            <p>
              基于 Transformers.js 构建 | 支持在浏览器中直接运行语音识别模型
            </p>
            <p className="mt-2">
              支持格式: MP3, WAV, M4A, FLAC, OGG, WebM | 最大文件: 100MB
            </p>
          </div>
        </div>
      </footer>
    </div>
  )
}