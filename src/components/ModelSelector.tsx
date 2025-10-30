'use client'

import React, { useState } from 'react'
import { Brain, Clock, Zap, CheckCircle, Download, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Progress } from '@/components/ui/progress'
import { cn } from '@/lib/cn'
import { ASR_MODELS, ModelConfig } from '@/utils/modelConfig'

interface ModelSelectorProps {
  selectedModel: ModelConfig
  onModelChange: (model: ModelConfig) => void
  isLoading?: boolean
  loadingProgress?: number
  disabled?: boolean
}

export function ModelSelector({
  selectedModel,
  onModelChange,
  isLoading = false,
  loadingProgress = 0,
  disabled = false
}: ModelSelectorProps) {
  const [hoveredModel, setHoveredModel] = useState<string | null>(null)

  const getSpeedIcon = (speed: ModelConfig['speed']) => {
    switch (speed) {
      case 'Fast':
        return <Zap className="h-4 w-4 text-green-500" />
      case 'Medium':
        return <Clock className="h-4 w-4 text-yellow-500" />
      case 'Slow':
        return <Clock className="h-4 w-4 text-red-500" />
    }
  }

  const getAccuracyColor = (accuracy: ModelConfig['accuracy']) => {
    switch (accuracy) {
      case 'Good':
        return 'text-green-500'
      case 'Better':
        return 'text-yellow-500'
      case 'Best':
        return 'text-blue-500'
    }
  }

  return (
    <div className="w-full max-w-4xl mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Brain className="h-5 w-5 mr-2" />
            选择语音识别模型
          </CardTitle>
          <CardDescription>
            不同的模型在速度和准确度之间有所权衡。较大的模型提供更好的准确度，但需要更长的处理时间。
          </CardDescription>
        </CardHeader>
        <CardContent>
          {isLoading && (
            <div className="mb-6 p-4 bg-primary/5 border border-primary/20 rounded-lg">
              <div className="flex items-center space-x-3 mb-2">
                <Loader2 className="h-5 w-5 animate-spin text-primary" />
                <span className="font-medium">正在加载模型...</span>
                <Download className="h-4 w-4 text-muted-foreground" />
              </div>
              <Progress value={loadingProgress} className="w-full" />
              <p className="text-sm text-muted-foreground mt-1">
                {Math.round(loadingProgress)}% - 首次加载需要下载模型文件
              </p>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ASR_MODELS.map((model) => (
              <div
                key={model.id}
                className={cn(
                  "relative p-4 border rounded-lg cursor-pointer transition-all duration-200 hover:shadow-md",
                  selectedModel.id === model.id
                    ? "border-primary bg-primary/5"
                    : "border-border hover:border-primary/50",
                  disabled && "opacity-50 pointer-events-none",
                  isLoading && "pointer-events-none"
                )}
                onClick={() => !isLoading && !disabled && onModelChange(model)}
                onMouseEnter={() => setHoveredModel(model.id)}
                onMouseLeave={() => setHoveredModel(null)}
              >
                {/* 选中标记 */}
                {selectedModel.id === model.id && (
                  <div className="absolute top-2 right-2">
                    <CheckCircle className="h-5 w-5 text-primary" />
                  </div>
                )}

                {/* 模型标题 */}
                <div className="mb-3">
                  <h3 className="font-semibold text-base mb-1">{model.name}</h3>
                  <p className="text-sm text-muted-foreground line-clamp-2">
                    {model.description}
                  </p>
                </div>

                {/* 模型规格 */}
                <div className="space-y-2 mb-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">参数量：</span>
                    <span className="font-medium">{model.parameters}</span>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">速度：</span>
                    <div className="flex items-center space-x-1">
                      {getSpeedIcon(model.speed)}
                      <span>{model.speed}</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">准确度：</span>
                    <span className={cn("font-medium", getAccuracyColor(model.accuracy))}>
                      {model.accuracy}
                    </span>
                  </div>

                  {model.multilingual && (
                    <div className="flex items-center text-sm text-blue-500">
                      <span className="w-2 h-2 bg-blue-500 rounded-full mr-2"></span>
                      多语言支持
                    </div>
                  )}
                </div>

                {/* 悬停时显示的详细信息 */}
                {hoveredModel === model.id && model.maxSize && (
                  <div className="absolute z-10 bottom-full left-0 right-0 mb-2 p-3 bg-popover border border-border rounded-lg shadow-lg">
                    <div className="text-sm space-y-1">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">模型大小：</span>
                        <span>{model.maxSize}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">首次加载：</span>
                        <span>需要下载</span>
                      </div>
                      {model.multilingual && (
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">语言支持：</span>
                          <span>多语言</span>
                        </div>
                      )}
                    </div>
                    {/* 小箭头 */}
                    <div className="absolute bottom-0 left-1/2 transform -translate-x-1/2 translate-y-full">
                      <div className="w-0 h-0 border-l-4 border-r-4 border-t-4 border-transparent border-t-popover"></div>
                    </div>
                  </div>
                )}

                {/* 选择按钮 */}
                <Button
                  variant={selectedModel.id === model.id ? "default" : "outline"}
                  size="sm"
                  className="w-full mt-3"
                  disabled={disabled || isLoading}
                >
                  {selectedModel.id === model.id ? "已选择" : "选择"}
                </Button>
              </div>
            ))}
          </div>

          {/* 选择的模型信息 */}
          {selectedModel && (
            <div className="mt-6 p-4 bg-muted rounded-lg">
              <h4 className="font-medium mb-2">当前选择的模型：</h4>
              <div className="flex items-center justify-between">
                <div>
                  <span className="font-medium">{selectedModel.name}</span>
                  <span className="text-muted-foreground ml-2">
                    ({selectedModel.parameters} | {selectedModel.speed} | {selectedModel.accuracy})
                  </span>
                </div>
                {selectedModel.multilingual && (
                  <span className="text-sm text-blue-500">多语言支持</span>
                )}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}