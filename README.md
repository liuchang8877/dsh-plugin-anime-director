# dsh-plugin-anime-director · InkBlade Studio

> 把爆火的 `ITOKIRI / DIRECTOR.md` AI 动漫导演工作流做成 **DeepSeek Harness (`dsh 0.3`)** 原生插件与影院级 21:9 审片工作台：支持 **0 付费 17 帧一拍三复古日漫作画流水线**、**动漫摄影部原生追光（Satsuei）**、**11 套 Nightglass Afterstrike WebGL2 3D 招式特效与立体声合成音效**、**LangCore Physics3 防穿模引擎**、**`cpp-3d-styles` WebGL2 实时光学调色与一键烘焙**，并无缝预留 **Kling 4.5 MCP** 实拍接口。

<p align="center">
  <img src="./docs/assets/01-cut07-sakuga-7fps.gif" alt="Cut 07 — 17帧一拍三复古日漫居合斩实机效果" width="100%" />
</p>

<p align="center">
  <img src="./docs/assets/02-inkblade-studio-live.png" alt="InkBlade Studio — 21:9 胶片分镜轨 + WebGL2 飞白水墨实时预览 + dsh 导演助手" width="100%" />
</p>

## 核心特性

1. **10 项原生 `dsh 0.3` Cordis 导演工具**（[index.js](./index.js)）
   - `director_project_status` · 查验项目全部版本、响度、Physics3 遥测与待处理批注
   - `director_read_notes` / `director_add_note` · 时间码精确映射源素材帧号，落盘 `review_notes.json`
   - `director_set_look` / `director_bake_look_cut` · 实时切换与一键离线烘焙 5 套光学风格为独立新版本
   - `director_bake_satsuei_cut` · 动漫摄影级原生追光（`cinema_blade` / `warm_lantern` / `ova_contrast`）：自动锁定原片真实刀锋闪光与灯笼/障子门光源生光，零外挂贴片
   - `director_set_vfx` / `director_bake_vfx_cut` · 可选叠加 11 套 Nightglass Afterstrike WebGL2 3D 招式特效 + 48 kHz 立体声 WAV 合成音效并离线烘焙
   - `director_trim_take` / `director_compile_cut` · 遵守 `DIRECTOR.md` 导演铁律，仅对指定镜头做手术式帧裁剪与重编译，绝不误伤其他镜头
2. **零付费 17 帧「一拍三」复古日漫作画链路**（[engine/build_cut04_sakuga_seq.py](./engine/build_cut04_sakuga_seq.py)）
   - 2 组 `3×3` 锁机位连续关键原画 → 2D FFT 相位相关亚像素背景稳像（抖动 `< 1.8px` 归零）→ 日本动画 7～8fps 疾拍节奏 + 2 帧红底剪影闪帧 + 帧同步音效，彻底告别“单张纸片平移”和长跨度光流重影。
3. **融合三大开源视觉与光效引擎**
   - **动漫摄影原生追光（Satsuei）**：[engine/bake_satsuei_light.py](./engine/bake_satsuei_light.py) 通过静态中值背景差分 + 形态学去飘雪噪点，仅锁定原片真实移动刀锋与受击火光拉出宽银幕刀芒，并结合灯笼/障子门双色温泛光与轻度冬夜体积光。
   - **3D 招式特效与立体声合成**（集成 [kevintngo/nightglass-afterstrike](https://github.com/kevintngo/nightglass-afterstrike)）：[studio/static/afterstrike_overlay.mjs](./studio/static/afterstrike_overlay.mjs) + [engine/bake_afterstrike_vfx.mjs](./engine/bake_afterstrike_vfx.mjs) 完整内置 Afterstrike II & III 共 11 套 Three.js WebGL2 招式特效及 48 kHz 立体声 WAV 音效，支持时间轴逐帧实时预览、纯光效/色温重映射与零依赖无头 Chrome GPU 离线烘焙。
   - **Physics3 防穿模**（移植自 [Misakago/langcore-live2d-studio](https://github.com/Misakago/langcore-live2d-studio)）：[engine/physics3_engine.py](./engine/physics3_engine.py) 实现 `MultiPendulumChain` 耦合阻尼摆链 + `4×4 Cubic Bézier Surface FFD` + 脚底/树根锁地约束（脚底滑步残差 `0.0 px`，撞击前最大叠影 `0.28%`）。
   - **电影光学与风格化**（移植自 [petergpt/cpp-3d-styles](https://github.com/petergpt/cpp-3d-styles)）：[engine/cpp_styles_fx.py](./engine/cpp_styles_fx.py) 与工作台内置 WebGL2 着色器支持 `finish.h` 35mm 暖红光晕与电影曲线、`shutter.h` 高度衰减接触影、`#305` 浮世绘宣纸、`#81` 飞白水墨留红、`#48` 余烬高反差。
4. **影院级 21:9 导演工作台（InkBlade Studio）**（[studio/server.py](./studio/server.py) + [studio/static/](./studio/static/)）
   - 真实接触表胶片缩略图分镜轨、拖拽播放针、`-1/+1` 逐帧步进、语音/文字时间码钉点、可折叠 WebGL2 调色抽屉，以及实时 SSE 流式接入的 **`dsh 导演助手`**。

## 设定参考表与接触表验收示例

| 2520×1080 六格编号参考表 | Cut 07 17 帧接触表自检 |
|---|---|
| ![Reference Sheet](./docs/assets/03-ref-sheet-2520x1080.png) | ![Contact Sheet](./docs/assets/04-cut07-contact-sheet.jpg) |

## 快速开始

### 环境要求
- Node.js `>= 22` · Python `>= 3.10`（依赖 `pillow`、`numpy`）· `ffmpeg` / `ffprobe`
- DeepSeek API Key（用于隔离版 `dsh 0.3` 导演助手）

### 1. 安装为隔离版 `dsh 0.3` 插件（绝不污染 `~/.dsh`）

```bash
git clone https://github.com/liuchang8877/dsh-plugin-anime-director.git
cd dsh-plugin-anime-director

export DIRECTOR_PROJECT_DIR="/path/to/your-anime-project"
DEEPSEEK_API_KEY="sk-your-deepseek-key" bash scripts/install_dsh_plugin.sh
```

### 2. 启动 InkBlade Studio 导演工作台

```bash
DIRECTOR_PROJECT_DIR="/path/to/your-anime-project" python3 studio/server.py
```

打开浏览器访问 **http://127.0.0.1:8095**，即可在页面中：
- 按 `Space` 播放、`← / →` 逐帧审片、`C` 钉入时间码批注、`L` 展开 WebGL2 光学调色抽屉、`V` 展开动漫原生追光与 3D 招式特效面板；
- 在右侧 **「dsh 导演」** 栏直接下达中文指令，调用 10 项插件工具核验项目、读取批注、裁剪镜头、一键烘焙原生追光或叠加 3D 招式特效。

## 项目目录

```text
dsh-plugin-anime-director/
├── index.js                      # dsh 0.3 原生 Cordis 插件（10 项导演工具 + DIRECTOR.md 系统协议）
├── package.json                  # 插件元信息 (v1.2.0)
├── deploy/cordis.patch.yml       # 隔离版 dsh profile 补丁配置
├── scripts/install_dsh_plugin.sh # 一键安装隔离版 dsh 0.3 与插件脚本
├── studio/
│   ├── server.py                 # 零第三方依赖工作台后端（SSE dsh 桥接 + 风格/追光/3D特效烘焙）
│   └── static/                   # 影院级前端 + afterstrike_overlay.mjs + vendor/afterstrike
├── engine/
│   ├── bake_satsuei_light.py     # 动漫摄影部原生追光引擎（真实刀锋拉丝 + 灯笼体积光）
│   ├── bake_afterstrike_vfx.mjs  # 零依赖 Chrome Metal WebGL2 3D 特效与 48kHz 音效离线烘焙器
│   ├── physics3_engine.py        # LangCore Physics3 摆链 + 4×4 贝塞尔 FFD 防穿模引擎
│   ├── cpp_styles_fx.py          # cpp-3d-styles 35mm 光晕 / 接触影 / 飞白 / 余烬引擎
│   ├── build_cut04_sakuga_seq.py # 17 帧 3×3 原画切片 + 2D FFT 稳像 + 一拍三合成管线
│   └── render_cut.py             # edit_list.json 确定性编译器与 4×3 接触表生成器
└── docs/
    ├── DIRECTOR_PROTOCOL.md      # Antigravity / dsh 导演协议总纲
    └── assets/                   # 实机演示 GIF、工作台截图、设定表与接触表
```

## 开源协议

MIT License · 参考致谢：[ITOKIRI / DIRECTOR.md](https://gist.github.com/theatlas-hub/63746903f696d4df21db0dba7ec58c45) · [kevintngo/nightglass-afterstrike](https://github.com/kevintngo/nightglass-afterstrike)（MIT，含 Three.js MIT 声明） · [Misakago/langcore-live2d-studio](https://github.com/Misakago/langcore-live2d-studio) · [petergpt/cpp-3d-styles](https://github.com/petergpt/cpp-3d-styles)
