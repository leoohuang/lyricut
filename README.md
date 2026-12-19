# Lyricut

在浏览器里制作动态歌词 MV。下载 [Lyricut.html](Lyricut.html) 后使用桌面版 Chrome 打开，点击播放即可预览原创示例《落日引力》。

## 制作视频

1. 用歌名和歌手搜索歌词，或在「编辑」中粘贴歌词、导入 LRC 或字幕。
2. 导入对应版本的本地音乐。搜索只获取歌词，音频需要自行提供。
3. 选择「Rhythm 大屏」和「Rhythm 自动分镜」，调整画幅、字体与颜色，试听并校正偏移。
4. 导出 MP4、WebM、PNG、LRC、SRT、VTT 或 TXT。浏览器需要支持相应的视频和音频编码。

音频分析与视频渲染在浏览器本地完成。在线搜索会把查询词发送给 [LRCLIB](https://lrclib.net/docs)。请使用有权使用的音频和歌词。

Rhythm 根据歌词关键词、重复句和音频能量选择分镜，竖屏使用分行布局。纯文本歌词按时长均分，缺少逐字时间时会估算。当前版本不做歌声识别。

## 开发

使用 Node.js 和 npm。在仓库根目录运行以下命令，测试需要安装 Google Chrome。

```sh
npm ci
npm run build
npm test
```

构建脚本将页面模板、样式、脚本、字体、示例音乐和背景打包到根目录的 Lyricut.html。修改源码后请重新构建。

- app.js 管理搜索、歌词编辑、播放和导出。
- mv.js 提取音频能量和瞬态，处理歌词时间。
- render.js 负责编排和 Canvas 绘制。
- art.cjs 和 music.py 保留原创素材的生成逻辑。构建直接使用已提交的 JPG 和 MP3，无需重新生成。

第三方字体及依赖的许可说明附在 Lyricut.html 文件末尾。
