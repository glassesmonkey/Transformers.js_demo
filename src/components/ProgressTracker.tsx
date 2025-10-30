'use client'

import React from 'react'
import { Clock, Zap, FileText, Loader2 } from 'lucide-react'
import { Progress } from '@/components/ui/progress'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TranscriptionProgress } from '@/lib/transcriptionEngine'
import { AudioProcessor } from '@/lib/audioProcessor'

interface ProgressTrackerProps {
  progress: TranscriptionProgress
  isActive: boolean
  audioFileName?: string
  audioDuration?: number
}

export function ProgressTracker({
  progress,
  isActive,
  audioFileName = '音频文件',
  audioDuration
}: ProgressTrackerProps) {
  const progressPercentage = (progress.currentChunk / progress.totalChunks) * 100

  const formatTime = (seconds: number) => {
    if (seconds < 60) {
      return `${Math.round(seconds)}秒`
    } else if (seconds < 3600) {
      const minutes = Math.floor(seconds / 60)
      const remainingSeconds = Math.round(seconds % 60)
      return `${minutes}分${remainingSeconds}秒`
    } else {
      const hours = Math.floor(seconds / 3600)
      const minutes = Math.floor((seconds % 3600) / 60)
      return `${hours}小时${minutes}分钟`
    }
  }

  const getSpeedColor = (speed: number) => {
    if (speed > 1) return 'text-green-500'
    if (speed > 0.5) return 'text-yellow-500'
    return 'text-red-500'
  }

  const getSpeedIcon = (speed: number) => {
    if (speed > 1) return <Zap className="h-4 w-4" />
    return <Clock className="h-4 w-4" />
  }

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          {isActive ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" />
              <span>正在转录</span>
            </>
          ) : (
            <>
              <FileText className="h-5 w-5" />
              <span>转录完成</span>
            </>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* 文件信息 */}
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">文件：</span>
          <span className="font-medium truncate ml-2">{audioFileName}</span>
        </div>

        {audioDuration && (
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">总时长：</span>
            <span className="font-medium">{AudioProcessor.formatTime(audioDuration)}</span>
          </div>
        )}

        {/* 主要进度条 */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span className="text-muted-foreground">处理进度</span>
            <span className="font-medium">
              {progress.currentChunk} / {progress.totalChunks} 块
            </span>
          </div>
          <Progress value={progressPercentage} className="w-full h-2" />
          <div className="text-center text-sm text-muted-foreground">
            {Math.round(progressPercentage)}% 完成
          </div>
        </div>

        {/* 详细信息 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* 当前处理块 */}
          <div className="space-y-2">
            <div className="flex items-center space-x-2 text-sm">
              <FileText className="h-4 w-4 text-muted-foreground" />
              <span className="text-muted-foreground">当前块内容：</span>
            </div>
            <div className="p-3 bg-muted rounded-md text-sm">
              <p className="line-clamp-3 italic text-muted-foreground">
                {progress.currentChunkText || '准备中...'}
              </p>
            </div>
          </div>

          {/* 处理速度和预估时间 */}
          <div className="space-y-3">
            {progress.estimatedTimeRemaining > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">预计剩余时间：</span>
                <span className="font-medium">
                  {formatTime(progress.estimatedTimeRemaining)}
                </span>
              </div>
            )}

            {progress.processingSpeed > 0 && (
              <div className="flex items-center justify-between text-sm">
                <span className="text-muted-foreground">处理速度：</span>
                <div className={`flex items-center space-x-1 ${getSpeedColor(progress.processingSpeed)}`}>
                  {getSpeedIcon(progress.processingSpeed)}
                  <span className="font-medium">
                    {progress.processingSpeed.toFixed(2)}x
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* 状态指示器 */}
        <div className="flex items-center justify-center space-x-2 text-sm">
          <div className={`w-2 h-2 rounded-full ${isActive ? 'bg-blue-500 animate-pulse' : 'bg-green-500'}`} />
          <span className={isActive ? 'text-blue-500' : 'text-green-500'}>
            {isActive ? '正在处理中...' : '处理完成'}
          </span>
        </div>

        {/* 贴士 */}
        {isActive && progress.estimatedTimeRemaining > 30 && (
          <div className="p-3 bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-md">
            <p className="text-sm text-blue-700 dark:text-blue-300">
              💡 转录过程可能需要一些时间，您可以在新标签页中继续其他工作。完成后会自动显示结果。
            </p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}