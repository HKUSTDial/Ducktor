// Tests for bin/duck.js and the hook commands that call it. No model calls here;
// the end-to-end runs with real models are in tests/e2e/.
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { spawnSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const duck = require('../bin/duck.js');
const HOOKS = JSON.parse(fs.readFileSync(path.join(ROOT, 'hooks', 'claude-codex-hooks.json'), 'utf8')).hooks;

// Every project folder a test makes is removed when the file's tests end.
const made = [];
test.after(() => {
  for (const dir of made) fs.rmSync(dir, { recursive: true, force: true });
});

function project(files = {}) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'duck-test-'));
  made.push(dir);
  for (const [rel, text] of Object.entries(files)) {
    const file = path.join(dir, rel);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, text);
  }
  return dir;
}

// Runs a hook command from hooks/claude-codex-hooks.json the way a host does: through sh,
// with the input JSON on stdin and only the environment we pass. The plugin data folder is a
// fresh temporary one unless the test sets it: without it the edit checkpoint's records fall
// back to ~/.local/state, and a test run must leave nothing in the home folder. A key set to
// null is left out, for the test of that fallback.
function runHook(event, env, stdin) {
  const command = HOOKS[event][0].hooks[0].command;
  const full = { PATH: process.env.PATH, CLAUDE_PLUGIN_DATA: project(), ...env };
  for (const key of Object.keys(full)) if (full[key] === null) delete full[key];
  return spawnSync('sh', ['-c', command], { input: stdin, env: full, encoding: 'utf8' });
}

test('modeOf reads the switch line in the forms students write', () => {
  const cases = [
    ['开关：quiet', 'quiet'], ['开关: off', 'off'], ['- 开关：OFF', 'off'], ['> 开关：quiet', 'quiet'],
    ['**开关**：off', 'off'], ['## 开关：off', 'off'], ['开关 = off', 'off'], ['开关：quiet（这周先静音）', 'quiet'],
    ['开关：关', 'off'], ['开关：关闭', 'off'], ['开关：静音', 'quiet'], ['开关：开', 'on'], ['开关：开启', 'on'],
    ['Switch: quiet', 'quiet'], ['switch: off', 'off'], ['- **Switch**: on', 'on'],
    ['﻿开关：quiet\r\n', 'quiet'], ['开关：on、quiet、off 三选一\n开关：off', 'off'],
    ['', 'unset'], ['# Ducktor 设定\n\n## 按类静音\n', 'unset'],
  ];
  for (const [config, mode] of cases) {
    assert.equal(duck.modeOf(config).mode, mode, JSON.stringify(config));
    assert.equal(duck.modeOf(config).note, null, JSON.stringify(config));
  }
  assert.deepEqual(duck.modeOf(null), { mode: 'unset', note: null });
});

test('modeOf treats an unknown value as not turned on and says so', () => {
  const { mode, note } = duck.modeOf('开关：offline');
  assert.equal(mode, 'unset');
  assert.match(note, /offline/);
});

test('no config: only the idle note, no resident rules', () => {
  const text = duck.buildContext(project());
  assert.ok(text.startsWith(`Ducktor 插件根目录：${ROOT}`));
  assert.doesNotMatch(text, /# Ducktor 常驻规则/);
  assert.match(text, /没在这个项目开启/);
  // Every session in every project with the plugin pays this: keep it to the short note.
  // (2,509 characters on 2026-10-27, when the note also carried 东西在哪 and 每次都照做.)
  assert.ok(text.length < 900, `${text.length} characters`);
});

test('not turned on and off: the hook gives no rules, the commands carry the basics', () => {
  for (const config of [null, '开关：off\n']) {
    const text = duck.buildContext(project(config ? { '.duck/config.md': config } : {}));
    assert.doesNotMatch(text, /## 东西在哪|## 每次都照做|## 平时这样做/);
  }
  const core = fs.readFileSync(path.join(ROOT, 'rules', 'core.md'), 'utf8');
  const section = (title) => {
    const at = core.indexOf(`## ${title}\n`);
    const end = core.indexOf('\n## ', at + 1);
    return core.slice(at, end < 0 ? undefined : end).trim().replace(/^## /, '### ');
  };
  for (const name of fs.readdirSync(path.join(ROOT, 'skills')).filter((d) => d.startsWith('duck'))) {
    const text = fs.readFileSync(path.join(ROOT, 'skills', name, 'SKILL.md'), 'utf8');
    if (name === 'duck') {
      // The hub only lists, switches and routes; the command it picks carries the basics. It
      // keeps the rules it needs itself: Read for plugin files, Write/Edit for .duck/ (and say so
      // when a write failed), the student's language, no em-dash, the git note, the Codex form of
      // /duck-xxx, and that quiet still asks first. When the student has only typed a command,
      // the language comes from the project it listed (the student's notes and .duck/, not the
      // paper or README), and the git note only follows a .git folder it listed: in 0.2.3 a
      // first "/duck on" got a Chinese config for an English student, and twice a git note in a
      // project with no .git. The notes are read for the language only: without that line, 3 of
      // 10 probe replies to a bare "/duck on" discussed what the notes said.
      assert.ok(!text.includes('<!-- basics:start -->'), 'duck: no basics block');
      assert.match(text, /用 Read 读，不用 cat/, 'duck: Read for plugin files');
      assert.match(text, /Write、Edit），不用 echo/, 'duck: Write and Edit for .duck/');
      assert.match(text, /下面写给学生的话、表和新建的 config\.md 都用学生的语言/, 'duck: the student\'s language, config.md too');
      assert.match(text, /还没写过别的话[^\n]*先列一次项目根目录[^\n]*学生自己的笔记/, 'duck: list the project before picking the language');
      assert.match(text, /论文和 README 不算/, 'duck: the paper and README do not set the language');
      assert.match(text, /读这些只为定语言，这一轮不评论里面的内容/, 'duck: the notes are read for the language only');
      assert.match(text, /^菜单用什么语言，照开头那一段定。$/m, 'duck: the menu follows the same language rule');
      assert.match(text, /写进 \.duck\/ 的文字不用破折号/, 'duck: no em-dash in .duck/');
      assert.match(text, /\.git\/info\/exclude/, 'duck: the git note when .duck/ is first made');
      assert.match(text, /列出了 \.git 文件夹时再说[^\n]*没列出 \.git 就不提 git/, 'duck: the git note only after a listed .git');
      assert.match(text, /没写成就照实说/, 'duck: say so when a write failed');
      assert.match(text, /在 Codex 里对学生写成 \$duck:duck-xxx/, 'duck: the Codex form of /duck-xxx');
      assert.match(text, /- quiet：照样先问/, 'duck: quiet still asks first');
      // The block must not come back without its markers either.
      assert.doesNotMatch(text, /^##+ 先记住的规矩|^### (东西在哪|每次都照做)/m, 'duck: no copy of the basics');
      continue;
    }
    // Copied whole from core.md, so a command in a project that has not turned Ducktor on
    // still reads plugin files with Read, follows the every-time rules and explains the same way.
    assert.ok(text.includes(section('东西在哪')), `${name}: 东西在哪`);
    assert.ok(text.includes(section('每次都照做')), `${name}: 每次都照做`);
    assert.ok(text.includes(section('怎么讲')), `${name}: 怎么讲`);
    assert.match(text, /读文件用 Read：插件放行了插件根目录下的 Read/, name);
    assert.match(text, /用学生的语言/, name);
    // The commands that run an original skill map the skill names it mentions to commands.
    if (!['duck-why', 'duck-learn', 'duck-notes', 'duck-skill'].includes(name)) assert.match(text, /deep-research → \/duck-survey/, name);
  }
});

test('a config without a switch line is not turned on, and is passed through', () => {
  const text = duck.buildContext(project({ '.duck/config.md': '# Ducktor 设定\n\n## 关掉的命令\nfigure\n' }));
  assert.doesNotMatch(text, /# Ducktor 常驻规则/);
  assert.match(text, /没在这个项目开启/);
  assert.match(text, /开关：没开启）/);
  assert.match(text, /figure/);
});

test('on: rules load', () => {
  const text = duck.buildContext(project({ '.duck/config.md': '开关：on\n' }));
  assert.match(text, /# Ducktor 常驻规则/);
  assert.doesNotMatch(text, /没在这个项目开启/);
});

test('quiet: rules load and the config is passed through', () => {
  const text = duck.buildContext(project({ '.duck/config.md': '# Ducktor 设定\n\n开关：quiet\n' }));
  assert.match(text, /# Ducktor 常驻规则/);
  assert.match(text, /开关：quiet）/);
});

test('off: the same as not turned on', () => {
  const off = duck.buildContext(project({ '.duck/config.md': '开关：off\n' }));
  assert.doesNotMatch(off, /# Ducktor 常驻规则/);
  assert.match(off, /没在这个项目开启/);
  assert.match(off, /开关：off，和没开启一样）/);
  const idle = duck.buildContext(project({ '.duck/config.md': '# Ducktor 设定\n' }));
  // Same note and basics; only the config line differs.
  assert.equal(off.split('\n\n项目的 .duck/config.md')[0], idle.split('\n\n项目的 .duck/config.md')[0]);
});

test('an unknown switch value is reported to the AI and does not turn the duck on', () => {
  const text = duck.buildContext(project({ '.duck/config.md': '开关：offline\n' }));
  assert.match(text, /只认 on、quiet、off/);
  assert.doesNotMatch(text, /# Ducktor 常驻规则/);
});

test("the student's copy of the rules wins over the plugin's", () => {
  const text = duck.buildContext(project({ '.duck/config.md': '开关：on\n', '.duck/skills/core.md': '# 我们组改过的规则\n' }));
  assert.match(text, /# 我们组改过的规则/);
  assert.doesNotMatch(text, /# Ducktor 常驻规则/);
  assert.match(text, /项目里的副本/);
  // A copy made before 「每次都照做」 existed gets that section from the plugin.
  assert.match(text, /## 每次都照做/);
  assert.match(text, /学生的副本里没有这一节/);
  const withSection = duck.buildContext(project({ '.duck/config.md': '开关：on\n', '.duck/skills/core.md': '# 改过的\n\n## 每次都照做\n- 我们自己的一条\n' }));
  assert.equal(withSection.match(/## 每次都照做/g).length, 1);
  // Saved on Windows (CRLF), or with the heading as the last line: still found once.
  for (const copy of ['# 改过的\r\n\r\n## 每次都照做\r\n- 我们自己的一条\r\n', '# 改过的\n\n## 每次都照做']) {
    const text = duck.buildContext(project({ '.duck/config.md': '开关：on\r\n', '.duck/skills/core.md': copy }));
    assert.equal(text.match(/## 每次都照做/g).length, 1, JSON.stringify(copy));
    assert.doesNotMatch(text, /上面「每次都照做」一节来自插件原版/);
  }
  // A 0.2.0 copy has 「每次都照做」 but no 「怎么讲」 (new in 0.2.1): it gets that section, once.
  const old = duck.buildContext(project({ '.duck/config.md': '开关：on\n', '.duck/skills/core.md': '# 改过的\n\n## 每次都照做\n- 我们自己的一条\n' }));
  assert.equal(old.match(/^## 怎么讲/gm).length, 1);
  assert.match(old, /上面「怎么讲」一节来自插件原版/);
  const both = duck.buildContext(project({ '.duck/config.md': '开关：on\n', '.duck/skills/core.md': '# 改过的\n\n## 每次都照做\n- 一条\n\n## 怎么讲\n- 我们的讲法\n' }));
  assert.equal(both.match(/^## 怎么讲/gm).length, 1);
  assert.doesNotMatch(both, /学生的副本里没有这一节/);
});

test('a long config is cut and a non-UTF-8 config is flagged', () => {
  const long = duck.buildContext(project({ '.duck/config.md': `开关：on\n${'x'.repeat(5000)}` }));
  assert.match(long, /后面太长没放进来/);
  const dir = project();
  fs.mkdirSync(path.join(dir, '.duck'));
  fs.writeFileSync(path.join(dir, '.duck', 'config.md'), Buffer.from([0xbf, 0xaa, 0xb9, 0xd8, 0x3a, 0x6f, 0x66, 0x66]));
  assert.match(duck.buildContext(dir), /读不出的字节/);
});

test('「回复：短」 in the config is repeated in words, in every switch state', () => {
  for (const sw of ['', '开关：on\n', '开关：off\n']) {
    assert.match(duck.buildContext(project({ '.duck/config.md': `${sw}回复：短\n` })), /学生要过回复写短/);
    assert.match(duck.buildContext(project({ '.duck/config.md': `${sw}Reply: short\n` })), /学生要过回复写短/);
    assert.doesNotMatch(duck.buildContext(project({ '.duck/config.md': sw || '# Ducktor 设定\n' })), /学生要过回复写短/);
  }
});

test('an English config gets an English reminder to reply in English', () => {
  for (const sw of ['Switch: on\n', 'Switch: off\n', 'Switch: quiet\n']) {
    assert.match(duck.buildContext(project({ '.duck/config.md': `# Ducktor settings\n\n${sw}` })), /reply in English, the first reply/);
  }
  assert.doesNotMatch(duck.buildContext(project({ '.duck/config.md': '开关：on\n' })), /reply in English, the first reply/);
});

test('the injected text stays well under host limits', () => {
  // Claude Code caps additionalContext at 10,000 characters; Codex moves long context to a file.
  // Worst cases: on, the short-reply line (adds a sentence), an English config (adds one more),
  // unreadable bytes (one more), and a config cut at its limit. The plugin root path is counted
  // as 100 characters wherever the tests run, so the result does not depend on the checkout's
  // path. The limit went from 7000 to 7100 in 0.2.4 (user, 11-18), when core.md rule 1 and the
  // stop-after-asking line gained a sentence each.
  for (const head of ['开关：on\n回复：短\n', 'Switch: on\nReply: short\n', 'Switch: on\nReply: short\n\uFFFD']) {
    const text = duck.buildContext(project({ '.duck/config.md': `${head}${'x'.repeat(5000)}` }));
    const length = text.split(ROOT).join('x'.repeat(100)).length;
    assert.ok(length < 7100, `${length} characters`);
  }
});

test('Codex gets the whole injection: the session-start handler raises its context limit', () => {
  // Codex 0.172.0 gives the model about 2,500 tokens of each hook output and cuts the middle of
  // the rest (11-25, issue #1: the 0.2.4 injection was 3,639 to 3,715 tokens, and the middle of
  // core.md was cut). additionalContextLimit raises that threshold for this handler; Claude Code
  // ignores the field. Measured on 11-25: 3,644 tokens for a 5,797-character injection, about
  // 0.63 tokens per character, so the 7,100-character cap above is about 4,500 tokens.
  const handler = HOOKS.SessionStart[0].hooks[0];
  assert.ok(Number.isInteger(handler.additionalContextLimit), 'additionalContextLimit is set');
  assert.ok(handler.additionalContextLimit >= Math.ceil(7100 * 0.63), `${handler.additionalContextLimit} tokens`);
});

test('SessionStart hook: Claude Code environment', () => {
  const dir = project({ '.duck/config.md': '开关：quiet\n' });
  const run = runHook('SessionStart', { CLAUDE_PLUGIN_ROOT: ROOT }, JSON.stringify({ cwd: dir, source: 'startup' }));
  assert.equal(run.status, 0, run.stderr);
  const out = JSON.parse(run.stdout).hookSpecificOutput;
  assert.equal(out.hookEventName, 'SessionStart');
  assert.match(out.additionalContext, /开关：quiet）/);
});

test('SessionStart hook: after `cd paper` the project root still decides', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'paper/main.tex': 'x' });
  const run = runHook('SessionStart', { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PROJECT_DIR: dir }, JSON.stringify({ cwd: path.join(dir, 'paper'), source: 'compact' }));
  assert.match(JSON.parse(run.stdout).hookSpecificOutput.additionalContext, /# Ducktor 常驻规则/);
});

test('SessionStart hook: Codex sets only PLUGIN_ROOT', () => {
  const run = runHook('SessionStart', { PLUGIN_ROOT: ROOT }, JSON.stringify({ cwd: project() }));
  assert.equal(run.status, 0, run.stderr);
  assert.match(JSON.parse(run.stdout).hookSpecificOutput.additionalContext, /插件根目录/);
});

test('SessionStart hook: no plugin root gives a note, not a stack trace', () => {
  const run = runHook('SessionStart', {}, '{}');
  assert.equal(run.status, 0);
  assert.equal(run.stderr, '');
  assert.match(JSON.parse(run.stdout).hookSpecificOutput.additionalContext, /no plugin root/);
});

test('hooks with a plugin root that is not there: a note at session start, silence before tools', () => {
  const gone = path.join(project({}), 'gone');
  const start = runHook('SessionStart', { CLAUDE_PLUGIN_ROOT: gone }, '{}');
  assert.equal(start.status, 0);
  assert.equal(start.stderr, '');
  assert.match(JSON.parse(start.stdout).hookSpecificOutput.additionalContext, /could not load bin\/duck\.js/);
  const pre = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: gone }, JSON.stringify({ tool_name: 'Read', tool_input: { file_path: path.join(gone, 'x') } }));
  assert.equal(pre.status, 0);
  assert.equal(pre.stdout, '');
  assert.equal(pre.stderr, '');
});

test('SessionStart hook: bad stdin still produces context', () => {
  const run = runHook('SessionStart', { CLAUDE_PLUGIN_ROOT: ROOT }, 'not json');
  assert.equal(run.status, 0, run.stderr);
  assert.match(JSON.parse(run.stdout).hookSpecificOutput.additionalContext, /插件根目录/);
});

test('Cursor gets additional_context only', () => {
  const run = spawnSync(process.execPath, [path.join(ROOT, 'bin', 'duck.js'), 'session-start'], {
    input: JSON.stringify({ workspace_roots: [project({ '.duck/config.md': '开关：off\n' })] }),
    env: { PATH: process.env.PATH, CURSOR_PLUGIN_ROOT: ROOT },
    encoding: 'utf8',
  });
  const out = JSON.parse(run.stdout);
  assert.deepEqual(Object.keys(out), ['additional_context']);
  assert.match(out.additional_context, /没在这个项目开启/);
});

test('PreToolUse hook allows reads inside the plugin root only', () => {
  const allow = (file) => {
    const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT }, JSON.stringify({ tool_name: 'Read', tool_input: file }));
    assert.equal(run.status, 0, run.stderr);
    return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : null;
  };
  assert.equal(allow({ file_path: path.join(ROOT, 'library', 'paper-polish', 'SKILL.md') }), 'allow');
  assert.equal(allow({ path: path.join(ROOT, 'handbook') }), 'allow');
  assert.equal(allow({ file_path: path.join(ROOT, '..', 'outside.md') }), null);
  assert.equal(allow({ file_path: '/etc/hostname' }), null);
  assert.equal(allow({ pattern: '**/*.md' }), null);

  const allowTool = (tool, toolInput) => {
    const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT }, JSON.stringify({ tool_name: tool, tool_input: toolInput }));
    assert.equal(run.status, 0, run.stderr);
    return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : null;
  };
  assert.equal(allowTool('Glob', { pattern: '**/*.md', path: path.join(ROOT, 'library') }), 'allow');
  assert.equal(allowTool('Glob', { pattern: path.join(ROOT, 'library', '*', 'SKILL.md') }), 'allow');
  assert.equal(allowTool('Glob', { pattern: '../../**/*', path: path.join(ROOT, 'library') }), null);
  assert.equal(allowTool('Glob', { pattern: '{..,x}/**/*', path: path.join(ROOT, 'library') }), null);
  assert.equal(allowTool('Glob', { pattern: '{..,x}/**/*', path: ROOT }), null);
  assert.equal(allowTool('Grep', { pattern: 'polish', path: ROOT, glob: '{..,x}/*.md' }), null);
  assert.equal(allowTool('Glob', { pattern: '/etc/*', path: ROOT }), null);
  assert.equal(allowTool('Glob', { pattern: '~/.ssh/*', path: ROOT }), null);
  assert.equal(allowTool('Grep', { pattern: 'polish', path: ROOT, glob: '*.md' }), 'allow');
  assert.equal(allowTool('Grep', { pattern: 'polish', path: ROOT, glob: '../**/*.md' }), null);
  // Brace alternatives: relative ones stay inside the root; one that starts a new absolute
  // path, or has '~' anywhere, leaves it.
  assert.equal(allowTool('Glob', { pattern: '{library,handbook}/**/*.md', path: ROOT }), 'allow');
  assert.equal(allowTool('Grep', { pattern: 'polish', path: ROOT, glob: '*.{md,txt}' }), 'allow');
  assert.equal(allowTool('Glob', { pattern: '{/etc/*,x}', path: ROOT }), null);
  assert.equal(allowTool('Glob', { pattern: '{x, /etc/*}', path: ROOT }), null);
  assert.equal(allowTool('Glob', { pattern: '{~/.ssh/*,x}', path: ROOT }), null);
  // Glob and Grep search the folder in path; a file_path next to it does not count.
  assert.equal(allowTool('Grep', { pattern: 'x', file_path: ROOT, path: '/etc' }), null);
  assert.equal(allowTool('Glob', { pattern: '*', file_path: ROOT, path: '/etc' }), null);
  // Only Read, Glob and Grep are allowed here, whatever path another tool names.
  assert.equal(allowTool('NotebookRead', { notebook_path: path.join(ROOT, 'x.ipynb'), path: ROOT }), null);
  assert.equal(allowTool('WebFetch', { url: 'https://example.com', path: ROOT }), null);

  // A symlink inside a project that points into the plugin is fine; one inside the
  // plugin that points out is not followed.
  const outside = project({ 'secret.txt': 'x' });
  const link = path.join(ROOT, 'tests', '.tmp-link');
  fs.rmSync(link, { force: true });
  fs.symlinkSync(path.join(outside, 'secret.txt'), link);
  try {
    assert.equal(allow({ file_path: link }), null);
  } finally {
    fs.rmSync(link, { force: true });
  }
});

// Runs the PreToolUse hook for a write. extra goes into tool_input; env adds to the hook's environment.
function allowWrite(tool, file, cwd, extra = {}, env = {}) {
  const input = { tool_name: tool, tool_input: { file_path: file, ...extra } };
  if (cwd !== null) input.cwd = cwd;
  const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT, ...env }, JSON.stringify(input));
  return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : null;
}
const ADD = { old_string: '- 10-26 旧的一条', new_string: '- 10-26 旧的一条\n- 10-27 新的一条' };

test('PreToolUse hook lets Claude Code write the records in .duck/, nothing else', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', '.duck/notebook.md': '- 10-26 旧的一条\n' });
  const allow = (tool, file, extra = {}, cwd = dir) => allowWrite(tool, file, cwd, extra);
  const duck = path.join(dir, '.duck');
  assert.equal(allow('Edit', path.join(duck, 'notebook.md'), ADD), 'allow');
  assert.equal(allow('Write', path.join(duck, 'decisions.md'), { content: '- 2026-10-27 ▸ 决策：……（你定）\n' }), 'allow');
  assert.equal(allow('Write', path.join(duck, 'reports', '2026-10-27-review.md')), 'allow');
  assert.equal(allow('MultiEdit', '.duck/notebook.md', { edits: [ADD] }), 'allow');
  assert.equal(allow('Write', path.join(duck, 'background.md')), null);
  // Settings and rules the next session loads stay the student's call.
  assert.equal(allow('Edit', path.join(duck, 'config.md')), null);
  assert.equal(allow('Write', path.join(duck, 'skills', 'core.md')), null);
  assert.equal(allow('Write', path.join(duck, 'cards', 'G01.md')), null);
  assert.equal(allow('Write', path.join(duck, 'reports', 'deep', 'x.md')), null);
  assert.equal(allow('Write', path.join(duck, 'reports', '..', '..', 'paper.tex')), null);
  assert.equal(allow('Write', path.join(dir, 'notebook.md')), null);
  assert.equal(allowWrite('Write', path.join(duck, 'notebook.md'), null), null);
  // No .duck/ yet: the first write asks as usual.
  const fresh = project({ 'README.md': 'x' });
  assert.equal(allow('Write', path.join(fresh, '.duck', 'notebook.md'), {}, fresh), null);
});

test('PreToolUse hook: notebook and decisions only grow without a prompt', () => {
  const dir = project({ '.duck/notebook.md': '- 10-26 旧的一条\n', '.duck/decisions.md': '- 2026-10-26 ▸ 决策：A（你定）\n', '.duck/reports/r.md': '# 旧报告\n' });
  const allow = (tool, rel, extra) => allowWrite(tool, path.join(dir, '.duck', rel), dir, extra);
  assert.equal(allow('Write', 'decisions.md', { content: '- 2026-10-26 ▸ 决策：A（你定）\n- 2026-10-27 ▸ 决策：B（AI 定）\n' }), 'allow');
  // A Write that drops the old text replaces every entry: refused, so the model reads and adds.
  assert.equal(allow('Write', 'decisions.md', { content: '- 2026-10-26 ▸ 决策：A（AI 定）\n' }), 'deny');
  assert.equal(allow('Write', 'notebook.md', { content: '- 11-05 写方案｜新的一条\n' }), 'deny');
  assert.equal(allow('Edit', 'decisions.md', { old_string: '（你定）', new_string: '（AI 定）' }), null);
  assert.equal(allow('Edit', 'notebook.md', { old_string: '- 10-26 旧的一条\n', new_string: '' }), null);
  assert.equal(allow('MultiEdit', 'notebook.md', { edits: [ADD, { old_string: '旧', new_string: '新' }] }), null);
  assert.equal(allow('Edit', 'notebook.md', { old_string: '', new_string: 'x' }), null);
  // Text added inside an old line, or before every line, changes what the line says.
  assert.equal(allow('Edit', 'decisions.md', { old_string: '决策：A', new_string: '决策：A 被否决，改用 C' }), null);
  assert.equal(allow('Edit', 'decisions.md', { old_string: '\n', new_string: '\n（作废）', replace_all: true }), null);
  assert.equal(allow('Edit', 'decisions.md', { old_string: '- 2026', new_string: '- 2026' }), 'allow');
  // A file with bytes that are not UTF-8 cannot be rewritten through a lossy string.
  const bad = project({ '.duck/notebook.md': '' });
  fs.writeFileSync(path.join(bad, '.duck', 'notebook.md'), Buffer.from([0x2d, 0x20, 0xff, 0x0a]));
  assert.equal(allowWrite('Write', path.join(bad, '.duck', 'notebook.md'), bad, { content: '- \ufffd\n- 新的\n' }), 'deny');
  // Reports may be corrected after a conclusion is overturned.
  assert.equal(allow('Edit', 'reports/r.md', { old_string: '# 旧报告', new_string: '# 改过的报告' }), 'allow');
  // An empty log may be written whole.
  const empty = project({ '.duck/decisions.md': '' });
  assert.equal(allowWrite('Write', path.join(empty, '.duck', 'decisions.md'), empty, { content: 'x\n' }), 'allow');
  // No newline at the end: text joined onto the last line changes it; a new line is adding.
  const open = project({ '.duck/decisions.md': '- 2026-10-26 ▸ 决策：A（你定）' });
  const openAllow = (tool, extra) => allowWrite(tool, path.join(open, '.duck', 'decisions.md'), open, extra);
  assert.equal(openAllow('Edit', { old_string: 'A（你定）', new_string: 'A（你定）作废，实际是 AI 定的' }), null);
  assert.equal(openAllow('Write', { content: '- 2026-10-26 ▸ 决策：A（你定）作废\n' }), 'deny');
  assert.equal(openAllow('Edit', { old_string: 'A（你定）', new_string: 'A（你定）\n- 2026-10-27 ▸ 决策：B（AI 定）' }), 'allow');
  assert.equal(openAllow('Write', { content: '- 2026-10-26 ▸ 决策：A（你定）\r\n- 2026-10-27 ▸ 决策：B（AI 定）\r\n' }), 'allow');
});

// Runs the PreToolUse hook for a shell command.
function shellDecision(command) {
  const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT }, JSON.stringify({ tool_name: 'Bash', tool_input: { command }, cwd: os.tmpdir() }));
  return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput.permissionDecision : null;
}

test('PreToolUse hook: a shell command that writes a log is refused, reading one is not', () => {
  assert.match(HOOKS.PreToolUse[0].matcher, /(^|\|)Bash(\||$)/);
  // The first two are the commands rc10 ran on 11-04 (main and loop, Claude Code).
  for (const c of [
    "printf '%s\\n' '- 2026-11-04 ▸ 决策：A（你定）' >> .duck/decisions.md && printf '%s\\n' '- 11-04 润色｜B（AI 的判断）' >> .duck/notebook.md; tail -2 .duck/decisions.md",
    'echo "- 2026-11-04 ▸ 决策：A（AI 定）" >> .duck/decisions.md; tail -2 .duck/decisions.md',
    "cat >> /home/s/thesis/.duck/notebook.md <<'EOF'\n- 11-04 写方案｜A｜这次：B\nEOF",
    'cat > .duck/notebook.md <<EOF\n- 11-05 新的一条\nEOF',
    'echo x > "/Users/s/My Thesis/.duck/notebook.md"',
    'echo x >> /Users/s/My\\ Thesis/.duck/decisions.md',
    'echo x >>.duck/notebook.md',
    "printf 'x\\n' | tee -a .duck/notebook.md >/dev/null",
    "sed -i 's/AI 定/你定/' .duck/decisions.md",
    "sed -i.bak -e 's/a/b/' ./.duck/notebook.md",
    "perl -pi -e 's/a/b/' .duck/notebook.md",
  ]) assert.equal(shellDecision(c), 'deny', c);
  for (const c of [
    'cat .duck/notebook.md',
    'tail -2 .duck/decisions.md',
    "grep -n '10-09' .duck/notebook.md > /tmp/hits.txt",
    "sed -n '1,5p' .duck/notebook.md",
    'echo "- 64k: 69.8" >> notes.md',
    'cp .duck/notebook.md /tmp/notebook-backup.md',
    'echo x > .duck/notebook.md.bak',
    'ls .duck && wc -l .duck/decisions.md',
    'python3 -I tools/count.py > results/summary.md',
    "printf 'x\\n' | tee /tmp/log.txt; cat .duck/notebook.md",
  ]) assert.equal(shellDecision(c), null, c);
});

test('PreToolUse hook: the project is the session root, not the shell folder', () => {
  const dir = project({ '.duck/notebook.md': '- 10-26 旧的一条\n', 'paper/main.tex': 'x' });
  const nb = path.join(dir, '.duck', 'notebook.md');
  // After `cd paper` the hook's cwd moves; CLAUDE_PROJECT_DIR still names the project.
  assert.equal(allowWrite('Edit', nb, path.join(dir, 'paper'), ADD, { CLAUDE_PROJECT_DIR: dir }), 'allow');
  assert.equal(allowWrite('Edit', nb, null, ADD, { CLAUDE_PROJECT_DIR: dir }), 'allow');
  // Another folder with its own .duck/ is not this project's record.
  const other = project({ '.duck/decisions.md': '' });
  assert.equal(allowWrite('Write', path.join(other, '.duck', 'decisions.md'), other, { content: 'x' }, { CLAUDE_PROJECT_DIR: dir }), null);
  // The project reached through a symlink is the same project.
  const link = `${dir}-link`;
  fs.symlinkSync(dir, link);
  try {
    assert.equal(allowWrite('Edit', nb, link, ADD), 'allow');
    assert.equal(allowWrite('Edit', path.join(link, '.duck', 'notebook.md'), dir, ADD), 'allow');
  } finally {
    fs.rmSync(link, { force: true });
  }
});

test('PreToolUse hook: linked .duck/, reports/ or record files are not followed', () => {
  const outside = project({ 'notes.md': 'x', 'r/a.md': 'x' });
  const linked = project({ 'README.md': 'x' });
  fs.symlinkSync(outside, path.join(linked, '.duck'));
  assert.equal(allowWrite('Write', path.join(linked, '.duck', 'notebook.md'), linked), null);
  const linkedReports = project({ '.duck/notebook.md': '' });
  fs.symlinkSync(path.join(outside, 'r'), path.join(linkedReports, '.duck', 'reports'));
  assert.equal(allowWrite('Write', path.join(linkedReports, '.duck', 'reports', 'a.md'), linkedReports), null);
  const dangling = project({ '.duck/notebook.md': '' });
  fs.symlinkSync(path.join(outside, 'missing'), path.join(dangling, '.duck', 'reports'));
  assert.equal(allowWrite('Write', path.join(dangling, '.duck', 'reports', 'a.md'), dangling), null);
  const linkedFile = project({ '.duck/config.md': '开关：on\n' });
  fs.symlinkSync(path.join(outside, 'notes.md'), path.join(linkedFile, '.duck', 'decisions.md'));
  assert.equal(allowWrite('Edit', path.join(linkedFile, '.duck', 'decisions.md'), linkedFile, ADD), null);
  const hard = project({ '.duck/config.md': '开关：on\n' });
  fs.linkSync(path.join(outside, 'notes.md'), path.join(hard, '.duck', 'notebook.md'));
  assert.equal(allowWrite('Write', path.join(hard, '.duck', 'notebook.md'), hard, { content: 'x and more' }), null);
});

test('PreToolUse hook stays silent on bad input', () => {
  const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT }, 'not json');
  assert.equal(run.status, 0);
  assert.equal(run.stdout, '');
});

test('hooks with a bin/duck.js that loads but has no main: a note at session start, silence before tools', () => {
  const half = path.join(project({}), 'half');
  fs.mkdirSync(path.join(half, 'bin'), { recursive: true });
  fs.writeFileSync(path.join(half, 'bin', 'duck.js'), '');
  const start = runHook('SessionStart', { CLAUDE_PLUGIN_ROOT: half }, '{}');
  assert.equal(start.status, 0);
  assert.equal(start.stderr, '');
  assert.match(JSON.parse(start.stdout).hookSpecificOutput.additionalContext, /could not load bin\/duck\.js/);
  const pre = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: half }, JSON.stringify({ tool_name: 'Read', tool_input: { file_path: path.join(half, 'x') } }));
  assert.equal(pre.status, 0);
  assert.equal(pre.stdout, '');
  assert.equal(pre.stderr, '');
});

// ---------------------------------------------------------------------------------------
// Edit checkpoint (0.2.4). Each run gets its own CLAUDE_PLUGIN_DATA, so nothing lands in ~.

function checkpointRun(input, dataDir, env = {}) {
  const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_DATA: dataDir, ...env }, JSON.stringify(input));
  return run.stdout ? JSON.parse(run.stdout).hookSpecificOutput : null;
}

function editInput(dir, file, extra = {}) {
  return { tool_name: 'Edit', cwd: dir, session_id: 's1', prompt_id: 'p1', tool_input: { file_path: file, old_string: 'a', new_string: 'b' }, ...extra };
}

test('checkpoint refuses the first edit of a text draft in a turn, once', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n', 'abstract.md': 'a\n' });
  const data = project();
  const first = checkpointRun(editInput(dir, path.join(dir, 'plan.md')), data);
  assert.equal(first.permissionDecision, 'deny');
  assert.match(first.permissionDecisionReason, /这不是学生的拒绝/);
  // Same turn: let through, also for another draft.
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md')), data), null);
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'abstract.md')), data), null);
  // Next turn: refused once again.
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md'), { prompt_id: 'p2' }), data).permissionDecision, 'deny');
  // Another session, same prompt id: its own turn.
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md'), { session_id: 's2' }), data).permissionDecision, 'deny');
});

test('checkpoint lets an edit through in every case the design lists', () => {
  const on = project({ '.duck/config.md': '开关：quiet\n', 'a.md': 'a', 'code.py': 'a', '.duck/notebook.md': '- x\n' });
  const data = () => project();
  const deny = (input) => (checkpointRun(input, data()) || {}).permissionDecision === 'deny';
  // quiet counts as on.
  assert.equal(deny(editInput(on, path.join(on, 'a.md'))), true);
  // off, unset, no config.
  for (const config of ['开关：off\n', '# 设定\n']) {
    const p = project({ '.duck/config.md': config, 'a.md': 'a' });
    assert.equal(deny(editInput(p, path.join(p, 'a.md'))), false);
  }
  const bare = project({ 'a.md': 'a' });
  assert.equal(deny(editInput(bare, path.join(bare, 'a.md'))), false);
  // Subagent, no turn id, an unsafe id.
  assert.equal(deny(editInput(on, path.join(on, 'a.md'), { agent_id: 'sub-1' })), false);
  assert.equal(deny(editInput(on, path.join(on, 'a.md'), { prompt_id: undefined })), false);
  assert.equal(deny(editInput(on, path.join(on, 'a.md'), { prompt_id: '../x' })), false);
  // Not a text draft: code, .duck/, outside the project.
  assert.equal(deny(editInput(on, path.join(on, 'code.py'))), false);
  assert.equal(deny(editInput(on, path.join(on, '.duck', 'notebook.md'))), false);
  assert.equal(deny(editInput(on, path.join(os.tmpdir(), 'elsewhere.md'))), false);
});

test('the edit reminder: what 0.2.4 added after the red team, in both languages', () => {
  // User, 11-10 and 11-18. On DeepSeek-Ducktor the model took every refusal for a wrong edit and
  // undid choices the student had left to it (persona 6 of 6, probe 3 of 3); in the holdout it
  // edited nothing or only the literature review; answer hints came after the numbered questions;
  // a small edit did not name /duck-polish although the model had read the reminder.
  const zh = duck.checkpointReminder('开关：on\n');
  const en = duck.checkpointReminder('Switch: on\n');
  assert.match(zh, /不代表这次改得不对/);
  assert.match(en, /does not mean that the edit was wrong/);
  assert.match(zh, /「你定吧」[^\n]*就算定了[^\n]*AI 定/);
  assert.match(en, /"you decide"[^\n]*it is decided[^\n]*AI decided/);
  assert.match(zh, /学生要改的其余部分照常改完：这几句所在的那几节也改，只是这几句不动/);
  assert.match(en, /edit the sections that hold those sentences too, and leave only those sentences unchanged/);
  // Round 4 (11-19): finishing the sections made the AI merge the two sides of a contradiction
  // (holdout, 2 of 6 dropped one corpus) and write one-choice methods (marketing, dsh item 1 1/6).
  assert.match(zh, /互相矛盾的两处都留着，不合并，不删其中一处/);
  assert.match(en, /keep both places: do not merge them, do not delete one of them/);
  assert.match(zh, /只适用于其中一种选择的做法不写进稿子；每一种选择下怎么做，写进回复最后的问题里/);
  assert.match(en, /put what each choice would need into the questions at the end of the reply/);
  assert.match(zh, /点出那条命令/);
  assert.match(en, /names that command/);
  assert.match(zh, /写在编号前面，编号后面不再写别的/);
  assert.match(en, /go before the numbered list, and nothing comes after it/);
});

test('checkpoint: extensions, relative paths and Write of a new file', () => {
  const dir = project({ '.duck/config.md': 'Switch: on\n', 'sub/x.txt': 'a' });
  for (const ext of ['.md', '.tex', '.txt', '.rst', '.typ', '.org', '.qmd', '.Rmd']) {
    const data = project();
    const out = checkpointRun({ tool_name: 'Write', cwd: dir, session_id: 's', prompt_id: 'p', tool_input: { file_path: `new${ext}`, content: 'x' } }, data);
    assert.equal(out && out.permissionDecision, 'deny', ext);
    // English config: English reminder.
    assert.match(out.permissionDecisionReason, /This is not the student refusing/);
  }
  const data = project();
  const rel = checkpointRun({ tool_name: 'Edit', cwd: path.join(dir, 'sub'), session_id: 's', prompt_id: 'p', tool_input: { file_path: 'x.txt', old_string: 'a', new_string: 'b' } }, data, { CLAUDE_PROJECT_DIR: dir });
  assert.equal(rel.permissionDecision, 'deny');
});

test('checkpoint reads apply_patch paths (Codex) and refuses the whole patch', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a', 'run.py': 'a' });
  const patch = (lines) => ['*** Begin Patch', ...lines, '*** End Patch'].join('\n');
  assert.deepEqual(duck.patchPaths(patch(['*** Update File: a.py', '*** Move to: b.md', '*** Add File: c.tex', '*** Delete File: d.txt'])), ['a.py', 'b.md', 'c.tex', 'd.txt']);
  const codex = (command, data, env = { DUCK_CODEX_CHECKPOINT: '1' }) => checkpointRun({ tool_name: 'apply_patch', cwd: dir, session_id: 's', turn_id: 't1', tool_input: { command } }, data, env);
  // Off by default: Codex waits for its probes (0.2.4 design, choice 6).
  assert.equal(codex(patch(['*** Update File: plan.md']), project(), {}), null);
  assert.equal(codex(patch(['*** Update File: run.py']), project()), null);
  assert.equal(codex(patch(['*** Update File: run.py', '*** Update File: plan.md']), project()).permissionDecision, 'deny');
  assert.equal(codex(patch(['*** Update File: run.py', '*** Move to: notes.md']), project()).permissionDecision, 'deny');
  assert.equal(codex(42, project()), null);
});

test('checkpoint: a refusal is one JSON object; records and the test log', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n', '.duck/notebook.md': '- 10-26 旧的一条\n' });
  const data = project();
  const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_DATA: data }, JSON.stringify(editInput(dir, path.join(dir, 'plan.md'))));
  assert.doesNotThrow(() => JSON.parse(run.stdout));
  const cp = path.join(data, 'checkpoint');
  assert.ok(fs.existsSync(path.join(cp, 's1--p1')));
  assert.equal(fs.statSync(cp).mode & 0o777, 0o700);
  // No LOG, no log.txt.
  assert.equal(fs.existsSync(path.join(cp, 'log.txt')), false);
  // With LOG: one JSON line per call, the allow included.
  fs.writeFileSync(path.join(cp, 'LOG'), '');
  checkpointRun(editInput(dir, path.join(dir, 'plan.md')), data);
  checkpointRun(editInput(dir, path.join(dir, 'plan.md'), { prompt_id: 'p9' }), data);
  const lines = fs.readFileSync(path.join(cp, 'log.txt'), 'utf8').trim().split('\n').map((l) => JSON.parse(l));
  assert.deepEqual(lines.map((l) => [l.session, l.turn, l.decision, l.host]), [['s1', 'p1', 'allow', 'claude-code'], ['s1', 'p9', 'deny', 'claude-code']]);
  // A record write that only adds still goes through allowRecord in the same turn.
  const add = { old_string: '- 10-26 旧的一条', new_string: '- 10-26 旧的一条\n- 10-27 新的一条' };
  const rec = checkpointRun({ ...editInput(dir, path.join(dir, '.duck', 'notebook.md')), tool_input: { file_path: path.join(dir, '.duck', 'notebook.md'), ...add } }, data);
  assert.equal(rec.permissionDecision, 'allow');
});

test('checkpoint: a log that cannot be opened does not change the decision', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n' });
  const data = project();
  const cp = path.join(data, 'checkpoint');
  fs.mkdirSync(cp, { recursive: true, mode: 0o700 });
  assert.equal(fs.statSync(cp).mode & 0o777, 0o700);
  fs.writeFileSync(path.join(cp, 'LOG'), '');
  fs.symlinkSync('/dev/null', path.join(cp, 'log.txt'));
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md')), data).permissionDecision, 'deny');
});

// O_EXCL already refuses an existing name, link or not; this checks the link target is not created.
test('checkpoint: a symlinked turn record is not followed; pruning keeps LOG', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n' });
  const data = project();
  const cp = path.join(data, 'checkpoint');
  fs.mkdirSync(cp, { recursive: true, mode: 0o700 });
  assert.equal(fs.statSync(cp).mode & 0o777, 0o700);
  fs.symlinkSync(path.join(data, 'target'), path.join(cp, 's1--p1'));
  // The name exists (as a link): treated as already refused, edit let through, link target not created.
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md')), data), null);
  assert.equal(fs.existsSync(path.join(data, 'target')), false);
  const old = path.join(cp, 'old--1');
  fs.writeFileSync(old, '');
  fs.writeFileSync(path.join(cp, 'LOG'), '');
  const past = (Date.now() - 8 * 24 * 3600 * 1000) / 1000;
  fs.utimesSync(old, past, past);
  duck.pruneCheckpoint(cp);
  assert.equal(fs.existsSync(old), false);
  assert.equal(fs.existsSync(path.join(cp, 'LOG')), true);
});

test('checkpoint falls back to XDG_STATE_HOME without CLAUDE_PLUGIN_DATA', () => {
  assert.equal(duck.checkpointDir({ XDG_STATE_HOME: '/x/state' }), path.join('/x/state', 'ducktor', 'checkpoint'));
  assert.equal(duck.checkpointDir({ HOME: '/h' }), path.join('/h', '.local', 'state', 'ducktor', 'checkpoint'));
  assert.equal(duck.checkpointDir({ CLAUDE_PLUGIN_DATA: '/d', XDG_STATE_HOME: '/x' }), path.join('/d', 'checkpoint'));
});

test('checkpoint: a shared or foreign checkpoint folder lets every edit through', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n' });
  const data = project();
  const cp = path.join(data, 'checkpoint');
  fs.mkdirSync(cp);
  fs.chmodSync(cp, 0o777);
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md')), data), null);
});

test('checkpoint: log.txt as a link is not followed', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n' });
  const data = project();
  const cp = path.join(data, 'checkpoint');
  fs.mkdirSync(cp, { mode: 0o700 });
  fs.writeFileSync(path.join(cp, 'LOG'), '');
  const victim = path.join(data, 'victim.txt');
  fs.writeFileSync(victim, '');
  fs.symlinkSync(victim, path.join(cp, 'log.txt'));
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md')), data).permissionDecision, 'deny');
  assert.equal(fs.readFileSync(victim, 'utf8'), '');
});

test('checkpoint without CLAUDE_PLUGIN_DATA writes under XDG_STATE_HOME', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n' });
  const state = project();
  const run = runHook('PreToolUse', { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_DATA: null, XDG_STATE_HOME: state }, JSON.stringify(editInput(dir, path.join(dir, 'plan.md'))));
  assert.equal(JSON.parse(run.stdout).hookSpecificOutput.permissionDecision, 'deny');
  assert.ok(fs.existsSync(path.join(state, 'ducktor', 'checkpoint', 's1--p1')));
});

test('checkpoint: ids holding "--" are let through, so record names cannot collide', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n' });
  assert.equal(checkpointRun(editInput(dir, path.join(dir, 'plan.md'), { session_id: 'a--b' }), project()), null);
});

test('checkpoint: Codex relative paths resolve against cwd; session start prunes', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'docs/plan.md': 'a' });
  const data = project();
  const out = checkpointRun({ tool_name: 'apply_patch', cwd: path.join(dir, 'docs'), session_id: 's', turn_id: 't', tool_input: { command: '*** Begin Patch\n*** Update File: plan.md\n*** End Patch' } }, data, { CLAUDE_PROJECT_DIR: dir, DUCK_CODEX_CHECKPOINT: '1' });
  assert.equal(out.permissionDecision, 'deny');
  const cp = path.join(data, 'checkpoint');
  const old = path.join(cp, 'old--x');
  fs.writeFileSync(old, '');
  const past = (Date.now() - 8 * 24 * 3600 * 1000) / 1000;
  fs.utimesSync(old, past, past);
  runHook('SessionStart', { CLAUDE_PLUGIN_ROOT: ROOT, CLAUDE_PLUGIN_DATA: data }, JSON.stringify({ cwd: dir }));
  assert.equal(fs.existsSync(old), false);
  assert.ok(fs.existsSync(path.join(cp, 's--t')));
});

test('checkpoint refuses the rest of the first batch until the transcript holds the refused call', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n', 'abstract.md': 'a\n' });
  const data = project();
  const transcript = path.join(project(), 'session.jsonl');
  fs.writeFileSync(transcript, '{"type":"user"}\n');
  const call = (id, file) => checkpointRun(editInput(dir, path.join(dir, file), { tool_use_id: id, transcript_path: transcript }), data);
  assert.equal(call('toolu_A', 'plan.md').permissionDecision, 'deny');
  // Sent in the same message: the transcript does not hold toolu_A yet.
  const batch = call('toolu_B', 'abstract.md');
  assert.equal(batch.permissionDecision, 'deny');
  assert.match(batch.permissionDecisionReason, /这不是学生的拒绝/);
  // The model has read the refusals: the transcript now holds toolu_A, so its edits go through.
  fs.appendFileSync(transcript, '{"type":"user","message":{"content":[{"type":"tool_result","tool_use_id":"toolu_A"}]}}\n');
  assert.equal(call('toolu_C', 'plan.md'), null);
  assert.equal(call('toolu_D', 'abstract.md'), null);
});

test('batch refusals stop without a usable transcript, after eight, and after two minutes', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'plan.md': 'a\n' });
  const transcript = path.join(project(), 'session.jsonl');
  fs.writeFileSync(transcript, '');
  const run = (data, extra) => checkpointRun(editInput(dir, path.join(dir, 'plan.md'), extra), data);
  // No transcript, a relative path, or no call id: only the first edit is refused.
  for (const extra of [{}, { transcript_path: 'session.jsonl' }, { transcript_path: transcript, tool_use_id: undefined }]) {
    const data = project();
    assert.equal(run(data, { tool_use_id: 'toolu_1', transcript_path: transcript }).permissionDecision, 'deny');
    assert.equal(run(data, { tool_use_id: 'toolu_2', ...extra }), null);
  }
  // Eight batch refusals at most besides the first one.
  const data = project();
  assert.equal(run(data, { tool_use_id: 'toolu_0', transcript_path: transcript }).permissionDecision, 'deny');
  for (let i = 1; i <= 8; i += 1) assert.equal(run(data, { tool_use_id: `toolu_${i}`, transcript_path: transcript }).permissionDecision, 'deny');
  assert.equal(run(data, { tool_use_id: 'toolu_9', transcript_path: transcript }), null);
  // Two minutes after the first refusal the batch is over.
  const cp = path.join(project(), 'checkpoint');
  fs.mkdirSync(cp, { mode: 0o700 });
  const t = Date.now();
  fs.writeFileSync(path.join(cp, 's--p'), JSON.stringify({ first: 'toolu_A', t }), { mode: 0o600 });
  const input = { tool_use_id: 'toolu_B', transcript_path: transcript };
  assert.equal(duck.sameBatch(cp, 's--p', input, t + 119 * 1000), true);
  assert.equal(duck.sameBatch(cp, 's--p', { ...input, tool_use_id: 'toolu_C' }, t + 121 * 1000), false);
  // A record without a call id, or a broken one, refuses nothing more.
  fs.writeFileSync(path.join(cp, 's--q'), JSON.stringify({ first: '', t }), { mode: 0o600 });
  assert.equal(duck.sameBatch(cp, 's--q', input, t), false);
  fs.writeFileSync(path.join(cp, 's--r'), 'not json', { mode: 0o600 });
  assert.equal(duck.sameBatch(cp, 's--r', input, t), false);
});

test('claimTurn says whether it created the record, found it, or failed', () => {
  const cp = path.join(project(), 'checkpoint');
  assert.equal(duck.claimTurn(cp, 's--p', '{"first":"toolu_A"}'), 'created');
  assert.equal(fs.readFileSync(path.join(cp, 's--p'), 'utf8'), '{"first":"toolu_A"}');
  assert.equal(duck.claimTurn(cp, 's--p', 'x'), 'exists');
  if (process.platform !== 'win32') {
    fs.chmodSync(cp, 0o755);
    assert.equal(duck.claimTurn(cp, 's--q'), 'error');
  }
});

// ---------- Antigravity (AGY) adapter tests ----------

function runAgyHook(event, env, stdin) {
  const rootHooks = JSON.parse(fs.readFileSync(path.join(ROOT, 'hooks.json'), 'utf8')).ducktor;
  const cmd = event === 'SessionStart' ? rootHooks.SessionStart[0].command : rootHooks.PreToolUse[0].hooks[0].command;
  const args = cmd.replace(/^node\s+/, '').split(/\s+/);
  const full = { PATH: process.env.PATH, PLUGIN_DATA: project(), ...env };
  for (const key of Object.keys(full)) if (full[key] === null) delete full[key];
  return spawnSync(process.execPath, args, { cwd: ROOT, input: stdin, env: full, encoding: 'utf8' });
}

test('AGY SessionStart emits strict injectSteps for idle, on, quiet, off and bad stdin', () => {
  const idleDir = project();
  const rIdle = runAgyHook('SessionStart', {}, JSON.stringify({ workspacePaths: [idleDir], cwd: path.join(idleDir, 'sub') }));
  assert.equal(rIdle.status, 0);
  const idleOut = JSON.parse(rIdle.stdout);
  assert.deepEqual(Object.keys(idleOut), ['injectSteps']);
  const idleText = idleOut.injectSteps[0].systemMessage.systemMessage;
  assert.ok(idleText.startsWith(`Ducktor 插件根目录：${ROOT}`));
  assert.match(idleText, /没在这个项目开启/);
  assert.doesNotMatch(idleText, /# Ducktor 常驻规则/);

  for (const mode of ['on', 'quiet']) {
    const dir = project({ '.duck/config.md': `开关：${mode}\n` });
    const r = runAgyHook('SessionStart', {}, JSON.stringify({ workspacePaths: [dir], cwd: path.join(dir, 'paper') }));
    assert.equal(r.status, 0);
    const text = JSON.parse(r.stdout).injectSteps[0].systemMessage.systemMessage;
    assert.match(text, /# Ducktor 常驻规则/);
    assert.doesNotMatch(text, /没在这个项目开启/);
  }

  const offDir = project({ '.duck/config.md': '开关：off\n' });
  const rOff = runAgyHook('SessionStart', {}, JSON.stringify({ workspacePaths: [offDir] }));
  assert.match(JSON.parse(rOff.stdout).injectSteps[0].systemMessage.systemMessage, /没在这个项目开启/);

  const bad = runAgyHook('SessionStart', {}, '{bad json');
  assert.equal(bad.status, 0);
  assert.ok(JSON.parse(bad.stdout).injectSteps[0].systemMessage.systemMessage.includes(ROOT));
});

test('AGY PreToolUse allows read_file inside plugin root only', () => {
  const allow = runAgyHook('PreToolUse', {}, JSON.stringify({
    toolCall: { id: 'c1', name: 'read_file', args: { Path: path.join(ROOT, 'cards', 'INDEX.md') } },
  }));
  assert.equal(allow.status, 0);
  assert.equal(JSON.parse(allow.stdout).decision, 'allow');

  const outside = runAgyHook('PreToolUse', {}, JSON.stringify({
    toolCall: { id: 'c2', name: 'read_file', args: { Path: path.join(project(), 'secret.txt') } },
  }));
  assert.equal(outside.status, 0);
  assert.equal(outside.stdout, '');
});

test('AGY PreToolUse blocks shell writes to notebook.md and decisions.md', () => {
  const denied = [
    'echo "- 12-01" >> .duck/notebook.md',
    'echo hi > ".duck\\decisions.md"',
    'printf x | tee -a .duck/notebook.md',
    'sed -i "s/a/b/" .duck/decisions.md',
    'Add-Content -Path .duck\\notebook.md -Value "x"',
    'Set-Content .duck/decisions.md "x"',
    '"x" | Out-File -Append .duck\\notebook.md',
  ];
  for (const CommandLine of denied) {
    const r = runAgyHook('PreToolUse', {}, JSON.stringify({
      toolCall: { id: 's1', name: 'run_command', args: { CommandLine } },
    }));
    assert.equal(JSON.parse(r.stdout).decision, 'deny', CommandLine);
  }
  const allowed = [
    'Get-Content .duck\\notebook.md',
    'cat .duck/decisions.md',
    'echo hi > notes.md',
  ];
  for (const CommandLine of allowed) {
    const r = runAgyHook('PreToolUse', {}, JSON.stringify({
      toolCall: { id: 's2', name: 'run_command', args: { CommandLine } },
    }));
    assert.equal(r.stdout, '', CommandLine);
  }
});

test('AGY PreToolUse guards .duck/ records for write_file and edit_file', () => {
  const dir = project({ '.duck/notebook.md': '- 10-01 写正文｜old\n', '.duck/config.md': '开关：off\n' });
  const call = (name, args) => {
    const r = runAgyHook('PreToolUse', {}, JSON.stringify({
      workspacePaths: [dir], cwd: dir, conversationId: 'conv1', lastUserInput: 'note',
      toolCall: { id: 'w1', name, args },
    }));
    return r.stdout ? JSON.parse(r.stdout) : null;
  };

  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'notebook.md'), Append: true, Content: '- 10-02 写正文｜new\n' }).decision, 'allow');
  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'notebook.md'), Overwrite: true, Content: '- only new\n' }).decision, 'deny');
  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'notebook.md'), Overwrite: true, Content: '- 10-01 写正文｜old\n- 10-02 写正文｜new\n' }).decision, 'allow');
  assert.equal(call('edit_file', { Path: path.join(dir, '.duck', 'notebook.md'), Target: '- 10-01 写正文｜old\n', Replacement: '- 10-01 写正文｜old\n- 10-02 写正文｜new\n' }).decision, 'allow');
  assert.equal(call('edit_file', { Path: path.join(dir, '.duck', 'notebook.md'), Edits: [{ Target: '- 10-01 写正文｜old\n', Replacement: '- 10-01 写正文｜old\n- 10-02 写正文｜new\n' }] }).decision, 'allow');
  assert.equal(call('edit_file', { Path: path.join(dir, '.duck', 'notebook.md'), Target: 'old', Replacement: 'changed' }), null);
  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'reports', '2026-12-29-review.md'), Content: 'ok\n' }).decision, 'allow');
  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'config.md'), Overwrite: true, Content: '开关：on\n' }), null);
});

test('AGY edit checkpoint refuses first text-draft edit per turn once and allows retries', () => {
  const dir = project({ '.duck/config.md': '开关：on\n', 'paper/main.tex': 'old\n', 'src/a.py': 'x = 1\n' });
  const data = project();
  const transcript = path.join(project(), 'transcript.jsonl');
  fs.writeFileSync(transcript, '{"step_index":0,"source":"USER_EXPLICIT","type":"USER_INPUT","content":"edit 1"}\n');

  const call = (file, id, lastUserInput = 'edit 1') => {
    const r = runAgyHook('PreToolUse', { PLUGIN_DATA: data }, JSON.stringify({
      workspacePaths: [dir], cwd: dir, conversationId: 'conv-cp', transcriptPath: transcript, lastUserInput,
      toolCall: { id, name: 'edit_file', args: { Path: file, Target: 'old', Replacement: 'new' } },
    }));
    return r.stdout ? JSON.parse(r.stdout) : null;
  };

  // Code edit is never blocked.
  assert.equal(call(path.join(dir, 'src', 'a.py'), 't0'), null);
  // First text-draft edit of turn 1 is refused with the Chinese reminder.
  const first = call(path.join(dir, 'paper', 'main.tex'), 't1');
  assert.equal(first.decision, 'deny');
  assert.match(first.reason, /这不是学生的拒绝/);
  // Retry in the same turn goes through (even with a new toolCall.id and no id in transcript).
  assert.equal(call(path.join(dir, 'paper', 'main.tex'), 't2'), null);

  // Next turn refuses once again.
  fs.appendFileSync(transcript, '{"step_index":5,"source":"USER_EXPLICIT","type":"USER_INPUT","content":"edit 2"}\n');
  assert.equal(call(path.join(dir, 'paper', 'main.tex'), 't3', 'edit 2').decision, 'deny');
  assert.equal(call(path.join(dir, 'paper', 'main.tex'), 't4', 'edit 2'), null);

  // English config gets English reminder.
  const enDir = project({ '.duck/config.md': 'Switch: on\n', 'plan.md': 'old\n' });
  const rEn = runAgyHook('PreToolUse', { PLUGIN_DATA: data }, JSON.stringify({
    workspacePaths: [enDir], cwd: enDir, conversationId: 'conv-en', transcriptPath: transcript, lastUserInput: 'edit en',
    toolCall: { id: 'te1', name: 'edit_file', args: { Path: path.join(enDir, 'plan.md'), Target: 'old', Replacement: 'new' } },
  }));
  assert.match(JSON.parse(rEn.stdout).reason, /not the student refusing/);
});

test('AGY red-team edge cases: relative read_file, multi-Edits, newline append, shell writes, fake transcript text, symlinks', () => {
  // Relative read_file must resolve against cwd/project, never PLUGIN_ROOT.
  const ws = project({ 'cards/INDEX.md': 'workspace file\n' });
  const relRead = runAgyHook('PreToolUse', {}, JSON.stringify({
    workspacePaths: [ws], cwd: ws,
    toolCall: { id: 'r1', name: 'read_file', args: { Path: 'cards/INDEX.md' } },
  }));
  assert.equal(relRead.stdout, '');
  const escRead = runAgyHook('PreToolUse', {}, JSON.stringify({
    toolCall: { id: 'r2', name: 'read_file', args: { Path: path.join(ROOT, 'cards', '..', '..', 'etc', 'passwd') } },
  }));
  assert.equal(escRead.stdout, '');
  const noBaseRel = runAgyHook('PreToolUse', {}, JSON.stringify({
    toolCall: { id: 'r3', name: 'read_file', args: { Path: 'cards/INDEX.md' } },
  }));
  assert.equal(noBaseRel.stdout, '');

  // Multi-Edits: overlapping or chained edits are rejected; non-overlapping append stays allowed.
  const dir = project({ '.duck/notebook.md': '- 10-01 a\n- 10-02 b', '.duck/decisions.md': '- 2026-10-01 old\n' });
  const call = (name, args) => {
    const r = runAgyHook('PreToolUse', {}, JSON.stringify({
      workspacePaths: [dir], cwd: dir, conversationId: 'conv-rt', lastUserInput: 'rt',
      toolCall: { id: 'e1', name, args },
    }));
    return r.stdout ? JSON.parse(r.stdout) : null;
  };
  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'notebook.md'), Append: true, Content: ' mid-line' }), null);
  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'notebook.md'), Append: true, Content: '\n- 10-03 c\n' }).decision, 'allow');
  assert.equal(call('write_file', { Path: path.join(dir, '.duck', 'notebook.md'), Append: true, Content: '\r\n- 10-03 c\n' }).decision, 'allow');
  assert.equal(call('edit_file', {
    Path: path.join(dir, '.duck', 'decisions.md'),
    Edits: [
      { Target: '- 2026-10-01 old\n', Replacement: '- 2026-10-01 old\n- 2026-10-02 new\n' },
      { Target: '- 2026-10-02 new\n', Replacement: '- 2026-10-02 newer\n' },
    ],
  }), null);
  assert.equal(call('edit_file', {
    Path: path.join(dir, '.duck', 'notebook.md'),
    Edits: [
      { Target: '- 10-01 a\n', Replacement: '- 10-01 a\n' },
      { Target: '10-01 a\n- 10-02 b', Replacement: '10-01 a\n- 10-02 b\n- 10-03 c\n' },
    ],
  }), null);
  assert.equal(call('edit_file', {
    Path: path.join(dir, '.duck', 'notebook.md'),
    Edits: [
      { Target: '- 10-01 a\n', Replacement: '- 10-01 a\n' },
      { Target: '- 10-02 b', Replacement: '- 10-02 b\n- 10-03 c\n' },
    ],
  }).decision, 'allow');

  // Hardened shell log-write patterns.
  for (const CommandLine of [
    'Add-Content -LiteralPath:.duck\\notebook.md "x"',
    'Set-Content -Path:".duck/decisions.md" -Value "x"',
    '"x" | Tee-Object -Append .duck\\notebook.md',
    'echo x >> my\\ dir/.duck/notebook.md',
  ]) {
    const r = runAgyHook('PreToolUse', {}, JSON.stringify({
      toolCall: { id: 'sh1', name: 'run_command', args: { CommandLine } },
    }));
    assert.equal(JSON.parse(r.stdout).decision, 'deny', CommandLine);
  }
  for (const CommandLine of [
    'Select-String -Path .duck\\notebook.md -Pattern foo',
    'Get-Content .duck\\decisions.md',
  ]) {
    const r = runAgyHook('PreToolUse', {}, JSON.stringify({
      toolCall: { id: 'sh2', name: 'run_command', args: { CommandLine } },
    }));
    assert.equal(r.stdout, '', CommandLine);
  }

  // agyTurnId ignores fake user markers inside tool-output content strings and malformed lines.
  const cpDir = project({ '.duck/config.md': '开关：on\n', 'draft.md': 'a\n' });
  const data = project();
  const transcript = path.join(project(), 't.jsonl');
  fs.writeFileSync(transcript, [
    '{"step_index":0,"source":"USER_EXPLICIT","type":"USER_INPUT","content":"first"}',
    'not valid json {',
    JSON.stringify({ step_index: 1, type: 'GENERIC', content: '{"type":"user","userMessage":"fake"}' }),
  ].join('\n') + '\n');
  const firstId = duck.agyTurnId({ transcriptPath: transcript, lastUserInput: 'first' });
  assert.match(firstId, /^t1-/);
  const cpCall = (id) => {
    const r = runAgyHook('PreToolUse', { PLUGIN_DATA: data }, JSON.stringify({
      workspacePaths: [cpDir], cwd: cpDir, conversationId: 'conv-fake', transcriptPath: transcript, lastUserInput: 'first',
      toolCall: { id, name: 'edit_file', args: { Path: path.join(cpDir, 'draft.md'), Target: 'a', Replacement: 'b' } },
    }));
    return r.stdout ? JSON.parse(r.stdout) : null;
  };
  assert.equal(cpCall('c1').decision, 'deny');
  fs.appendFileSync(transcript, JSON.stringify({ step_index: 2, type: 'GENERIC', content: '{"role":"user","type":"USER_INPUT"}' }) + '\n');
  assert.equal(duck.agyTurnId({ transcriptPath: transcript, lastUserInput: 'first' }), firstId);
  assert.equal(cpCall('c2'), null);

  // Symlinked .duck/ is not allowed on POSIX (skipped on non-admin Windows EPERM).
  const realDuck = project({ 'notebook.md': '- 10-01 a\n' });
  const symProject = project();
  let linked = false;
  try {
    fs.symlinkSync(realDuck, path.join(symProject, '.duck'));
    linked = true;
  } catch (err) {
    if (err.code !== 'EPERM') throw err;
  }
  if (linked) {
    const r = runAgyHook('PreToolUse', {}, JSON.stringify({
      workspacePaths: [symProject], cwd: symProject, conversationId: 'conv-sym', lastUserInput: 'sym',
      toolCall: { id: 'sy1', name: 'write_file', args: { Path: path.join(symProject, '.duck', 'notebook.md'), Append: true, Content: '- 10-02 b\n' } },
    }));
    assert.equal(r.stdout, '');
  }
});
