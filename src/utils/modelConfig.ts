export interface ModelConfig {
  id: string;
  name: string;
  description: string;
  parameters: string;
  speed: 'Fast' | 'Medium' | 'Slow';
  accuracy: 'Good' | 'Better' | 'Best';
  modelId: string;
  multilingual?: boolean;
  maxSize?: string; // 模型文件大小
}

export const ASR_MODELS: ModelConfig[] = [
  {
    id: 'whisper-tiny',
    name: 'Whisper Tiny',
    description: '最快的模型，适合快速转录，准确度较低',
    parameters: '39M',
    speed: 'Fast',
    accuracy: 'Good',
    modelId: 'Xenova/whisper-tiny',
    maxSize: '~39MB'
  },
  {
    id: 'whisper-base',
    name: 'Whisper Base',
    description: '平衡的速度和准确度，适合日常使用',
    parameters: '74M',
    speed: 'Fast',
    accuracy: 'Better',
    modelId: 'Xenova/whisper-base',
    maxSize: '~74MB'
  },
  {
    id: 'whisper-small',
    name: 'Whisper Small',
    description: '较好的准确度，处理时间适中',
    parameters: '244M',
    speed: 'Medium',
    accuracy: 'Better',
    modelId: 'Xenova/whisper-small',
    maxSize: '~244MB'
  },
  {
    id: 'whisper-medium',
    name: 'Whisper Medium',
    description: '高准确度，处理较慢，适合重要内容',
    parameters: '769M',
    speed: 'Slow',
    accuracy: 'Best',
    modelId: 'Xenova/whisper-medium',
    maxSize: '~769MB'
  },
  {
    id: 'whisper-tiny-multilingual',
    name: 'Whisper Tiny Multilingual',
    description: '支持多语言的快速模型',
    parameters: '39M',
    speed: 'Fast',
    accuracy: 'Good',
    modelId: 'Xenova/whisper-tiny.multilingual',
    multilingual: true,
    maxSize: '~39MB'
  },
  {
    id: 'whisper-base-multilingual',
    name: 'Whisper Base Multilingual',
    description: '支持多语言的平衡模型',
    parameters: '74M',
    speed: 'Fast',
    accuracy: 'Better',
    modelId: 'Xenova/whisper-base.multilingual',
    multilingual: true,
    maxSize: '~74MB'
  }
];

export const DEFAULT_MODEL = ASR_MODELS[1]; // whisper-base

export const CHUNK_DURATION = 30; // 秒
export const OVERLAP_DURATION = 5; // 秒
export const MAX_FILE_SIZE = 100 * 1024 * 1024; // 100MB

export const SUPPORTED_AUDIO_FORMATS = [
  'audio/mp3',
  'audio/mpeg',    // MP3 的标准 MIME 类型
  'audio/wav',
  'audio/wave',     // WAV 的别名
  'audio/m4a',
  'audio/x-m4a',    // M4A 的变体
  'audio/mp4',
  'audio/flac',
  'audio/ogg',
  'audio/webm',
  'audio/x-matroska', // WebM 容器
];

export interface AudioFile {
  file: File
  url: string
  duration?: number
  sampleRate?: number
}