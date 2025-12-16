# 3D 寻宝游戏

一个轻量级的移动端3D寻宝游戏，使用 React Three Fiber 开发。

## 功能特性

- 🎮 点击地面移动（Tap-to-Move）
- 🧩 收集2个拼图
- ✉️ 完成后的信封动画
- 📱 移动端优化（iOS/Android）

## 技术栈

- React + Vite
- @react-three/fiber
- @react-three/drei
- Zustand (状态管理)
- Three.js

## 安装与运行

```bash
npm install
npm run dev
```

## 项目结构

```
src/
  ├── App.jsx          # 主应用组件
  ├── Scene.tsx        # 3D场景和游戏逻辑
  ├── store.js         # Zustand状态管理
  ├── main.jsx         # 入口文件
  └── App.css          # 样式文件
```

## 核心实现

### 移动逻辑

使用 `Vector3.lerp` 实现平滑移动，无需物理引擎：

```javascript
currentPos.lerp(targetPos, speed * delta)
```

### 点击检测

通过地面的 `onClick` 和 `onPointerDown` 事件获取点击坐标：

```javascript
const handleGroundClick = (e) => {
  const point = e.point
  targetPosition.current.set(point.x, 0.5, point.z)
}
```

