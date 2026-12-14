# 潮汐花园 · Tide Garden

**[在线试玩 ↗](https://chaojituoluking.github.io/tide-garden/)**　·　[下载源码 ZIP](https://github.com/ChaoJiTuoLuKING/tide-garden/archive/refs/heads/main.zip)　·　[本地运行](#本地运行)

还记得小时候在沙滩上挖水渠，最后一铲挖下去，水一下子流过来的那一刻吗？

在《潮汐花园》里，你可以把山顶湖接到海边，也可以让河流拐个弯，去浇一朵花。三座海岛、一片梯田，随手挖，慢慢玩。

<p align="center">
  <a href="https://chaojituoluking.github.io/tide-garden/"><img src="docs/cover.png" width="30%" alt="潮汐花园插画封面，驼鹿在沙地上挖水渠"></a>
  <a href="https://chaojituoluking.github.io/tide-garden/"><img src="docs/gameplay.jpg" width="64%" alt="风铃浅湾实机画面，挖通山顶湖后，两级瀑布上方出现彩虹"></a>
</p>

## 从第一铲开始

1. 打开[风铃浅湾](https://chaojituoluking.github.io/tide-garden/)，默认就能挖河。从山顶湖的水里起笔，顺着浅色干沟向下拖到风车旁的水潭，看看水雾里会出现什么。
2. 从水潭再挖一条支流，一直拖到花苞脚下。等花开了，试着把另外两朵也浇开。点左上角「自由造景」可以开启三朵花挑战。
3. 用「筑堤」截住水流，再换「地形」挖个缺口。看看水往哪里走，能不能让木轮转起来？

每座海岛都有八项发现。点「发现」查看线索，也可以沿着沙滩找彩贝、在菜地里收南瓜，或挖一条通往大海的航道。

用顶部箭头切换 **风铃浅湾、樱雨小洲、暮光灯岬、云岭梯田**。从风铃浅湾向左切一次就到第四张地图。点「云岭梯田」挖渠灌田、插秧收稻，点「河畔建村」修路、盖房、建磨坊。

### 操作

| 想做什么 | 电脑 | 手机或平板 |
| --- | --- | --- |
| 挖河、筑堤、种树 | 选工具，按住左键拖动 | 选工具，单指拖动 |
| 调整工具 | 再点当前工具，选择笔刷或子工具 | 同左 |
| 旋转视角 | 按住右键拖动 | 选「视角」后单指拖动 |
| 平移和缩放 | Shift + 拖动、滚轮 | 双指拖动、捏合 |
| 撤销 | Ctrl / ⌘ + Z 或右上角撤销 | 点右上角撤销 |

需要支持 WebGL 2 的浏览器。手机内置浏览器打不开时，可以复制试玩链接到 Safari 或 Chrome。声音默认关闭，点右上角喇叭开启。

改造和发现保存在当前浏览器的本地存储中，不跨设备同步。回到海岛时会按地形重新计算水流。重置只影响当前地图，梯田和河畔村共用一份存档。

## 本地运行

准备 Node.js 22.12+ 和 npm，推荐 Node.js 24。下载 ZIP 并解压后在项目目录执行最后两条命令，或用 Git 克隆。

```sh
git clone https://github.com/ChaoJiTuoLuKING/tide-garden.git
cd tide-garden
npm ci
npm run dev
```

按终端提示打开开发地址，默认是 <http://127.0.0.1:5180/>。无需后端、账号或 API 密钥。

| 命令 | 用途 |
| --- | --- |
| `npm run check` | TypeScript 类型检查和 Vitest 测试 |
| `npm run build` | 构建静态站点到 `dist/` |
| `npm run preview` | 本地预览构建结果，默认端口 6180 |

### 发布自己的试玩页

Fork 后，在仓库的 **Settings → Pages → Build and deployment** 中选择 **GitHub Actions**。在 **Actions** 里运行 **Deploy GitHub Pages**，之后推送到 `main` 会自动测试、构建并发布 `dist/`。如果修改了用户名或仓库名，记得更新 README 中的链接。

## 想改玩法，从哪里看起？

场景和音效由程序生成。React 负责工具栏，Three.js 渲染岛屿，GSAP 负责镜头过渡。海岛在 281 × 281 的网格上记录地形高度和水深，按相邻格水面高度差计算水流。筑堤会改变水路，潮汐是视觉效果，未模拟海水倒灌或泥沙冲蚀。

| 要改的内容 | 源码入口 |
| --- | --- |
| 山顶湖、花苞位置、海岛配色 | [scene.ts](src/config/scene.ts) |
| 挖沙、堆山、蓄水和分流 | [land.ts](src/features/land.ts) · [flow.ts](src/features/flow.ts) |
| 海面、瀑布和笔刷光圈 | [surface.ts](src/features/surface.ts) · [cascade.ts](src/features/cascade.ts) · [halo.ts](src/features/halo.ts) |
| 花开、彩虹、收获与出海 | [discovery.ts](src/features/discovery.ts) · [surprises.ts](src/features/surprises.ts) · [harvest.ts](src/features/harvest.ts) · [voyage.ts](src/features/voyage.ts) |
| 种稻、建村和村民寻路 | [terraces/](src/terraces/) |
| 交互、镜头、存档与回放 | [App.tsx](src/app/App.tsx) · [createScene.ts](src/scene/createScene.ts) |
| 水流、地形和村庄的回归测试 | [tests/](tests/) |

### 复刻核心玩法的提示词

下面是按成品整理的简版提示词。可以先做单岛原型，再逐步加玩法。

> 用 Three.js 和 TypeScript 做一个俯视角 3D 挖沙引水小游戏。浅蓝海水围绕一座有高差的沙滩小岛，山顶有湖，中间是红顶风车和干涸的沟谷，沙滩上有三朵花苞。玩家用鼠标或手指拖动圆形笔刷降低地形，挖通湖岸后，水从高处沿沟谷逐级跌落。用高度网格记录地面和水深，按水面高差计算相邻格流量，不能让水穿墙或无故上坡。筑堤后上游蓄水，挖开缺口后重新分流。第一段瀑布有水时在水雾里出现彩虹，花苞碰到水会开花，引来蝴蝶。保留撤销、重置、缩放和本地存档。用圆润的低多边形造型、明亮的草地和清透的水面，让玩家看清每一铲对水路的影响。

## 许可与致谢

- 本项目原创代码按 [MIT 许可证](LICENSE) 开源。封面插画及其中的驼鹿形象用于项目展示，不包含在代码授权内。
- 梯田村庄的网格、寻路和部分村民行为改编自 Derek Yao 和贡献者的 [Little City](https://github.com/yaoderek/littlecity)。[原始 MIT 许可](public/littlecity-LICENSE.txt)随项目保留，来源见 [navigation.ts](src/terraces/navigation.ts) 和 [littlecity.ts](src/terraces/littlecity.ts)。
- 第三方依赖各自遵循其许可，包括 [GSAP](https://gsap.com/standard-license/)。构建时会生成 [依赖许可清单](https://chaojituoluking.github.io/tide-garden/THIRD-PARTY-LICENSES.md)。
