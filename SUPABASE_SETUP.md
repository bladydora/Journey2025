# Supabase 数据库设置指南

## 1. 创建数据表

在 Supabase 控制台的 SQL Editor 中执行以下 SQL 创建 `leaderboard` 表：

```sql
-- 创建 leaderboard 表
CREATE TABLE IF NOT EXISTS leaderboard (
  id BIGSERIAL PRIMARY KEY,
  nickname TEXT NOT NULL,
  score INTEGER NOT NULL,
  company TEXT,
  comment TEXT,
  device_id TEXT NOT NULL,  -- 设备指纹（用于每日限额）
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_leaderboard_score ON leaderboard(score DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_created_at ON leaderboard(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_leaderboard_device_id ON leaderboard(device_id);
CREATE INDEX IF NOT EXISTS idx_leaderboard_device_created ON leaderboard(device_id, created_at DESC);
```

**注意**：如果表已存在但没有 `device_id` 字段，需要执行以下 SQL 添加字段：

```sql
-- 为已存在的表添加 device_id 字段
ALTER TABLE leaderboard ADD COLUMN IF NOT EXISTS device_id TEXT;

-- 为已有记录设置默认值（可选，仅用于迁移）
UPDATE leaderboard SET device_id = 'legacy_' || id::TEXT WHERE device_id IS NULL;

-- 将 device_id 设为必填（可选，建议执行）
ALTER TABLE leaderboard ALTER COLUMN device_id SET NOT NULL;
```

## 2. 设置 Row Level Security (RLS) 策略

### 2.1 启用 RLS

```sql
-- 启用 RLS
ALTER TABLE leaderboard ENABLE ROW LEVEL SECURITY;
```

### 2.2 创建策略（允许所有人读取和插入）

```sql
-- 允许所有人读取排行榜（前 100 名）
CREATE POLICY "Allow public read access"
ON leaderboard
FOR SELECT
TO public
USING (true);

-- 允许所有人插入新记录
CREATE POLICY "Allow public insert access"
ON leaderboard
FOR INSERT
TO public
WITH CHECK (true);
```

## 3. 验证配置

1. 在 Supabase 控制台的 **Table Editor** 中应该能看到 `leaderboard` 表
2. 表结构应包含：`id`, `nickname`, `score`, `company`, `comment`, `device_id`, `created_at`
3. 在 **Authentication** -> **Policies** 中确认 RLS 策略已创建

## 3.1 功能说明

- **设备指纹 (Device ID)**：每个用户首次访问时会自动生成 UUID 并存储在 `localStorage` 中
- **每日限额**：每个设备每天最多可提交 1000 次成绩（基于 `device_id` 和 `created_at` 查询）
- **自动保存昵称**：用户首次输入昵称后会自动保存到 `localStorage`，下次自动使用

## 4. 常见问题排查

### 问题：提交失败，提示表不存在
- **解决**：执行步骤 1 的 SQL 创建表

### 问题：提交失败，提示权限不足
- **解决**：执行步骤 2 的 SQL 设置 RLS 策略

### 问题：环境变量未加载
- **解决**：
  1. 确认 `.env` 文件在项目根目录
  2. 确认变量名以 `VITE_` 开头
  3. 重启开发服务器（`npm run dev`）

### 问题：如何查看详细错误
- 打开浏览器开发者工具（F12）-> Console 标签
- 查看以 `[Leaderboard]` 开头的错误日志

