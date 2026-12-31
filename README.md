# Beat Marker · 离线剪辑节拍标记

[English instructions](#english)

选择音频，跟着节奏手动打点，再把时间表导出给剪辑时参考。工具只记录时间，不改动源文件。

## 中文使用说明

1. 将 `index.html`、`style.css`、`core.js` 和 `app.js` 放在同一目录。双击 `index.html`，用支持 JavaScript 的桌面浏览器打开。无需安装软件、启动服务器或连接网络。
2. 点击 **选择音频**，打开本机的 WAV 或 MP3。点 **播放** 或按 **P** 播放或暂停。
3. 听到节拍时按 **M** 或点 **标记节拍**。也可暂停后拖动时间轴再打点。深色竖线表示播放位置，橙色标记表示已记录的位置。
4. 点击列表中的时间码可跳回该位置。列表按时间先后排序，“间隔”是与上一个标记相差的秒数。同一毫秒只保留一个标记。点对应行的垃圾桶按钮即可删除，删除后无法撤销。
5. 点 **导出 CSV**，在浏览器下载记录中确认文件已保存。默认名称为 `原文件名-markers.csv`。关闭、刷新或成功更换音频后，当前标记会清空。

### 键盘与无障碍

- 按 Tab 或 Shift + Tab 移动焦点。按钮可用 Enter 或空格操作。
- 时间轴获得焦点后，按 ← 或 → 移动 10 毫秒，按住 Shift 再按方向键移动 1 秒。建议暂停后微调。
- 取消勾选页底的 **启用快捷键** 可关闭 P 和 M，方便使用读屏软件。中文输入法正在组字时请先结束输入。
- 右上角切换中英文，保留当前播放位置和标记。读屏软件可通过时间轴读出播放位置，状态区会提示新增、重复和删除操作。

### 隐私与限制

- 浏览器通过本地文件对象播放音频。页面不上传文件，不加载第三方资源，不写入浏览器存储。CSV 仅含序号、秒数和时间码。请自行选择本地下载目录。
- 支持的编码取决于浏览器和系统。无法读取时，请先确认文件非空、完整且可在浏览器播放，或尝试 PCM WAV。更换文件失败时会保留原有标记。
- 仅对不超过 5 分钟且不超过 24 MiB 的音频尝试绘制波形。较大文件或波形解码失败时显示普通时间轴，仍可在可播放的音频上打点。
- 时间来自浏览器的播放位置，四舍五入到毫秒。设备音频延迟、按键反应时间和浏览器计时精度都会影响落点。时间码末三位是毫秒。需要逐帧对齐时，请在剪辑软件中复核。
- 无自动节拍检测、项目恢复或 CSV 回读功能。部分剪辑软件需要另行转换列名、时间码或帧率。

## English

Beat Marker lets you manually mark beats for editing and download a list of cue times. It leaves your source audio unchanged.

1. Keep `index.html`, `style.css`, `core.js` and `app.js` together. Double-click `index.html` in a desktop browser with JavaScript enabled. No installation, server or internet connection is required.
2. Select **English** at the top right, then **Choose audio** and open a local WAV or MP3. Click **Play** or press **P** to play or pause.
3. Press **M** or click **Mark beat** at each beat. You can also pause, drag the timeline and mark the new position. The dark line shows the playhead. Orange flags indicate your markers.
4. Select a timecode to seek to it. The list is chronological. Gap measures seconds since the previous marker. Repeated marks at the same millisecond are ignored. Use a row’s delete button to remove it permanently.
5. Click **Export CSV**. Check your browser’s downloads for `<audio-name>-markers.csv`. Save before refreshing, closing or successfully replacing the track. Markers live only in memory.

### Keyboard and accessibility

- Navigate with Tab and Shift + Tab. Use Enter or Space on buttons.
- Focus the timeline and press Left or Right for 10 ms steps. Hold Shift for one-second steps. Pause first for fine adjustments.
- Uncheck **Enable shortcuts** to disable P and M when using assistive technology. Shortcuts are ignored during text composition.
- Switching languages preserves playback and markers. The slider exposes its current time to screen readers. A status region announces changes and duplicates.

### Privacy and limits

- Audio is played from a local file object. The page uploads nothing, uses no third-party resources and writes no browser storage. Choose a local download folder. The CSV contains only the three fields below.
- Codec support depends on the browser and OS. For a read error, check that the file is intact, nonempty and playable in the browser, or try PCM WAV. Failed replacements preserve the existing markers.
- Waveform previews are attempted for files up to both 5 minutes and 24 MiB. Larger files or unsupported preview formats use a plain timeline. Marking remains available for playable audio.
- Positions are rounded to milliseconds. Device latency, human reaction time and browser timer precision affect accuracy. The final three digits represent milliseconds. Verify frame alignment in your editor.
- There is no automatic beat detection, session recovery or CSV import. Some editors require column or frame-rate conversion.

## CSV 示例 / CSV example

UTF-8 · 逗号分隔 / comma-separated · CRLF

```csv
index,time_seconds,timecode
1,0.000,00:00:00.000
2,1.234,00:00:01.234
3,61.050,00:01:01.050
```

| 字段 / Field | 含义 / Meaning |
| --- | --- |
| index | 从 1 开始的序号 / One-based chronological index |
| time_seconds | 从音频开头算起的秒数 / Seconds from the start, three decimal places |
| timecode | 时分秒与毫秒 / HH:MM:SS.mmm |

## 测试 / Tests

浏览器手动检查无需额外工具。断网打开页面，载入一段超过 4 秒的音频，按 P 播放，按 M 打点，再按 P 暂停。拖回开头补点两次，确认只新增一条且排在最前。删除一个标记，导出并核对剩余时间码。尝试更换音频并取消，确认标记还在。

For a manual check, open the page offline with a track longer than four seconds. Press P to play, M to mark and P to pause. Seek to zero and mark twice. Only one new row should appear at the top. Delete one row, export and verify the remaining timecodes. Cancel a track change and check the markers are retained.

开发者可选用 Node.js 18 或更新版本，在项目目录运行下列命令。日常使用无需 Node.js。

Developers with Node.js 18 or later can run the optional core tests from the project folder. The app itself does not require Node.js.

```sh
node --test core.test.js
```

## 许可证 / License

[MIT](LICENSE)
