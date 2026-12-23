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

正式与预览站均从 main 构建，基路径分别为 /Portfolio-2/ 和 /Portfolio-2-Preview/。预览部署由独立仓库触发，不会写入正式仓库。

```bash
npm run build
node scripts/verify-build-layout.mjs
node scripts/verify-global-brand.mjs
node scripts/verify-work-release.mjs
# 两站均部署后，以目标源码 SHA 验证同步
node scripts/verify-release-parity.mjs <source-commit-sha>
```

发布必须验证 Actions 结果与线上版本，而非仅凭提交状态。
