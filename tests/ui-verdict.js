function verify(frames) {
  var errs = [];
  var order = ["home", "folders", "read", "menu", "excluded", "restored"];
  var want = {home: 24, folders: 24, read: 24, menu: 24, excluded: 0, restored: 1};
  if (!plain(frames)) return ["输入 frames 无效"];
  for (var i = 0; i < order.length; i++) {
    var name = order[i], row = frames[name], accepted, hidden, checked, widthOk, scrollOk;
    if (!plain(row)) { errs.push("帧 " + name + " 缺失或类型无效"); continue; }
    if (!Array.isArray(row.errors) || row.errors.length !== 0) errs.push(say(name, "errors", "应为空数组"));
    widthOk = typeof row.width === "number" && Number.isFinite(row.width) && row.width > 0;
    scrollOk = typeof row.scroll === "number" && Number.isFinite(row.scroll) && row.scroll > 0;
    if (!widthOk) errs.push(say(name, "width", "须为正有限数"));
    if (!scrollOk) errs.push(say(name, "scroll", "须为正有限数"));
    else if (widthOk && row.scroll > row.width + 1) errs.push(say(name, "scroll", "不能大于 width+1"));
    accepted = want[name];
    hidden = 26 - accepted;
    checked = name === "menu" ? 24 : 0;
    if (!Number.isInteger(row.accepted) || row.accepted !== accepted) errs.push(say(name, "accepted", "应为 " + accepted));
    if (!Number.isInteger(row.hidden) || row.hidden !== hidden) errs.push(say(name, "hidden", "应为 " + hidden));
    if (!Number.isInteger(row.checked) || row.checked !== checked) errs.push(say(name, "checked", "应为 " + checked));
    if (name === "folders") {
      if (row.open !== true) errs.push(say(name, "open", "应为 true"));
      if (row.add !== true) errs.push(say(name, "add", "应为 true"));
      if (row.exclude !== true) errs.push(say(name, "exclude", "应为 true"));
    } else if (name === "read") {
      if (!Number.isInteger(row.evidence) || row.evidence !== 4) errs.push(say(name, "evidence", "应为整数 4"));
      if (row.affiliation !== false) errs.push(say(name, "affiliation", "应为 false"));
      if (row.resized !== true) errs.push(say(name, "resized", "应为 true"));
    } else if (name === "menu" && row.batchExclude !== true) errs.push(say(name, "batchExclude", "应为 true"));
  }
  return errs;
}
function plain(v) { return !!v && typeof v === "object" && !Array.isArray(v); }
function say(frame, field, detail) { return "帧 " + frame + " 字段 " + field + " " + detail; }
function fixture() {
  function g(a, h, c, s) { return {errors: [], width: 100, scroll: s, accepted: a, hidden: h, checked: c}; }
  var folders = g(24, 2, 0, 40); folders.open = true; folders.add = true; folders.exclude = true;
  var read = g(24, 2, 0, 1.5); read.evidence = 4; read.affiliation = false; read.resized = true;
  var menu = g(24, 2, 24, 10); menu.batchExclude = true;
  return {home: g(24, 2, 0, 101), folders: folders, read: read, menu: menu, excluded: g(0, 26, 0, 80), restored: g(1, 25, 0, 3.25)};
}
function selfTest() {
  function safe(input) { try { return verify(input); } catch (e) { throw new Error("verify 不应抛出"); } }
  function expect(sample, frame, field) {
    var list = safe(sample), i, text;
    if (!Array.isArray(list)) throw new Error("verify 应返回数组");
    for (i = 0; i < list.length; i++) {
      text = String(list[i]);
      if (text.indexOf(frame) !== -1 && text.indexOf(field) !== -1) return;
    }
    throw new Error("未拒绝 " + frame + "." + field);
  }
  var good = safe(fixture()), jobs, j, sample, gone, drop, pair;
  if (!Array.isArray(good) || good.length !== 0) throw new Error("合格样本应通过");
  jobs = [
    ["home", "errors", ["x"]], ["home", "errors", null], ["home", "width", 0], ["home", "width", -5],
    ["home", "width", Infinity], ["home", "width", "100"], ["home", "scroll", NaN], ["home", "scroll", "101"],
    ["home", "scroll", 101.1], ["read", "accepted", 23], ["read", "accepted", "24"], ["menu", "hidden", 1],
    ["menu", "checked", "24"], ["home", "checked", 24], ["excluded", "accepted", 1], ["excluded", "hidden", "26"],
    ["restored", "accepted", 0], ["restored", "hidden", 24], ["folders", "open", 1], ["folders", "add", false],
    ["folders", "exclude", 0], ["read", "evidence", "4"], ["read", "affiliation", 0], ["read", "resized", false],
    ["menu", "batchExclude", 1]
  ];
  for (j = 0; j < jobs.length; j++) {
    sample = JSON.parse(JSON.stringify(fixture()));
    sample[jobs[j][0]][jobs[j][1]] = jobs[j][2];
    expect(sample, jobs[j][0], jobs[j][1]);
  }
  if (!safe(null).length || !safe([]).length || safe({}).length < 6) throw new Error("未拒绝非法输入");
  gone = JSON.parse(JSON.stringify(fixture())); delete gone.menu; expect(gone, "menu", "无效");
  drop = JSON.parse(JSON.stringify(fixture())); delete drop.read.resized; expect(drop, "read", "resized");
  pair = JSON.parse(JSON.stringify(fixture())); pair.folders.accepted = 9; pair.folders.add = false;
  if (safe(pair).length < 2) throw new Error("应同时报告多个字段错误");
}
module.exports = {verify, selfTest};
