'use client'

import React, { useCallback, useState } from 'react'
import { Upload, FileAudio, X, CheckCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { cn } from '@/lib/cn'
import { SUPPORTED_AUDIO_FORMATS, MAX_FILE_SIZE } from '@/utils/modelConfig'

interface AudioFile {
  file: File
  url: string
  duration?: number
  sampleRate?: number
}

interface AudioUploaderProps {
  onFileSelect: (audioFile: AudioFile) => void
  isProcessing?: boolean
}

export function AudioUploader({ onFileSelect, isProcessing = false }: AudioUploaderProps) {
  const [isDragActive, setIsDragActive] = useState(false)
  const [selectedFile, setSelectedFile] = useState<AudioFile | null>(null)
  const [error, setError] = useState<string>('')

  const validateFile = (file: File): string | null => {
    // 检查 MIME 类型
    const isSupportedByMime = SUPPORTED_AUDIO_FORMATS.includes(file.type)

    // 如果 MIME 类型不支持，尝试通过文件扩展名判断
    const fileName = file.name.toLowerCase()
    const supportedExtensions = ['mp3', 'wav', 'm4a', 'flac', 'ogg', 'webm']
    const hasSupportedExtension = supportedExtensions.some(ext =>
      fileName.endsWith(`.${ext}`)
    )

    // 调试日志
    console.log('文件信息:', {
      name: file.name,
      type: file.type,
      size: file.size,
      isSupportedByMime,
      hasSupportedExtension
    })

    if (!isSupportedByMime && !hasSupportedExtension) {
      const formats = [...new Set(SUPPORTED_AUDIO_FORMATS.map(f => f.split('/')[1]))].join(', ')
      console.log('不支持的格式:', { type: file.type, supportedFormats: SUPPORTED_AUDIO_FORMATS })
      return `不支持的文件格式。支持的格式：${formats}`
    }

    if (file.size > MAX_FILE_SIZE) {
      return `文件太大。最大支持 ${Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB`
    }

    return null
  }

  const processFile = async (file: File) => {
    const validationError = validateFile(file)
    if (validationError) {
      setError(validationError)
      return
    }

    setError('')

    try {
      const url = URL.createObjectURL(file)
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
      const arrayBuffer = await file.arrayBuffer()
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)

      const audioFile: AudioFile = {
        file,
        url,
        duration: audioBuffer.duration,
        sampleRate: audioBuffer.sampleRate
      }

      setSelectedFile(audioFile)
      onFileSelect(audioFile)
    } catch (error) {
      setError('音频文件解析失败，请尝试其他文件')
      console.error('Audio processing error:', error)
    }
  }

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragActive(false)

    if (isProcessing) return

    const files = Array.from(e.dataTransfer.files)
    const audioFile = files.find(file => SUPPORTED_AUDIO_FORMATS.includes(file.type))

    if (audioFile) {
      processFile(audioFile)
    } else {
      setError('请拖拽有效的音频文件')
    }
  }, [isProcessing, onFileSelect])

  const handleDragOver = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    if (!isProcessing) {
      setIsDragActive(true)
    }
  }, [isProcessing])

  const handleDragLeave = useCallback((e: React.DragEvent) => {
    e.preventDefault()
    setIsDragActive(false)
  }, [])

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files[0]) {
      processFile(files[0])
    }
  }, [onFileSelect])

  const removeFile = () => {
    if (selectedFile) {
      URL.revokeObjectURL(selectedFile.url)
      setSelectedFile(null)
      setError('')
    }
  }

  const formatDuration = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = Math.floor(seconds % 60)
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const formatFileSize = (bytes: number) => {
    const mb = bytes / 1024 / 1024
    return `${mb.toFixed(1)}MB`
  }

  return (
    <div className="w-full max-w-2xl mx-auto">
      <Card>
        <CardContent className="p-6">
          {!selectedFile ? (
            <div
              className={cn(
                "border-2 border-dashed rounded-lg p-8 text-center transition-colors",
                isDragActive && "drag-active",
                isProcessing && "opacity-50 pointer-events-none"
              )}
              onDrop={handleDrop}
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
            >
              <div className="flex flex-col items-center space-y-4">
                <div className="p-4 bg-primary/10 rounded-full">
                  <Upload className="h-8 w-8 text-primary" />
                </div>

                <div>
                  <h3 className="text-lg font-semibold mb-2">
                    {isDragActive ? '释放文件以上传' : '拖拽音频文件到此处'}
                  </h3>
                  <p className="text-muted-foreground mb-4">
                    或者点击下方按钮选择文件
                  </p>
                </div>

                <div>
                  <input
                    type="file"
                    id="audio-input"
                    accept="audio/*,.mp3,.wav,.m4a,.flac,.ogg,.webm"
                    onChange={handleFileInput}
                    className="hidden"
                    disabled={isProcessing}
                  />
                  <Button asChild>
                    <label htmlFor="audio-input" className="cursor-pointer">
                      <FileAudio className="w-4 h-4 mr-2" />
                      选择音频文件
                    </label>
                  </Button>
                </div>

                <div className="text-sm text-muted-foreground">
                  <p>支持格式：MP3, WAV, M4A, FLAC, OGG, WebM</p>
                  <p>最大文件大小：{Math.round(MAX_FILE_SIZE / 1024 / 1024)}MB</p>
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-primary/10 rounded">
                    <CheckCircle className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <h4 className="font-medium">{selectedFile.file.name}</h4>
                    <div className="text-sm text-muted-foreground space-x-4">
                      <span>大小：{formatFileSize(selectedFile.file.size)}</span>
                      {selectedFile.duration && (
                        <span>时长：{formatDuration(selectedFile.duration)}</span>
                      )}
                      {selectedFile.sampleRate && (
                        <span>采样率：{selectedFile.sampleRate}Hz</span>
                      )}
                    </div>
                  </div>
                </div>

                {!isProcessing && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={removeFile}
                    className="text-muted-foreground hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                )}
              </div>

              {/* 音频预览 */}
              <audio
                controls
                src={selectedFile.url}
                className={cn("w-full", isProcessing && "opacity-50 pointer-events-none")}
              />
            </div>
          )}

          {error && (
            <div className="mt-4 p-3 bg-destructive/10 border border-destructive/20 rounded-md">
              <p className="text-sm text-destructive">{error}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}