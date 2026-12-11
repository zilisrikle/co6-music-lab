# CO.6 // FRÉQUENCES PROFONDES

> **可拓展的音乐乐理拆解、DIY 声音拼贴与整曲动机创作工作台**  
> Risograph 孔版印刷（奶油米白 × 薰衣草粉紫 × 喷枪钴蓝）× 柔和磨玻璃交互 × Web Audio 录音室真乐器采样

**在线体验（GitHub Pages）**：[https://zilisrikle.github.io/co6-music-lab/](https://zilisrikle.github.io/co6-music-lab/)

---

## 核心特色

- **录音室真乐器高清采样（`smplr` 免 Key 接入）**：按需加载施坦威三角钢琴（*Splendid Grand*）、*Wurlitzer EP200* / *CP80* / *Pianet T* 复古电钢、*Mellotron* 磁带弦乐与长笛、爵士空心电吉他、原声/Slap 贝斯、颤音琴、马林巴、尼龙吉他、竖琴与 *TR-808 / LinnDrum LM-2 / Roland CR-8000* 真鼓机。
- **去机械化音频引擎**：内置 **2.7s 立体声大厅卷积混响（Convolver Reverb）**、**真人演奏人性化（和弦微错落拨奏 Strum + 力度呼吸 + 微时间律动）**、**Sidechain 舞池抽吸总线**、空间回声与 `.webm` 实时录制导出。
- **环境氛围与 Freesound 60万+ 真实采样叠加轨**：内置免 Key 的「雨夜窗台 / 海洋呼吸 / 深夜空气 / 黑胶底噪」，同时支持接入免费 **Freesound API v2** 实时搜索雨声、人声切片（Vocal Chops）、爵士萨克斯等真实采样并一键叠入背景循环。
- **从 4 小节循环到完整歌曲制作（动机 Motif + 段落编排）**：内置 8×16 防跑调旋律卷帘与古典/电子动机发展手法，把短短的旋律种子铺展成一整首有起承转合的完整作品。
- **零构建 · 纯前端可拓展**：不依赖任何打包工具，双击 `index.html` 即可离线运行，也支持通过 JSON 拓展包或直接编辑 `data/songs.js` 无限扩展曲库。

---

## 五大互动工作板块

| 板块 | 核心玩法 |
| :--- | :--- |
| **01 拼贴工作台** | 12 位先锋音乐人曲库切换、4 小节可编辑和弦步进器、四轨独立混音/音色跨流派混搭、16 步手绘鼓机、**极光声波 XY 搓盘滤波画布**、环境氛围/Freesound 采样叠加、随机基因盲盒与拼贴快照收藏 |
| **02 乐理 X-RAY** | 透视和弦内部音程结构（`R / b3 / 5 / b7 / 9 / 13`）、**一键和弦炼金术**（`+7音` / `+9音` / `sus4` / 转位 / 关系大小调代理）、**可点击实时移调五度圈**（带星座连线）与六大教会调式情绪滤镜 |
| **03 输入拆解** | 输入任意喜欢的歌名与和弦进行（支持 **Tap Tempo 拍打测速**），自动推演调式、级数与乐理解析；支持**拖入本地 `.mp3 / .wav / .m4a` 音频文件**离线 DSP 估算 BPM 与调性；支持 JSON 拓展包导入导出 |
| **04 趣味游乐场** | **Ear Gym 六眼练耳挑战**（盲听和弦色彩 & 音阶走音找茬连胜模式）+ 6 套经典情绪和弦炼金配方一键注入 |
| **05 整曲 · 动机** | **Motif Lab 音乐动机工坊**（8×16 调式锁定卷帘、大师动机种子、原形 / 上行模进 / 下行模进 / 旋律倒影 / 逆行倒放 / 高八度 / 呼吸留白）+ **整首歌段落时间轴**（自定义 `INTRO → VERSE → PRE → CHORUS → BRIDGE → OUTRO`、滤波推升自动化与整曲录制导出） |

底部常驻 **两八度实时发光钢琴**：支持鼠标点击与电脑键盘 `A–L` 演奏（`Space` 播放/暂停），并内置 **防跑调即兴模式（Scale Lock）**。

---

## 内置 12 位先锋音乐人精选曲库

| 编号 | 音乐人 | 代表曲目 / 风格切片 | 核心和弦基因 | 默认真采样配置 |
| :--- | :--- | :--- | :--- | :--- |
| `No-001` | **FKJ** | *Ylang Ylang / Tadow* | `Fmaj9 → Em7 → Dm9 → Cmaj9` | Wurlitzer EP200 · 原声贝斯 · 颤音琴 |
| `No-002` | **Nicolas Jaar** | *Mi Mujer* | `Cm9 → Abmaj7 → Fm9 → G7sus4` | Mellotron 弦乐 · 磁带长笛 · CR-8000 |
| `No-003` | **Purple Disco Machine** | *Nu-Disco Funk* | `Dm7 → G9 → Cmaj7 → A7sus4` | Wurlitzer EP200 · Slap 贝斯 · LinnDrum |
| `No-004` | **Fred again..** | *Delilah (pull me out of this)* | `F#m9 → Dmaj7 → Aadd9 → E6` | CP80 电三角 · 指弹贝斯 · 竖琴 · TR-808 |
| `No-005` | **坂本龙一** | *Merry Christmas Mr. Lawrence* | `Fmaj7 → G6 → Em7 → Am9` | 施坦威三角钢琴 · 原声贝斯 · 钢片琴 |
| `No-006` | **Brian Eno** | *Music for Airports (1/1)* | `Abmaj7 → Dbmaj9 → Fm9 → Ebmaj7` | Mellotron 弦乐 · 梦幻竖琴 · 极轻呼吸鼓 |
| `No-007` | **HVOB** | *Azrael* | `Cm9 → Bb6 → Abmaj7 → Gm7` | Warm Pad · 16分滚动 Sub · 马林巴 |
| `No-008` | **Glass Animals** | *Gooey* | `F#m7 → E6 → Dmaj7 → C#m7` | Pianet T 复古键 · 指弹贝斯 · 马林巴 |
| `No-009` | **YMO** | *Tong Poo (东风)* | `Cmaj7 → D9 → Bm7 → Em9` | CP80 · Slap 贝斯 · 钢片琴 · LinnDrum |
| `No-010` | **陈奕迅** | *富士山下* | `Fmaj7 → C/E → Dm9 → Bbmaj7` | 施坦威三角钢琴 · 原声贝斯 · 尼龙吉他 |
| `No-011` | **顾忠山 (Lawrence Ku)** | *Red Groove Fusion* | `Em9 → A13 → Cmaj9 → B7#9` | 爵士空心电吉他 · Slap 贝斯 · 颤音琴 |
| `No-012` | **Bad Bunny** | *Dákiti* | `Em9 → Cmaj7 → D6 → Bm7` | Warm Pad · 尼龙吉他 · Dembow 808 |

---

## 项目结构

```text
co6-music-lab/
├── index.html                    # 主页面骨架与五大板块视图
├── styles/
│   ├── tokens.css                # CO.6 Risograph 色彩与磨玻璃设计变量
│   ├── layout.css                # 海报网格、右侧排版栏与响应式布局
│   └── components.css            # 磨玻璃卡片、卷帘、时间轴、钢琴与特效组件
├── data/
│   ├── songs.js                  # 可拓展曲库（新增常驻歌曲直接追加对象即可）
│   └── recipes.js                # 鼓组律动预设、真采样音色目录与情绪和弦配方
└── js/
    ├── core/
    │   ├── theory.js             # 乐理引擎：和弦解析、调式识别、移调、炼金术
    │   ├── store.js              # 响应式状态管理 + LocalStorage / JSON 导入导出
    │   ├── sampler-bridge.js     # smplr 高清真采样桥接与按需缓存池
    │   └── audio-engine.js       # 多轨音序器、卷积混响、人性化、录制与 DSP 分析
    ├── modules/
    │   ├── visualizer.js         # CO.6 极光声波画布与 XY 滤波搓盘控制器
    │   ├── circle-of-fifths.js   # 可点击实时移调五度圈（带和弦星座连线）
    │   ├── piano.js              # 两八度实时发光钢琴与 Scale Lock 防跑调模式
    │   ├── sequencer-ui.js       # 曲库、四轨混音台、和弦 X-Ray 与 16 步鼓机
    │   ├── song-ingest.js        # 歌曲输入拆解、Tap Tempo 与本地音频 DSP 分析
    │   ├── ear-gym.js            # Ear Gym 练耳挑战与情绪和弦配方库
    │   ├── song-studio.js        # 05 整曲制作：动机钢琴卷帘与段落编排时间轴
    │   └── freesound-layer.js    # 内置环境氛围层与 Freesound API v2 采样检索
    └── app.js                    # 应用入口与全局事件联动
```

---

## 本地运行与拓展方式

### 本地启动
无需安装依赖或构建，直接双击打开 `index.html`，或在项目目录下启动本地静态服务：
```bash
python3 -m http.server 8765
```
随后在浏览器访问 `http://localhost:8765`。

### 如何拓展新歌曲与新音色
1. **网页内直接拓展**：进入 **`03 输入拆解`** 输入你喜欢的歌名与和弦（或直接拖入本地音频），自动存入浏览器本地，并可导出 `.json` 拓展包分享。
2. **代码级永久拓展**：在 `data/songs.js` 的 `CURATED_SONGS` 数组中添加一条曲目对象，推送到 `main` 分支后 GitHub Pages 将自动部署更新。
3. **接入 Freesound 环境采样**：前往 [freesound.org/apiv2/apply](https://freesound.org/apiv2/apply/) 免费申请一个 API Token，粘贴进 `01 拼贴工作台` 下方的 **TEXTURE & FREESOUND** 面板即可实时搜索并叠入混音。

---

## 致谢与音源说明
- 真实乐器采样通过开源项目 [danigb/smplr](https://github.com/danigb/smplr) 从公共 CDN 按需加载。
- 外部环境声与采样检索基于 [Freesound API v2](https://freesound.org/docs/api/)（Creative Commons 授权采样）。
