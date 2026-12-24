# 来源与许可

- [onimaxxing Save Editor](https://onimaxxing.com/save-editor/) 的公开功能说明用于规划地图、对象、星图及日报功能。
- [Duplicity 2](https://saveeditor.vercel.app/) 的公开功能说明用于规划分类编辑、批量操作、撤销和 ZIP 交换。该站致谢 [RoboPhred 的原版 Duplicity](https://github.com/RoboPhred/oni-duplicity)。
- 未确认以上两个网站当前实现的再分发授权。本项目没有引入它们的源代码、文案、图像、字体或打包产物，不将原版项目许可证推定为衍生网站许可证。
- [oni-save-parser](https://github.com/RoboPhred/oni-save-parser) 14.0.1，Copyright (c) 2018 RoboPhred，MIT。参考 KSerialization 类型编号及对象结构，skills.mjs 的基础技能列表来自该版本的 lib/save-structure/const-data/skills/skills.js，elements.mjs 的元素名称与编号由该版本 lib/save-structure/const-data/template-enumerations/sim-hashes.js 转换。完整许可见 [LICENSE-parser.txt](LICENSE-parser.txt)。
- 浏览器测试调用 [Playwright](https://github.com/microsoft/playwright) 1.56.1（Apache-2.0），仅在 CI 安装。CI 调用 GitHub 官方 Actions [checkout](https://github.com/actions/checkout)、[setup-node](https://github.com/actions/setup-node)、[configure-pages](https://github.com/actions/configure-pages)、[upload-artifact](https://github.com/actions/upload-artifact)、[upload-pages-artifact](https://github.com/actions/upload-pages-artifact)、[deploy-pages](https://github.com/actions/deploy-pages)，不随网页分发。
- Oxygen Not Included 及相关标识属于 Klei Entertainment。独立社区工具，与 Klei 及以上网站无隶属关系。地图使用游戏图标及程序绘制的地形。测试存档不随项目发布。

## 游戏图像与建筑尺寸

GitHub Actions 从 [Blueprint Not Included 固定版本](https://github.com/blueprintnotincluded/blueprintnotincluded/tree/fb5fe81985cd669511a01a1f7343810663b0b325/frontend/src/assets) 的 ui_image 目录读取游戏 PNG 图标，并从 database/database-2024.json 读取建筑占地。上游项目 Copyright (c) 2021 simonlourson，见 [MIT 许可](LICENSE-bpni.txt)。

游戏原画、角色、图标和标识权利归 Klei Entertainment。游戏素材依据 [Klei Player Creation Guidelines](https://support.klei.com/hc/en-us/articles/360029880791-Player-Creation-Guidelines) 用于免费的非官方社区工具，不属于项目 MIT 授权范围。不得由项目代码许可推断游戏素材可商用或独立再分发。

地图渲染使用同一固定版本的 connection_sprites、icon_parts、建筑占地、连接比例、接口偏移和元素物态数据。连接贴图按左、右、上、下四个方向组合。天然地形使用本项目绘制的连续纹理，不包含从 onimaxxing 提取的素材。
