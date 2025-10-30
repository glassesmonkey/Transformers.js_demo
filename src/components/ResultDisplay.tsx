'use client'

import React, { useState } from 'react'
import { Copy, Download, Edit3, Save, X, Clock, Brain, FileText, ChevronDown, ChevronUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { TranscriptionResult } from '@/lib/transcriptionEngine'
import { AudioProcessor } from '@/lib/audioProcessor'
import { cn } from '@/lib/cn'

interface ResultDisplayProps {
  result: TranscriptionResult | null
  isProcessing: boolean
  onReset?: () => void
}

export function ResultDisplay({ result, isProcessing, onReset }: ResultDisplayProps) {
  const [isEditing, setIsEditing] = useState(false)
  const [editedText, setEditedText] = useState('')
  const [expandedChunks, setExpandedChunks] = useState<Set<number>>(new Set())

  if (!result && !isProcessing) {
    return null
  }

  if (isProcessing) {
    return (
      <Card className="w-full max-w-4xl mx-auto">
        <CardContent className="p-6">
          <div className="flex items-center justify-center space-x-3 py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
            <span className="text-lg text-muted-foreground">正在转录音频...</span>
          </div>
        </CardContent>
      </Card>
    )
  }

  if (!result) {
    return null
  }

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(result.text)
      // 这里可以添加成功提示
    } catch (error) {
      console.error('复制失败:', error)
    }
  }

  const handleDownload = () => {
    const blob = new Blob([result.text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `transcription_${new Date().getTime()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const handleDownloadWithTimestamps = () => {
    let content = '音频转录结果\n'
    content += '=' + '='.repeat(50) + '\n\n'
    content += `模型: ${result.modelUsed}\n`
    content += `处理时间: ${AudioProcessor.formatTime(result.processingTime)}\n`
    content += `生成时间: ${new Date().toLocaleString()}\n\n`
    content += '=' + '='.repeat(50) + '\n\n'

    if (result.chunks && result.chunks.length > 0) {
      content += '带时间戳的转录内容:\n'
      content += '-'.repeat(50) + '\n\n'

      result.chunks.forEach((chunk, index) => {
        content += `[${AudioProcessor.formatTime(chunk.startTime)} - ${AudioProcessor.formatTime(chunk.endTime)}]\n`
        content += `${chunk.text}\n\n`
      })
    }

    content += '\n' + '=' + '='.repeat(50) + '\n\n'
    content += '完整转录文本:\n'
    content += '-'.repeat(50) + '\n\n'
    content += result.text

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `transcription_detailed_${new Date().getTime()}.txt`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  const startEditing = () => {
    setEditedText(result.text)
    setIsEditing(true)
  }

  const saveEdit = () => {
    // 这里可以添加保存逻辑，比如调用 onResultUpdate
    setIsEditing(false)
  }

  const cancelEdit = () => {
    setEditedText('')
    setIsEditing(false)
  }

  const toggleChunkExpanded = (index: number) => {
    const newExpanded = new Set(expandedChunks)
    if (newExpanded.has(index)) {
      newExpanded.delete(index)
    } else {
      newExpanded.add(index)
    }
    setExpandedChunks(newExpanded)
  }

  const wordCount = result.text.split(/\s+/).filter(word => word.length > 0).length
  const characterCount = result.text.length

  return (
    <div className="w-full max-w-4xl mx-auto space-y-6">
      {/* 统计信息卡片 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <FileText className="h-5 w-5" />
              <span>转录结果</span>
            </div>
            {onReset && (
              <Button variant="outline" onClick={onReset}>
                重新开始
              </Button>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{wordCount}</div>
              <div className="text-sm text-muted-foreground">单词数</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">{characterCount}</div>
              <div className="text-sm text-muted-foreground">字符数</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {result.chunks?.length || 0}
              </div>
              <div className="text-sm text-muted-foreground">音频段</div>
            </div>
            <div className="text-center p-3 bg-muted rounded-lg">
              <div className="text-2xl font-bold text-primary">
                {AudioProcessor.formatTime(result.processingTime)}
              </div>
              <div className="text-sm text-muted-foreground">处理时间</div>
            </div>
          </div>

          {/* 操作按钮 */}
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={handleCopy}>
              <Copy className="h-4 w-4 mr-2" />
              复制文本
            </Button>
            <Button variant="outline" onClick={handleDownload}>
              <Download className="h-4 w-4 mr-2" />
              下载文本
            </Button>
            <Button variant="outline" onClick={handleDownloadWithTimestamps}>
              <Download className="h-4 w-4 mr-2" />
              下载详细版
            </Button>
            {!isEditing && (
              <Button variant="outline" onClick={startEditing}>
                <Edit3 className="h-4 w-4 mr-2" />
                编辑文本
              </Button>
            )}
          </div>
        </CardContent>
      </Card>

      {/* 转录文本 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center justify-between">
            <span>转录文本</span>
            {isEditing && (
              <div className="flex space-x-2">
                <Button size="sm" onClick={saveEdit}>
                  <Save className="h-4 w-4 mr-2" />
                  保存
                </Button>
                <Button size="sm" variant="outline" onClick={cancelEdit}>
                  <X className="h-4 w-4 mr-2" />
                  取消
                </Button>
              </div>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isEditing ? (
            <textarea
              value={editedText}
              onChange={(e) => setEditedText(e.target.value)}
              className="w-full h-96 p-4 border border-border rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              placeholder="编辑转录文本..."
            />
          ) : (
            <div className="max-h-96 overflow-y-auto p-4 bg-muted rounded-md">
              <p className="whitespace-pre-wrap text-sm leading-relaxed">
                {result.text || '转录结果为空'}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* 带时间戳的音频段 */}
      {result.chunks && result.chunks.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <Clock className="h-5 w-5" />
              <span>时间戳分段</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 max-h-96 overflow-y-auto">
              {result.chunks.map((chunk, index) => (
                <div
                  key={index}
                  className="p-3 border border-border rounded-lg hover:bg-muted/50 transition-colors"
                >
                  <div
                    className="flex items-center justify-between cursor-pointer"
                    onClick={() => toggleChunkExpanded(index)}
                  >
                    <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                      <Clock className="h-4 w-4" />
                      <span>
                        {AudioProcessor.formatTime(chunk.startTime)} - {AudioProcessor.formatTime(chunk.endTime)}
                      </span>
                      <span className="text-xs bg-primary/10 text-primary px-2 py-1 rounded">
                        {Math.round(chunk.endTime - chunk.startTime)}s
                      </span>
                    </div>
                    {expandedChunks.has(index) ? (
                      <ChevronUp className="h-4 w-4 text-muted-foreground" />
                    ) : (
                      <ChevronDown className="h-4 w-4 text-muted-foreground" />
                    )}
                  </div>
                  {expandedChunks.has(index) && (
                    <div className="mt-2 text-sm">
                      <p className="leading-relaxed">{chunk.text}</p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* 模型信息 */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Brain className="h-5 w-5" />
            <span>处理信息</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">使用模型:</span>
              <span className="font-medium">{result.modelUsed}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">处理时长:</span>
              <span className="font-medium">{AudioProcessor.formatTime(result.processingTime)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">生成时间:</span>
              <span className="font-medium">{new Date().toLocaleString()}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">处理速度:</span>
              <span className="font-medium">
                {result.chunks && result.chunks.length > 0
                  ? `${(result.chunks.reduce((acc, chunk) => acc + (chunk.endTime - chunk.startTime), 0) / result.processingTime).toFixed(2)}x`
                  : 'N/A'
                }
              </span>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}