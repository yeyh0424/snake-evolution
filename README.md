# snake-evolution · 贪吃蛇进化版

> 单文件零依赖的 HTML5 Canvas 贪吃蛇：三档地图镜头跟随、迷雾探索、时间回溯、幽灵回放、roguelite 基因突变与蛇币商店局外养成，45 成就 7 皮肤。
> A single-file, zero-dependency HTML5 Canvas snake game: 3 camera-following map sizes, fog exploration, time rewind, ghost replay, roguelite gene mutations and a coin-shop meta progression — 45 achievements, 7 skins.

[![Live Demo](https://img.shields.io/badge/Live%20Demo-snake.zzurvanaes.info-00ffa3)](https://snake.zzurvanaes.info)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)
![Canvas](https://img.shields.io/badge/Canvas-720P%20%E6%8F%92%E5%80%BC%E6%B8%B2%E6%9F%93-00c3ff)
![Zero Dependency](https://img.shields.io/badge/JS-%E5%8D%95%E6%96%87%E4%BB%B6%E9%9B%B6%E4%BE%9D%E8%B5%96-f7df1e)

## 🌐 在线演示

**https://snake.zzurvanaes.info** （公开访问，无需登入；进度仅存浏览器 localStorage）

## ✨ 功能特性

- **720P 高清渲染**：固定 720×720 逻辑视口 + DPR≤2，蛇身 prev→cur 插值平滑爬行，星空视差 / 暗角 / 矢量苹果 / 头脉冲 / 拖尾 / 光环 / 烟花
- **🔭 三档地图**：经典 24×24（全景 ×1）/ 广阔 32×32（×1.25）/ 巨型 40×40（×1.5），大地图镜头跟随 + 小地图 + 离屏边缘箭头；双人整图缩放同屏
- **🗺️ 七大主题区域**：深空 / 星云 / 熔域 / 寒渊 / 虚空 / 远古遗迹 / 量子海，每 5 关换区换色，大地图区域地形结构（十字柱 / 横梁 / 环冰柱 / 残岛 / 断墙 / 对角）
- **👾 三 BOSS 轮换**：猎手 / 泰坦（血 ×2）/ 龙皇（血 ×3，低血狂暴每 tick 追击），吃 🔮 反击，💣 炸弹重击
- **🐍 三段进化形态**：长度 10/25/40 → 角蛇 / 翼蛇 / 冠蛇（蛇头角 / 翼 / 金冠装饰），解锁冲刺 / 连击窗口 / 冷却减免
- **⚡ 冲刺技能**：Shift/K / 双击方向 / 手机按钮，瞬间突进 2 格逐格判定，狂热冷却减半
- **🌫️ 迷雾探索**：视野受限爬行点亮地图（切比雪夫方形视野），🔦 灯笼扩视野，🧭 探索度统计，每关重新探索
- **⏪ 时间回溯**：R 键 / 手机按钮，每关 3 次回到 24 帧前（环形缓冲快照全量状态），冷却 80，濒死救险 clutch
- **🎞️ 幽灵回放**：半透明幽灵重演该地图最佳一局（刷新最佳后自动更新），纯视觉无逻辑交互
- **🧬 基因突变（roguelite）**：每关升级三选一突变草稿，12 种基因可叠加（生命 / 冲刺冷却 / 得分 / 成长 / 连击 / 护盾 / 穿墙 / 磁铁 / 回溯 / 夜视 / 炸弹 / 冰冻），1/2/3 键快选
- **🪙 蛇币商店（局外养成）**：每局结算按得分 ÷10 赚蛇币，6 种永久强化跨局生效（初始生命 / 得分 / XP / 回溯次数 / 冲刺冷却 / 蛇币收益），蛇币与强化等级独立持久存储
- **👥 本地双人分屏**：P1=WASD / 触控左半屏，P2=方向键 / 右半屏，撞对方身体掉命
- **🎖️ 7 段位 XP** + **🎯 每日任务 ×3** + **🗓️ 每日挑战种子**（全球同种子可复现）+ **💾 自动存档续玩**（v11，兼容 v6~v10 旧档）
- **11 种道具**：⭐🛡️⏱️⚡👻🧲❄️💣🎁🔦 + 传送门 / 毒食物 / 障碍
- **45 成就 · 7 皮肤**（XP / 成就 / 龙皇解锁）· 📊 得分趋势图 · 🗺️ 地图最佳纪录 · 📈 结算战报 · ✨ 特效开关 · 📸 1280×720 战绩卡 · 深浅色 · 程序音效 BGM

## 🛠 技术栈

- **纯前端单文件**：原生 HTML + CSS + JavaScript + Canvas 2D，**无任何第三方依赖 / 无外部资源请求**
- **固定时间步**：requestAnimationFrame + 累加器，逻辑 tick 与渲染插值分离
- **持久化**：浏览器 localStorage（进度 / 存档 / 蛇币 / 商店 / 成就 / 皮肤），无后端 / 无数据库
- **部署**：Node 原生零依赖静态服务（仅绑 127.0.0.1）+ Cloudflare 命名隧道；每请求直读原件即时生效，ETag/Last-Modified 304 + gzip + CSP + HSTS + http→308

## 🚀 本地运行

直接用浏览器打开 `index.html` 即可游玩（单文件，无需构建 / 无需服务器）。

如需本地静态服务，任意静态服务器均可，例如：

```bash
npx serve .
# 或 python -m http.server 8080
```

## 🧪 测试

`tests/headless-test.cjs` 共 **332 项**断言通过（Node `vm` + DOM 桩无头测试，零依赖）：

```bash
node tests/headless-test.cjs
```

覆盖：随机游走零崩溃 / 地图镜头 / 冲刺进化 / 迷雾探索 / 时间回溯快照恢复 / 幽灵回放 / 基因突变草稿与叠加 / 蛇币商店购买与效果 / 存档 v11 兼容 / 成就 / HUD / 战绩卡渲染。

## 🔒 安全说明

- 纯客户端游戏，**无后端 / 无网络请求 / 无密钥**；所有进度仅存浏览器 localStorage
- 仓库不含任何部署路径 / 访问码 / 个人数据；在线站与仓库副本均为同一份纯净单文件

## 📄 License

[MIT](LICENSE) © 2026 叶宥宏 (yeyh0424)