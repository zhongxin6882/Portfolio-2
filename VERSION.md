# CENTER DESIGN — center-1.0

## 分支策略

| 分支 | 用途 |
| --- | --- |
| `main` | 正式发布主线，可持续开发 |
| `center-1.0` | 1.0 稳定快照，固定，不直接开发 |
| `rollback/center-1.0` | 1.0 工程整理前的稳定回滚基线 |

当前稳定版基于已上线并通过回归的提交 `611c80c2669d8fddc4ef7a7d010f6ddee9144d4f`，README 和版本说明更新不改变网站代码。回滚基线为 `79b7c533c6bf9de90d4656da5ebd8cf71e43fe41`，包含 Graphic 及 150 张原图的版本。

旧分支清理前已另行导出增量 Git bundle，保留主线未包含的提交；可在具有完整主线历史的本地 Git 仓库验证并恢复。旧版分支不再作为发布入口。

## 回滚方法

1. 核对线上 release.json 和回退目标。
2. 从 `center-1.0` 或 `rollback/center-1.0` 创建恢复工作分支，经审查后合并到 main。
3. 运行构建、资源验证和桌面/手机回归；确认 Pages 部署成功。不要强制重置 main。

## 正式站与预览站发布校验

发布采用以下强制顺序，不因变更较小而跳步：

1. 备份当前稳定版本：核对线上 SHA，为发布基线创建独立备份分支；不覆盖旧快照。
2. 独立开发分支修改：从最新 main 创建候选分支，仅修改任务范围内文件。
3. 全站功能回归测试：构建、资源验证及 Work、About、Playground、Contact、跨页导航、音频、滚动、菜单等测试。
4. PC、移动端视觉验收：检查关键页面截图、图片比例、交互状态、视频转场，自动断言不能代替视觉检查。
5. 预览站发布与确认：独立预览仓库从候选源码的完整 SHA 构建；核对线上 release.json，并取得用户确认。
6. 正式站发布：确认后将已验收候选提交合并到 main，等待生产 Actions 成功；未通过检查不发布。
7. 线上复查与版本记录：核对实际页面及 release.json，记录基线、候选、正式 SHA、测试结果与未验收事项。

正式站与预览站基路径为 /Portfolio-2/ 和 /Portfolio-2-Preview/；预览仓库独立部署，不会写入正式仓库。正式上线后应同步预览与正式站源码版本。

```bash
npm run build
node scripts/verify-build-layout.mjs
node scripts/verify-global-brand.mjs
node scripts/verify-work-release.mjs
# 两站均部署后，以目标源码 SHA 验证同步
node scripts/verify-release-parity.mjs <source-commit-sha>
```

发布必须验证 Actions 结果与线上版本，而非仅凭提交状态。
