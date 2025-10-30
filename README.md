# 语音转文字 Demo - Transformers.js

基于 Transformers.js 的前端语音识别解决方案，支持多种 Whisper 模型，可处理30分钟长音频文件。

## ✨ 特性

- 🎯 **多模型支持**: 6种不同的Whisper模型可选
- 📁 **长音频处理**: 支持处理30分钟的长音频文件
- 🚀 **实时进度**: 实时显示处理进度和预估时间
- 📱 **响应式设计**: 完美适配桌面和移动设备
- 🎨 **现代UI**: 基于Tailwind CSS的精美界面
- ⚡ **高性能**: 支持WebGPU加速和模型量化
- 🔧 **格式兼容**: 支持MP3、WAV、M4A、FLAC、OGG、WebM格式

## 🚀 快速开始

### 环境要求

- Node.js 18.0 或更高版本
- 现代浏览器（支持WebAssembly和可选的WebGPU）

### 安装和运行

1. **克隆项目**
   ```bash
   git clone <repository-url>
   cd transformers-speech-to-text
   ```

2. **安装依赖**
   ```bash
   npm install
   ```

3. **启动开发服务器**
   ```bash
   npm run dev
   ```

4. **打开浏览器**
   访问 [http://localhost:3000](http://localhost:3000)

### 构建生产版本

```bash
npm run build
npm start
```

## 📖 使用说明

### 1. 选择模型
系统提供6种不同的Whisper模型：

| 模型 | 参数量 | 速度 | 准确度 | 适用场景 |
|------|--------|------|--------|----------|
| Whisper Tiny | 39M | 最快 | 良好 | 快速转录，实时应用 |
| Whisper Base | 74M | 快速 | 较好 | 日常使用，平衡选择 |
| Whisper Small | 244M | 中等 | 较好 | 重要内容，适中速度 |
| Whisper Medium | 769M | 慢速 | 最佳 | 高精度需求 |
| Whisper Tiny Multilingual | 39M | 最快 | 良好 | 多语言快速转录 |
| Whisper Base Multilingual | 74M | 快速 | 较好 | 多语言平衡选择 |

### 2. 上传音频文件
- 支持格式：MP3, WAV, M4A, FLAC, OGG, WebM
- 最大文件大小：100MB
- 拖拽上传或点击选择文件

### 3. 开始转录
- 点击"开始转录"按钮
- 实时查看处理进度
- 系统会自动处理音频格式转换和分块

### 4. 查看结果
- 完整转录文本
- 带时间戳的分段内容
- 编辑和导出功能

## 🏗️ 技术架构

### 核心技术栈
- **前端框架**: Next.js 16 (App Router)
- **UI组件**: Shadcn/UI + Tailwind CSS
- **AI库**: @huggingface/transformers
- **语言**: TypeScript

### 主要组件

```
src/
├── app/
│   ├── page.tsx              # 主页面
│   ├── layout.tsx            # 布局组件
│   └── globals.css           # 全局样式
├── components/
│   ├── AudioUploader.tsx     # 音频上传组件
│   ├── ModelSelector.tsx     # 模型选择组件
│   ├── ProgressTracker.tsx   # 进度跟踪组件
│   ├── ResultDisplay.tsx     # 结果展示组件
│   └── ui/                   # 基础UI组件
├── lib/
│   ├── audioProcessor.ts     # 音频处理工具
│   ├── transcriptionEngine.ts # 转录引擎
│   └── cn.ts                 # 样式工具函数
└── utils/
    └── modelConfig.ts        # 模型配置
```

### 音频处理流程

1. **文件验证**: 检查文件格式和大小
2. **音频解码**: 使用Web Audio API解码音频
3. **格式转换**: 重采样到16kHz，转换为单声道
4. **分块处理**: 30秒块，5秒重叠，支持长音频
5. **并行转录**: 多块并行处理，提高效率
6. **结果合并**: 智能合并分块结果，处理重叠部分

## 🚀 性能优化

### 浏览器加速
- **WebGPU**: 优先使用WebGPU加速（如果支持）
- **WebAssembly**: 降级到WASM后端
- **模型量化**: 使用q4量化减少内存占用

### 内存管理
- **分块处理**: 避免大文件内存溢出
- **及时释放**: 处理完成后及时释放音频数据
- **垃圾回收**: 优化对象生命周期管理

### 用户体验
- **进度显示**: 实时显示处理进度和剩余时间
- **错误处理**: 完善的错误提示和恢复机制
- **响应式设计**: 适配各种设备尺寸

## 🔧 配置选项

### 模型配置
```typescript
// src/utils/modelConfig.ts
export const CHUNK_DURATION = 30; // 秒
export const OVERLAP_DURATION = 5; // 秒
export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB
```

### 支持的音频格式
```typescript
export const SUPPORTED_AUDIO_FORMATS = [
  'audio/mp3', 'audio/wav', 'audio/m4a',
  'audio/flac', 'audio/ogg', 'audio/webm'
];
```

## 🐛 常见问题

### Q: 模型加载失败怎么办？
A: 检查网络连接，首次使用需要下载模型文件。可以尝试刷新页面重新加载。

### Q: 支持哪些音频格式？
A: 支持常见的音频格式：MP3、WAV、M4A、FLAC、OGG、WebM。

### Q: 文件大小有限制吗？
A: 最大支持100MB的音频文件，大约对应30分钟的音频时长。

### Q: 转录速度很慢怎么办？
A: 可以选择较小的模型（如Whisper Tiny或Base）来提高处理速度。

### Q: 支持多语言吗？
A: 是的，提供多语言版本的模型（Multilingual），支持多种语言的识别。

## 📝 开发计划

- [ ] Web Workers 优化，实现后台处理
- [ ] 支持更多音频格式
- [ ] 添加语音活动检测（VAD）
- [ ] 实现实时流式转录
- [ ] 支持说话人识别
- [ ] 添加转录结果编辑器
- [ ] 支持批量处理
- [ ] 添加API接口

## 🤝 贡献

欢迎提交 Issue 和 Pull Request！

## 📄 许可证

MIT License

## 🙏 致谢

- [Hugging Face Transformers.js](https://huggingface.co/docs/transformers.js)
- [OpenAI Whisper](https://github.com/openai/whisper)
- [Next.js](https://nextjs.org/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Shadcn/UI](https://ui.shadcn.com/)