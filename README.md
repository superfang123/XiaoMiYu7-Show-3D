# Xiaomi YU7 Max 3D 展厅

基于 Three.js 的静态车型展厅，支持查看 YU7 Max 外观和驾驶舱、切换车漆，以及为四轮同步选择轮毂款式和饰面颜色。

## 效果示例

![YU7 展厅实录画面轮播，依次展示整车、车身、原装轮毂、五辐轮毂、八辐彩环和驾驶舱](docs/showcase/showroom.gif)

GIF 由实际网页截图制作，循环展示整车、轮毂选装和驾驶舱。

| 整车外观 | 八辐彩环 | 驾驶舱 |
| --- | --- | --- |
| ![YU7 整车外观](docs/showcase/exterior.webp) | ![八辐彩环选装界面](docs/showcase/wheels.webp) | ![YU7 驾驶舱](docs/showcase/interior.webp) |

## 本地运行

在仓库根目录运行以下命令。

```sh
python -m http.server 8778
```

[打开本地展厅](http://localhost:8778/)

## 署名与资源来源

- **展厅代码与交互**沿用 Zihium 的 SU7 3D 展厅，最初源自 Gamemcu 团队项目。转载、引用或二次发布时请保留上游仓库链接和作者署名。[Zihium/su7-3D](https://github.com/Zihium/su7-3D) · [Gamemcu](https://www.gamemcu.com) · [原项目演示](https://www.bilibili.com/video/BV18x4y1m7Km/)
- **SU7 Ultra 模型**由 Sketchfab 创作者 ddiaz-design 提供，模型版权归原作者。**Ultra 警车涂装**由上游项目作者原创。[ddiaz-design](https://sketchfab.com/ddiaz-design) · [上游版权声明原文](docs/UPSTREAM-NOTICES.md)
- **YU7 Max 车模与选装轮毂**依据用户提供的实拍照片、车型视频、轮毂和内饰参考，在 Blender 中建模并导出。金属拉丝、胎纹及皮革细节使用生成的材质贴图。座舱中控屏画面取自用户提供的内饰参考照片。
- **预览图与 GIF**截取自本仓库的网页展厅。

仓库原有许可证与上游 MIT 版权声明均保留。第三方模型、图片和涂装的权利归相应权利人。上游关于商业展示和授权的要求见声明原文。[仓库许可证](LICENSE) · [上游 MIT 版权声明](LICENSE-upstream) · [上游署名与版权声明](docs/UPSTREAM-NOTICES.md)
