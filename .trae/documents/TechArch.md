## 1. 架构设计

```mermaid
flowchart TB
    subgraph UI层["React 界面层"]
        A1["顶部工具栏 Toolbar"]
        A2["日历视图 CalendarView（月/周）"]
        A3["事件弹窗 EventModal"]
        A4["冲突面板 ConflictPanel"]
        A5["找空闲弹窗 FreeSlotModal"]
        A6["参与者侧边栏 ParticipantSidebar"]
    end

    subgraph 状态层["Zustand Store"]
        B1["useCalendarStore（事件/参与者/当前视图日期）"]
    end

    subgraph 纯逻辑层["独立逻辑模块（无 UI 依赖）"]
        C1["recurrence.ts - 重复规则展开引擎"]
        C2["conflicts.ts - 冲突检测"]
        C3["freeSlots.ts - 空闲时段求交"]
        C4["types.ts - 共享类型定义"]
        C5["dateUtils.ts - 日期辅助函数"]
    end

    subgraph 存储层["本地持久化"]
        D1["localStorage（自动同步 Store）"]
        D2["JSON 导入/导出"]
    end

    UI层 --> 状态层
    状态层 --> 纯逻辑层
    状态层 --> 存储层
    纯逻辑层 --> C4
```

## 2. 技术描述
- **前端框架**：React@18 + TypeScript@5
- **构建工具**：Vite@6
- **样式方案**：Tailwind CSS@3
- **状态管理**：Zustand@5
- **图标库**：lucide-react
- **工具函数**：clsx、tailwind-merge
- **路由**：react-router-dom（单页面应用，当前仅首页，预留扩展）
- **测试框架**：Vitest@4（对纯逻辑模块做单元测试）
- **后端**：无，纯前端
- **数据存储**：浏览器 localStorage

## 3. 路由定义
| 路由 | 用途 |
|------|------|
| / | 主应用页面：日历 + 侧边栏 + 工具栏 |

## 4. 核心数据模型

### 4.1 类型定义（types.ts）

```mermaid
erDiagram
    PARTICIPANT ||--o{ EVENT : "assigned to"
    EVENT ||--o{ RECURRENCE_RULE : "has"
    EVENT ||--o{ EVENT_EXCEPTION : "has"
    EVENT ||--o{ EVENT_OVERRIDE : "has"

    PARTICIPANT {
        string id PK
        string name
        string color
    }

    EVENT {
        string id PK
        string title
        string color
        string[] participantIds
        datetime start
        datetime end
        boolean allDay
        string notes
        RECURRENCE_RULE recurrence
        EVENT_EXCEPTION[] exceptions
        EVENT_OVERRIDE[] overrides
    }

    RECURRENCE_RULE {
        string frequency "daily|weekly|monthly|yearly"
        number interval
        number[] byWeekday "0-6 周日到周六"
        string byMonthDay "如 '2nd Tuesday' 'last Friday'"
        string endType "never|count|until"
        number count
        datetime until
    }

    EVENT_EXCEPTION {
        date date "跳过的日期（YYYY-MM-DD）"
    }

    EVENT_OVERRIDE {
        string originalDate "被覆盖的原实例日期"
        datetime start "新的开始时间"
        datetime end "新的结束时间"
    }
```

### 4.2 重复规则展开引擎（recurrence.ts）
核心函数：`expandRecurrences(event, rangeStart, rangeEnd): EventInstance[]`

处理逻辑：
1. 根据 `frequency` + `interval` 生成候选时间点
2. 应用 `byWeekday` / `byMonthDay` 过滤
3. 应用 `endType`（count / until / never）裁剪
4. 处理月份天数不足的情况（如 1月31日按月重复，2月没有则跳过或回退到月末）
5. 应用 `exceptions`（跳过指定日期）
6. 应用 `overrides`（替换指定日期的起止时间）
7. 裁剪到查询范围 [rangeStart, rangeEnd]

### 4.3 冲突检测（conflicts.ts）
核心函数：`detectConflicts(instances: EventInstance[]): Conflict[]`
- 按参与者分组所有事件实例
- 对每个参与者按开始时间排序
- 线性扫描检测时间重叠（A.start < B.end && B.start < A.end）
- 每个冲突返回涉及的两个事件实例引用

### 4.4 空闲时段求交（freeSlots.ts）
核心函数：`findFreeSlots(participantIds, rangeStart, rangeEnd, durationMinutes): TimeSlot[]`
- 对每个参与者展开事件得到忙碌时段
- 对每个参与者的忙碌时段求并集（合并相邻/重叠）
- 对所有参与者的忙碌时段求整体并集
- 在查询范围内取补集得到空闲时段
- 筛选长度 ≥ durationMinutes 的时段

## 5. 目录结构

```
src/
├── types/
│   └── calendar.ts          # 所有核心类型定义
├── lib/
│   ├── dateUtils.ts         # 日期辅助函数（纯函数）
│   ├── recurrence.ts        # 重复规则展开引擎
│   ├── conflicts.ts         # 冲突检测
│   ├── freeSlots.ts         # 空闲时段求交
│   └── storage.ts           # localStorage 持久化 + JSON 导入导出
├── store/
│   └── useCalendarStore.ts  # Zustand store
├── components/
│   ├── Toolbar.tsx
│   ├── ParticipantSidebar.tsx
│   ├── ConflictPanel.tsx
│   ├── calendar/
│   │   ├── CalendarView.tsx    # 月/周视图切换容器
│   │   ├── MonthView.tsx
│   │   ├── WeekView.tsx
│   │   ├── EventBlock.tsx      # 单个事件色块（可拖拽）
│   │   └── GridCell.tsx
│   ├── EventModal.tsx
│   ├── RecurrenceEditor.tsx    # 重复规则表单
│   ├── FreeSlotModal.tsx
│   └── DataManagement.tsx      # 导入/导出/清空
├── hooks/
│   └── useDraggable.ts         # 拖拽自定义 Hook
├── pages/
│   └── Home.tsx
├── App.tsx
└── main.tsx

tests/
├── recurrence.test.ts
├── conflicts.test.ts
├── freeSlots.test.ts
└── dateUtils.test.ts
```

## 6. 测试策略
使用 Vitest 对 3 个核心纯逻辑模块进行单元测试：

| 模块 | 测试重点 |
|------|----------|
| recurrence.ts | 每月第二个周二、每月最后一个周五定位准确；无31号月份不凭空多出；按次数/截止日收尾正确；exception 和 override 正确生效；跨月跨年边界 |
| conflicts.ts | 两个事件完全重叠、部分重叠、首尾相接不算冲突；重复展开后的实例之间冲突；同参与者/不同参与者区分 |
| freeSlots.ts | 单人空闲正确；多人空闲求交正确；时长过滤正确；边界恰好满足的情况 |

所有测试要求：同一份输入多次运行结果完全一致（确定性）。
