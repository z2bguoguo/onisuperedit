# ONI SuperEdit

[![CI](https://github.com/z2bguoguo/onisuperedit/actions/workflows/pages.yml/badge.svg)](https://github.com/z2bguoguo/onisuperedit/actions/workflows/pages.yml)
[![License: MIT](https://img.shields.io/badge/code-MIT-blue.svg)](LICENSE)

《缺氧》（Oxygen Not Included）的非官方存档编辑器。支持在浏览器中查看地图、修改复制人和建筑、批量处理工程，并导出新的存档文件。解析、编辑和压缩均在本机执行，无需上传存档。

[在线编辑器](https://z2bguoguo.github.io/onisuperedit/) · [构建记录](https://github.com/z2bguoguo/onisuperedit/actions) · [问题反馈](https://github.com/z2bguoguo/onisuperedit/issues) · [第三方声明](docs/NOTICE.md)

> **兼容性**　当前验证范围为存档 7.39、SIMSAVE 15。实验功能可能影响游戏逻辑或模组状态。保留原档，用相同版本和模组加载导出的副本。

## 功能

| 模块 | 操作 |
| --- | --- |
| 地图 | 星球定位、框选、画笔、连通区域、同元素选择、地形复制、群系替换 |
| 环境 | 编辑元素、质量、温度、病菌、可见度和损伤 |
| 复制人 | 批量修改生理状态、属性、技能、特质、工作优先级、外观和服饰 |
| 建筑与工程 | 按类型分组、地图定位、修改建材、完成选区或全部挖掘和建造 |
| 资源与生态 | 编辑库存、物资、植物、动物及喷泉参数，查看待生成对象 |
| 殖民地 | 科技、日程、世界设置、日报图表和截图及 ZIP 回放 |
| 星图与迁移 | 查看六角星图、增加已有类型的目的地、在两个存档之间移植地形 |
| 文件 | SAV 和 ZIP 导入导出、撤销、重做、变更记录、分享副本 |

## 容器内容物

在“仓储”中勾选一个或多个容器，按容器添加物品、清空或查看明细。一个建筑可有多个独立容器。“库存明细”支持跨容器选择物品，修改共同字段、替换或移除所选记录。物品类型取自存档中的可用样本。数量使用内部单位，操作前请检查容量、过滤条件和配方。尚未验证所有建筑及模组的游戏内行为。

## 地图图层

打开地图默认定位打印舱。左侧切换选择工具，右上方控制图层，底部提供定位、生成和工程操作。选择地形后可以收起右侧面板，选区仍会保留。

常规视图隐藏管线。选择电力、水管、气管、自动化或运输查看单独的网络，白色表示输入、绿色表示输出。工程视图突出待建和待挖位置。打开“图层”可以组合显示地形、砖块、建筑、管线、动植物、复制人、喷泉和工程。对象选择仅作用于可见对象，地形编辑始终作用于选区内的模拟网格。

地图按存档中的连接方向选择对应的砖块或管线贴图。没有连接字段的对象按同类邻居判断。天然矿层使用程序绘制的连续材质。接口位置根据建筑数据和朝向计算，不模拟网络流量。

## 使用

1. 打开编辑器，选择或拖入存档。Windows 默认存档目录为 `%USERPROFILE%\Documents\Klei\OxygenNotIncluded` 下的 `save_files` 和 `cloud_save_files`。
2. 选择分类和对象。勾选分组可选中组内全部结果，展开分组可单独选择或定位。切换分类时清空选择。
3. 在右侧选择共同字段，输入新值并应用。例如，选中多名复制人后修改压力，其余属性保留。
4. 选择 **导出副本**，将生成的文件放入殖民地目录，在游戏中加载并检查。

| 操作 | 快捷键 |
| --- | --- |
| 地图缩放、平移 | 滚轮、右键拖动 |
| 追加、移除选区 | Shift、Alt |
| 搜索当前列表 | Ctrl + K |
| 撤销、重做 | Ctrl + Z、Ctrl + Y |

分享链接包含完整存档数据。较大的存档会导出为分享文本，接收方可将文本文件拖入编辑器。仅向可信接收方分享。关闭页面后编辑历史会清空。

## 实验功能

- **工程完工** 会清除挖掘格，不产生掉落物。建造会移除工地库存，缺料不从其他仓库扣除。设备默认组件由游戏初始化。
- **生成、移动和删除** 以对象锚点为准。生成使用当前存档中已有的类型，不复制网络身份、运行状态和库存。多格占地、引用、支撑和管线需要在游戏中确认。
- **跨存档迁移** 使用目标版本的存档作为底档。两个星球按左下角对齐，取重叠区域，保留目标建筑锚点和未识别元素位置。目标复制人、科技、星图和 DLC 配置保留。暂不支持整档 DLC 转换。
- **高级字段** 不自动推断科技前置、互斥特质、完整喷泉范围或模组规则。导出时的二进制回读不能代替游戏内验证。

## 本地运行

从成功的 Actions 构建下载 `ONI-SuperEdit`，解压后在目录中运行以下命令。

```sh
python -m http.server 8000 --bind 127.0.0.1
```

打开 [http://127.0.0.1:8000](http://127.0.0.1:8000)。使用源码时，运行 `python -m http.server 8000 --directory docs`。源码默认不包含游戏图像，完整构建使用下列步骤。

## 开发与测试

需要 Node.js 24、Git 和 Chrome。构建脚本从固定版本提取游戏图标和建筑尺寸，不执行上游项目代码。

```sh
git clone --filter=blob:none --no-checkout https://github.com/blueprintnotincluded/blueprintnotincluded.git upstream
git -C upstream sparse-checkout set frontend/src/assets/ui_image frontend/src/assets/connection_sprites frontend/src/assets/icon_parts frontend/src/assets/database
git -C upstream checkout fb5fe81985cd669511a01a1f7343810663b0b325
node scripts/assets.mjs upstream/frontend/src/assets
node tests/regression.mjs
npm install --no-save --ignore-scripts playwright@1.56.1
node tests/browser.mjs
```

`tests/fixture.mjs` 生成合成测试数据。真实存档不纳入版本控制。使用原始回归样本时可运行 `node tests/regression.mjs "路径.sav"`，该测试包含特定地图和对象数量断言。

## 部署

仓库公开并在 **Settings → Pages → Source** 选择 **GitHub Actions** 后，推送到 main 或手动运行 [Pages 工作流](.github/workflows/pages.yml)。工作流在仓库转为公开时也会触发。私有状态仅执行测试并生成构建产物。

## 贡献与许可

提交问题时请说明游戏版本、DLC、模组、浏览器和复现步骤。请勿在公开 Issue 中附上含个人信息的存档。

项目代码采用 [MIT 许可](LICENSE)。游戏素材归 Klei Entertainment 所有，使用范围见 [Player Creation Guidelines](https://support.klei.com/hc/en-us/articles/360029880791-Player-Creation-Guidelines)。本项目与 Klei Entertainment 无隶属关系。

功能设计参考 [onimaxxing](https://onimaxxing.com/save-editor/) 和 [Duplicity](https://saveeditor.vercel.app/)。存档格式、数据表和游戏图像来源见 [第三方声明](docs/NOTICE.md)。
