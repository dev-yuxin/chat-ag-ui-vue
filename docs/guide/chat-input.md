# ChatInput

聊天输入框

## 属性

| 属性名           | 类型             | 默认值                          | 说明                                                       |
| ---------------- | ---------------- | ------------------------------- | ---------------------------------------------------------- |
| loading          | boolean          | false                           | 是否正在回答中  |
| placeholder      | string           | 'Shift + Enter 可换行' | 输入框占位文本 |
| files（v-model） | AttachmentFile[] | []                              | 附件列表（双向绑定） |

### AttachmentFile

| 字段         | 类型   | 说明                                       |
| ------------ | ------ | ------------------------------------------ |
| id           | string | 附件标识，缺省时由 ChatAttachments 自动补齐，删除以它为准 |
| url          | string | 文件 url，优先于 base64     |
| base64       | string | 小文件 base64 编码，无 url 时以 data 源发送 |
| filename     | string | 文件名（含后缀）  |
| mimetype     | string | MIME 类型，匹配文件图标优先用 mimetype 其次用 filename 的后缀 |
| size         | number | 文件大小（字节）                           |
| lastModified | number | 最后修改时间戳                           |

## 事件

| 事件名 | 回调参数 | 说明 |
| ------ | ------------------------------------------------- | ------------------------------------ |
| send   | `(userMessage: UserMessage \| null, toastText: string)` | 发送动作触发，如果发送失败 userMessage 为 null，错误提示在 toastText 中 |
| stop   | 无  | loading 中点击停止按钮触发 |

## 插槽

| 插槽名  | 说明                                             |
| ------- | ------------------------------------------------ |
| actions | 底部左侧操作区，可放置上传附件等自定义按钮       |
