# library：Supervisor-Skills 的原技能

这里的 10 个文件夹，取自 [Supervisor-Skills](https://github.com/HKUSTDial/Supervisor-Skills) 在提交 30759eb（2026-12-16）时 `skills/` 下的原技能，逐字节照搬，没有改动。它们不注册成命令，由 `skills/` 下的 `/duck-*` 包装命令读取。

- **只带这 10 个**：上游 `skills/` 下现在正好是这 10 个。外部作者贡献、放在上游 `others/` 下的技能（drawio-reconstruction、rebuttal-guidance）不带。
- **许可**：和上游一样，都是 CC BY-NC-SA 4.0，见 `LICENSES/README.md`。
- **要改做法**：改 `skills/` 下的包装命令，不改这里。上游更新时，整体同步过来。
