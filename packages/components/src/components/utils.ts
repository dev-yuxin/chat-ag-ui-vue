// 取文件名后缀（小写）；无 "." 不取，避免 "png" 这类名字被误判
export function fileExt(filename?: string): string {
  return filename?.includes('.') ? filename.split('.').pop()?.toLowerCase() ?? '' : ''
}

// 图片判定：mimetype 优先，缺失时按后缀兜底
export function isImageFile(filename?: string, mimetype?: string): boolean {
  const imageExts = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'svg', 'bmp', 'ico', 'avif']
  return !!mimetype?.startsWith('image/') || imageExts.includes(fileExt(filename))
}