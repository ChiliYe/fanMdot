# 软焦点系统

软焦点系统在不依赖 DOM 或 UI 框架的情况下，管理焦点对象及其在不同方向组合中的连接。
同一对象可以分别加入多个方向组合；每个组合里的方向关系独立注册、查询和切换。

## 类型

- `Focusable`：焦点对象，必须实现 `onFocus()` 和 `onBlur()`。
- `DirectionPair`：一组两个方向名的只读元组，例如 `["left", "right"]`。
- `DirectionMap`：至少包含一个 `DirectionPair` 的方向组合列表。
- `DirectionGroup<Directions>`：配置中某一方向组合的类型联合。
- `DirectionOf<Directions>`：所有组合中的方向名联合。
- `SoftFocusContract<Directions>`：管理器 API 契约。
- `DefaultSoftFocus<Directions>`：默认实现；值导出 `SoftFocus` 是其别名。

`DirectionPair` 仅声明一组可用方向，不隐含前驱、后继或反向关系。对象与方向组合的关系
也不会自动创建：调用方对每个对象分别调用 `register(item, group)` 加入组合。

## API

| API | 作用 |
| --- | --- |
| `new DefaultSoftFocus(directionGroups)` | 创建管理器。方向名称在所有组合中必须唯一，至少配置一组。 |
| `focused` | 当前焦点对象；未聚焦时为 `null`。 |
| `activeGroup` | 最近一次聚焦或方向切换所处的方向组合；未聚焦时为 `null`。 |
| `register(item, group?)` | 注册对象；传组合时同时加入该组合。同一对象可多次注册到不同组合。 |
| `getGroups(item)` | 返回对象当前加入的所有方向组合。未注册时返回空数组。 |
| `getNeighbors(item, group)` | 返回该对象在指定组合中的 `{ previous, next }`；依据组合第一个/第二个方向上的显式连接。 |
| `registerDirection(target1, target2, direction)` | 注册 `target1` 沿方向移动到 `target2` 的单向连接；两端都须加入包含该方向的组合。 |
| `unregisterDirection(from, direction)` | 移除指定出边。 |
| `focus(item, group?)` | 聚焦对象；可指定其一个已加入的组合作为活动组合。 |
| `move(direction)` | 沿当前焦点对象已注册的方向连接切换焦点和活动组合。未连接时返回 `false`。 |
| `removeFromAllGroups(item)` | 将对象从所有组合中移除，并在各组合中连接其前驱和后继；同时释放对象引用。 |
| `remove(item)` / `unregister(item)` | `removeFromAllGroups(item)` 的兼容别名。 |
| `clear()` | 清除当前焦点。 |

对同一对象和组合重复注册返回 `false`；新注册返回 `true`。仅 `register(item)` 会将对象
登记到管理器但不加入任何组合，后续可逐组调用 `register(item, group)`。方向名称未配置
会抛出 `TypeError`。`removeFromAllGroups` 只对已登记对象成功，并且只在移除对象当前有
焦点时调用 `onBlur()`。

## 独立加入与切换

```ts
import { DefaultSoftFocus, type Focusable } from "./lib";

const horizontal = ["left", "right"] as const;
const vertical = ["up", "down"] as const;
const focus = new DefaultSoftFocus([horizontal, vertical]);

const menu: Focusable = {
  onFocus() {},
  onBlur() {},
};
const settings: Focusable = {
  onFocus() {},
  onBlur() {},
};
const help: Focusable = {
  onFocus() {},
  onBlur() {},
};

focus.register(menu, horizontal);
focus.register(menu, vertical);
focus.register(settings, horizontal);
focus.register(settings, vertical);
focus.register(help, vertical);

focus.registerDirection(menu, settings, "right");
focus.registerDirection(settings, menu, "left");
focus.registerDirection(menu, help, "down");

focus.getGroups(menu); // [horizontal, vertical]
focus.getNeighbors(menu, horizontal); // { previous: null, next: settings }

focus.focus(menu, horizontal);
focus.move("down"); // help，活动组合切换为 vertical
focus.activeGroup; // vertical
```

组合成员关系彼此独立。对象加入 `horizontal` 不代表它加入 `vertical`；若要从 `menu`
沿 `down` 移到 `help`，两端必须都加入 `vertical`，且显式注册该方向连接，参数顺序为
`(起点对象, 目标对象, 方向)`。同一对象可以在多个组合中独立维护方向出边。

## 退出所有组合并连接邻居

```ts
focus.removeFromAllGroups(menu);
```

对对象加入的每个组合，管理器读取该对象第一个方向（前驱）和第二个方向（后继）的连接。
若两端都存在，则将前驱的第二方向连接到后继、后继的第一方向连接回前驱；再移除对象及
其所有出入边和组合成员关系。若只有一侧邻居，则移除该侧指向被移除对象的连接。对象
销毁时使用此方法；GC 由运行时决定，调用方也必须释放对对象的引用。

生命周期回调同步执行。回调抛错会传给调用方；移除操作在调用 `onBlur()` 前已完成引用
和连接清理。

管理器不会自行监听键盘或操作 DOM。由应用事件层把按键映射到 `move(direction)`；自定义
实现可实现 `SoftFocusContract<Directions>`，替换默认实现时保持上述方法语义。
