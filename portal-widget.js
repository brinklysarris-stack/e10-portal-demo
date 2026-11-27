/*!
 * Weaver e10 门户首页 HTML 组件 · portal-widget.js  v1.0.0
 * - 零外部依赖：纯 ES5，无 CDN、无第三方库；所有 DOM 查询与事件均限定在 .e10-portal-root 容器内。
 * - IIFE + 幂等挂载：重复执行本脚本 / 重复调用 E10PortalMount 都会先回收旧实例（监听器、定时器、观察器），
 *   绝不产生重复监听；SPA 路由切走导致容器脱离文档时，实例自动回收。
 * - 不依赖 DOMContentLoaded：脚本执行时立即查找 [data-e10-portal] 容器并挂载，未找到则短轮询重试（最多约 6 秒）。
 *
 * 公开 API：
 *   window.E10PortalMount(target?, data?)  挂载/重新挂载，返回实例；target 可为选择器或元素
 *   window.E10PortalUnmount(target?)       卸载（不传则卸载全部）
 *   window.E10PortalStats()                运行统计（实例数、监听器数、挂载次数等）
 *   window.E10PortalDefaults()             返回默认 Mock 数据的深拷贝
 *   window.PORTAL_MOCK_DATA                当前数据源 —— 可替换为 e10 接口返回的真实数据
 */
(function (global) {
  'use strict';
  var VERSION = '1.0.0';
  var KEY = '__E10_PORTAL__';
  var doc = global.document;
  if (!doc) return;

  /* ---------- 0. 幂等注册表：脚本被再次执行时先回收全部旧实例 ---------- */
  var prev = global[KEY];
  if (prev && prev.instances) {
    prev.instances.slice().forEach(function (inst) { try { inst.destroy(); } catch (e) { /* ignore */ } });
    if (prev.retryTimer) clearTimeout(prev.retryTimer);
  }
  var REG = global[KEY] = {
    version: VERSION,
    instances: [],
    mounts: prev ? (prev.mounts || 0) : 0,
    iifeRuns: (prev ? (prev.iifeRuns || 0) : 0) + 1,
    lastMountMs: 0,
    retryTimer: 0
  };

  /* ---------- 1. 默认 Mock 数据（全部为虚构演示数据） ---------- */
  var DEFAULT_DATA = {
    company: '星河科技集团',
    user: { name: '陈总', title: '运营副总裁', dept: '总裁办' },
    weather: { city: '上海', temp: 18, desc: '多云转晴', range: '12° ~ 21°', aqi: '良' },
    kpis: [
      { label: '本月营收', value: 1286.4, unit: '万元', trend: 12.6, note: '较上月', type: 'spark', color: '#2f6bff', series: [820, 932, 901, 1034, 1090, 1130, 1286] },
      { label: '平均审批时长', value: 3.2, unit: '小时', trend: -18.4, goodWhenDown: true, note: '时效达标', type: 'ring', percent: 92, color: '#12b886' },
      { label: '本月新签合同', value: 46, unit: '份', trend: 8.1, note: '较上月', type: 'spark', color: '#f59f00', series: [28, 31, 30, 36, 34, 41, 46] },
      { label: '重点项目进度', value: 76, unit: '%', trend: 5.0, note: '12/16 里程碑', type: 'ring', percent: 76, color: '#7048e8' }
    ],
    todos: {
      pending: [
        { id: 'P-26112', title: '2026 年 Q4 华东区品牌推广预算追加申请', applicant: '王思远', dept: '市场部', type: '费用申请', time: '09:42', priority: 'high', amount: '¥380,000' },
        { id: 'P-26109', title: '星河云平台二期采购合同审批（服务器扩容）', applicant: '刘嘉怡', dept: '信息中心', type: '合同审批', time: '09:15', priority: 'high', amount: '¥1,260,000' },
        { id: 'P-26105', title: '解决方案部 12 月人员招聘计划（8 人）', applicant: '赵一鸣', dept: '人力资源部', type: '人事审批', time: '昨天 17:30', priority: 'mid' },
        { id: 'P-26101', title: '深圳分公司办公室续租方案', applicant: '孙晓彤', dept: '行政部', type: '行政事务', time: '昨天 15:08', priority: 'mid', amount: '¥520,000' },
        { id: 'P-26098', title: '关于调整差旅住宿报销标准的请示', applicant: '周文博', dept: '财务部', type: '制度发布', time: '11-25', priority: 'low' },
        { id: 'P-26094', title: '海外事业部新加坡展会出差申请', applicant: '吴凯', dept: '海外事业部', type: '出差申请', time: '11-25', priority: 'low', amount: '¥46,800' }
      ],
      done: [
        { id: 'P-26090', title: '11 月市场活动物料采购', applicant: '郑雨桐', dept: '市场部', type: '采购申请', time: '11-24', priority: 'mid', amount: '¥86,000' },
        { id: 'P-26083', title: '研发测试环境云资源续费', applicant: '刘嘉怡', dept: '信息中心', type: '费用申请', time: '11-23', priority: 'low', amount: '¥32,400' },
        { id: 'P-26077', title: '销售二部年度渠道返利政策', applicant: '何志强', dept: '销售二部', type: '制度发布', time: '11-22', priority: 'high' }
      ],
      cc: [
        { id: 'C-3051', title: '集团 2027 年度经营目标（征求意见稿）', applicant: '总裁办', dept: '总裁办', type: '公文传阅', time: '11-26', priority: 'high' },
        { id: 'C-3047', title: '信息安全月度巡检报告', applicant: '林夏', dept: '信息中心', type: '报告抄送', time: '11-24', priority: 'low' },
        { id: 'C-3042', title: '华南区客户满意度调研结果', applicant: '许诺', dept: '客户成功部', type: '报告抄送', time: '11-21', priority: 'mid' }
      ]
    },
    performance: {
      unit: '万元',
      current: 'Q4',
      departments: ['销售一部', '销售二部', '解决方案部', '市场部', '海外事业部'],
      quarters: {
        Q1: { actual: [420, 360, 280, 190, 150], target: [400, 380, 260, 200, 180] },
        Q2: { actual: [468, 402, 316, 224, 188], target: [450, 400, 300, 220, 200] },
        Q3: { actual: [512, 438, 352, 246, 236], target: [500, 440, 330, 240, 220] },
        Q4: { actual: [586, 421, 398, 262, 274], target: [560, 460, 380, 250, 260] }
      }
    },
    announcements: [
      { tag: '公告', title: '关于 2027 年元旦放假安排及值班要求的通知', dept: '行政部', date: '11-26', pinned: true, unread: true },
      { tag: '新闻', title: '集团荣获「年度数字化转型标杆企业」称号', dept: '品牌中心', date: '11-25', unread: true },
      { tag: '制度', title: '《费用报销管理办法（2026 修订版）》正式发布', dept: '财务部', date: '11-24' },
      { tag: '通知', title: '信息中心将于本周六 22:00–24:00 进行系统例行维护', dept: '信息中心', date: '11-23' },
      { tag: '新闻', title: '第四季度经营分析会顺利召开，聚焦降本增效', dept: '总裁办', date: '11-21' }
    ],
    apps: [
      { name: '请假申请', icon: 'leave', color: '#2f6bff' },
      { name: '费用报销', icon: 'expense', color: '#12b886', badge: 2 },
      { name: '用车申请', icon: 'car', color: '#f59f00' },
      { name: '会议室预订', icon: 'meeting', color: '#7048e8' },
      { name: '合同管理', icon: 'contract', color: '#1098ad', badge: 1 },
      { name: '考勤打卡', icon: 'attendance', color: '#e8590c' },
      { name: '采购申请', icon: 'purchase', color: '#d6336c' },
      { name: '通讯录', icon: 'contacts', color: '#4c6ef5' },
      { name: '知识库', icon: 'knowledge', color: '#0ca678' }
    ],
    schedule: [
      { time: '09:00', end: '09:30', title: '早间经营晨会', place: '线上 · 视频会议', type: 'meeting' },
      { time: '10:30', end: '11:30', title: '二期采购合同评审会', place: '总部 18F 星河厅', type: 'review' },
      { time: '14:00', end: '15:30', title: '华东区重点客户拜访', place: '客户总部 · 商务车已预约', type: 'visit' },
      { time: '16:00', end: '17:00', title: '季度预算复盘', place: '总部 18F 小会议室', type: 'meeting' },
      { time: '19:30', end: '20:30', title: '海外事业部周会', place: '线上 · 跨时区', type: 'travel' }
    ]
  };

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  if (!global.PORTAL_MOCK_DATA || typeof global.PORTAL_MOCK_DATA !== 'object') global.PORTAL_MOCK_DATA = clone(DEFAULT_DATA);

  /* ---------- 2. 工具函数 ---------- */
  var ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return ESC[c]; }); }
  function num(v, d) { v = Number(v); return isFinite(v) ? v : (d || 0); }
  function arr(a) { return Array.isArray(a) ? a : []; }
  function col(c, d) { return /^#[0-9a-f]{3,8}$/i.test(String(c)) ? c : d; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function fmt(v) {
    v = num(v);
    return Math.abs(v) >= 1000 ? v.toLocaleString('zh-CN', { maximumFractionDigits: 1 }) : String(Math.round(v * 10) / 10);
  }
  function now() { return (global.performance && global.performance.now) ? global.performance.now() : Date.now(); }
  var WEEK = ['日', '一', '二', '三', '四', '五', '六'];
  function greet(h) { return h < 6 ? '夜深了' : h < 9 ? '早上好' : h < 12 ? '上午好' : h < 14 ? '中午好' : h < 18 ? '下午好' : '晚上好'; }
  function clock(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()) + ':' + pad(d.getSeconds()); }
  function hm(d) { return pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function safeLink(u) { return typeof u === 'string' && /^\/(?!\/)/.test(u) ? u : ''; } // 仅允许同源相对路径

  var ICONS = {
    leave: '<rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M9 15l2 2 4-4"/>',
    expense: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6M9 16h3"/>',
    car: '<path d="M4 15.5l1.6-5.2A2 2 0 0 1 7.5 9h9a2 2 0 0 1 1.9 1.3l1.6 5.2V18H4z"/><circle cx="8" cy="18" r="1.6"/><circle cx="16" cy="18" r="1.6"/><path d="M4 13.5h16"/>',
    meeting: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M7.5 9.5h4M7.5 12h6.5"/>',
    contract: '<path d="M14 3H6.5A2.5 2.5 0 0 0 4 5.5v13A2.5 2.5 0 0 0 6.5 21h11a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
    attendance: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    purchase: '<path d="M3 4h2.2l2.3 10.5h10.3L20 7.5H6.3"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
    contacts: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M18 14.6a6 6 0 0 1 3.5 5.4"/>',
    knowledge: '<path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5z"/><path d="M4 20.5v-15M8.5 7.5h7M8.5 11h5"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.6-3.6"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5M12 7.8v.2"/>',
    inbox: '<path d="M3 13l3-8h12l3 8v6H3z"/><path d="M3 13h5l1.5 2.5h5L16 13h5"/>'
  };
  function icon(name, cls) {
    return '<svg' + (cls ? ' class="' + cls + '"' : '') + ' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (ICONS[name] || ICONS.info) + '</svg>';
  }
  var WEATHER_SVG = '<svg class="ep-weather-ico" viewBox="0 0 64 64" aria-hidden="true"><circle cx="24" cy="24" r="10" fill="#ffd43b"/><path d="M24 6v5M24 37v5M6 24h5M37 24h5M11.3 11.3l3.5 3.5M33.2 33.2l3.5 3.5M11.3 36.7l3.5-3.5M33.2 14.8l3.5-3.5" stroke="#ffd43b" stroke-width="3" stroke-linecap="round"/><path d="M23 52h25a10 10 0 0 0 0-20 13 13 0 0 0-24.6 4.6A7.8 7.8 0 0 0 23 52z" fill="#fff" fill-opacity=".95"/></svg>';

  var PRI = { high: ['紧急', 'is-high'], mid: ['重要', 'is-mid'], low: ['普通', 'is-low'] };
  var AV = ['#2f6bff', '#12b886', '#f59f00', '#7048e8', '#e8590c', '#1098ad', '#d6336c'];
  var TAG = { '公告': ['#2f6bff', '#eaf0ff'], '通知': ['#0c8f68', '#e6f8f1'], '新闻': ['#7048e8', '#f0ebff'], '制度': ['#e67700', '#fff6e0'] };
  var SCHED_C = { meeting: '#2f6bff', review: '#7048e8', visit: '#12b886', travel: '#f59f00' };
  var TABS = [['pending', '待审批'], ['done', '已办'], ['cc', '抄送']];

  /* ---------- 3. 片段渲染 ---------- */
  function renderHero(d, t) {
    var u = d.user || {}, w = d.weather || {};
    var pending = arr((d.todos || {}).pending).length;
    var unread = arr(d.announcements).filter(function (a) { return a && a.unread; }).length;
    var date = t.getFullYear() + '年' + (t.getMonth() + 1) + '月' + t.getDate() + '日 星期' + WEEK[t.getDay()];
    function chip(label, n, unit) { return '<span class="ep-chip">' + label + ' <b>' + n + '</b>' + unit + '</span>'; }
    return '<section class="ep-hero">' +
      '<div class="ep-hero-main">' +
        '<div class="ep-hero-eyebrow">' + esc(d.company || '') + ' · 企业门户</div>' +
        '<div class="ep-hero-title">' + greet(t.getHours()) + '，' + esc(u.name || '同事') + '</div>' +
        '<div class="ep-hero-sub">' + date + (u.dept ? ' · ' + esc(u.dept) : '') + (u.title ? ' / ' + esc(u.title) : '') + ' · 祝您工作顺利</div>' +
        '<div class="ep-hero-chips">' + chip('待审批', pending, ' 件') + chip('今日日程', arr(d.schedule).length, ' 项') + chip('未读公告', unread, ' 条') + '</div>' +
      '</div>' +
      '<div class="ep-weather">' + WEATHER_SVG +
        '<div><div class="ep-weather-temp">' + esc(w.temp) + '°</div>' +
        '<div class="ep-weather-desc">' + esc(w.city) + ' · ' + esc(w.desc) + '</div>' +
        '<div class="ep-weather-desc">' + esc(w.range) + (w.aqi ? ' · 空气' + esc(w.aqi) : '') + '</div></div>' +
        '<div class="ep-clock" data-ep-clock>' + clock(t) + '</div>' +
      '</div></section>';
  }

  function spark(series, c, id) {
    var s = arr(series).map(function (v) { return num(v); });
    if (s.length < 2) s = [0, 0];
    var W = 112, H = 44, P = 4;
    var min = Math.min.apply(null, s), max = Math.max.apply(null, s), r = (max - min) || 1;
    var pts = s.map(function (v, i) { return [P + i * (W - P * 2) / (s.length - 1), H - P - (v - min) / r * (H - P * 2 - 6)]; });
    var line = pts.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join(' ');
    var last = pts[pts.length - 1];
    var area = 'M' + pts[0][0].toFixed(1) + ',' + H + ' L' + line.split(' ').join(' L') + ' L' + last[0].toFixed(1) + ',' + H + ' Z';
    return '<svg class="ep-kpi-viz" viewBox="0 0 112 44" aria-hidden="true"><defs><linearGradient id="' + id + '" x1="0" y1="0" x2="0" y2="1">' +
      '<stop offset="0" stop-color="' + c + '" stop-opacity=".30"/><stop offset="1" stop-color="' + c + '" stop-opacity="0"/></linearGradient></defs>' +
      '<path d="' + area + '" fill="url(#' + id + ')"/>' +
      '<polyline points="' + line + '" fill="none" stroke="' + c + '" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>' +
      '<circle cx="' + last[0].toFixed(1) + '" cy="' + last[1].toFixed(1) + '" r="3.2" fill="#fff" stroke="' + c + '" stroke-width="2"/></svg>';
  }

  function ring(pct, c) {
    pct = Math.max(0, Math.min(100, num(pct)));
    var C = 2 * Math.PI * 26, off = C * (1 - pct / 100);
    return '<svg class="ep-kpi-ring" viewBox="0 0 64 64" aria-hidden="true">' +
      '<circle cx="32" cy="32" r="26" fill="none" stroke="#eef1f6" stroke-width="7"/>' +
      '<circle class="ep-ring-arc" cx="32" cy="32" r="26" fill="none" stroke="' + c + '" stroke-width="7" stroke-linecap="round" stroke-dasharray="' + C.toFixed(2) +
      '" stroke-dashoffset="' + off.toFixed(2) + '" transform="rotate(-90 32 32)" style="--ep-c:' + C.toFixed(2) + '"/>' +
      '<text class="ep-ring-text" x="32" y="36.5" text-anchor="middle">' + Math.round(pct) + '%</text></svg>';
  }

  function renderKpis(d, uid) {
    return arr(d.kpis).slice(0, 4).map(function (k, i) {
      k = k || {};
      var c = col(k.color, '#2f6bff'), t = num(k.trend), good = k.goodWhenDown ? t <= 0 : t >= 0;
      var viz = k.type === 'ring' ? ring(k.percent, c) : spark(k.series, c, uid + '-sp' + i);
      return '<div class="ep-card ep-kpi" style="--k:' + c + ';animation-delay:' + (i * 60) + 'ms">' +
        '<div class="ep-kpi-info"><div class="ep-kpi-label">' + esc(k.label) + '</div>' +
        '<div class="ep-kpi-value">' + esc(fmt(k.value)) + '<span class="ep-kpi-unit">' + esc(k.unit) + '</span></div>' +
        '<div class="ep-kpi-foot"><span class="ep-kpi-trend ' + (good ? 'is-good' : 'is-bad') + '">' + (t >= 0 ? '▲ ' : '▼ ') + Math.abs(t).toFixed(1) + '%</span>' +
        '<span>' + esc(k.note || '较上月') + '</span></div></div>' + viz + '</div>';
    }).join('');
  }

  function hl(text, q) {
    var s = esc(text);
    if (!q) return s;
    var eq = esc(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return s.replace(new RegExp(eq, 'gi'), function (m) { return '<mark class="ep-mark">' + m + '</mark>'; });
  }

  function renderTabs(st) {
    return TABS.map(function (t) {
      var n = arr((st.data.todos || {})[t[0]]).length;
      return '<button type="button" class="ep-tab' + (st.tab === t[0] ? ' is-active' : '') + '" data-ep-tab="' + t[0] + '">' + t[1] + '<span class="ep-tab-count">' + n + '</span></button>';
    }).join('');
  }

  function renderTodoList(st) {
    var q = st.query.replace(/^\s+|\s+$/g, ''), ql = q.toLowerCase();
    var items = arr((st.data.todos || {})[st.tab]).filter(function (t) {
      return t && (!ql || [t.title, t.applicant, t.dept, t.type, t.id].join(' ').toLowerCase().indexOf(ql) > -1);
    });
    if (!items.length) {
      return '<div class="ep-empty">' + icon(q ? 'search' : 'inbox') + '<div>' + (q ? '未找到与「' + esc(q) + '」相关的事项' : '暂无事项，休息一下吧') + '</div></div>';
    }
    return items.map(function (t) {
      var p = PRI[t.priority] || PRI.low, name = String(t.applicant || '?');
      var side = st.tab === 'pending'
        ? '<button type="button" class="ep-btn" data-ep-approve="' + esc(t.id) + '">同意</button>'
        : '<span class="ep-status' + (st.tab === 'cc' ? ' is-cc' : '') + '">' + (st.tab === 'cc' ? '已阅' : '已同意') + '</span>';
      return '<div class="ep-todo" role="button" tabindex="0" data-ep-todo="' + esc(t.id) + '">' +
        '<span class="ep-avatar" style="background:' + AV[name.charCodeAt(0) % AV.length] + '">' + esc(name.slice(-2)) + '</span>' +
        '<div class="ep-todo-main"><div class="ep-todo-title"><span class="ep-badge ' + p[1] + '">' + p[0] + '</span>' + hl(t.title, q) + '</div>' +
        '<div class="ep-todo-meta"><span>' + hl(t.applicant, q) + ' · ' + hl(t.dept, q) + '</span><span>' + hl(t.type, q) + '</span><span>' + hl(t.id, q) + '</span>' +
        (t.amount ? '<span class="ep-amount">' + esc(t.amount) + '</span>' : '') + '</div></div>' +
        '<div class="ep-todo-side"><span class="ep-todo-time">' + esc(t.time) + '</span>' + side + '</div></div>';
    }).join('');
  }

  function niceMax(v) {
    if (v <= 0) return 10;
    var e = Math.pow(10, Math.floor(Math.log(v) / Math.LN10)), f = v / e;
    var steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
    for (var i = 0; i < steps.length; i++) if (f <= steps[i]) return steps[i] * e;
    return 10 * e;
  }

  function quarterData(st, q) {
    var p = st.data.performance || {}, depts = arr(p.departments), qd = (p.quarters || {})[q] || {};
    return {
      depts: depts,
      A: depts.map(function (_, i) { return num(arr(qd.actual)[i]); }),
      T: depts.map(function (_, i) { return num(arr(qd.target)[i]); })
    };
  }
  function quarterKeys(st) { return Object.keys((st.data.performance || {}).quarters || {}); }

  function renderQTabs(st) {
    return quarterKeys(st).map(function (k) {
      return '<button type="button" class="ep-tab' + (k === st.quarter ? ' is-active' : '') + '" data-ep-q="' + esc(k) + '">' + esc(k) + '</button>';
    }).join('');
  }

  function renderChart(st) {
    var q = quarterData(st, st.quarter), n = Math.max(q.depts.length, 1), unit = esc((st.data.performance || {}).unit || '');
    var W = 640, H = 250, L = 46, R = 12, TP = 22, B = 34, pw = W - L - R, ph = H - TP - B;
    var max = niceMax(Math.max.apply(null, q.A.concat(q.T, [1])) * 1.05);
    function y(v) { return TP + ph - Math.max(0, v) / max * ph; }
    var gw = pw / n, bw = Math.min(42, gw * 0.42), grid = '', hits = '', bars = '', labels = '', pts = [], dots = '';
    for (var k = 0; k <= 5; k++) {
      var gy = y(max * k / 5).toFixed(1);
      grid += '<line class="ep-grid-line" x1="' + L + '" x2="' + (W - R) + '" y1="' + gy + '" y2="' + gy + '"/>' +
        '<text class="ep-axis-label" x="' + (L - 8) + '" y="' + (+gy + 4) + '" text-anchor="end">' + fmt(max * k / 5) + '</text>';
    }
    q.depts.forEach(function (name, i) {
      var cx = L + gw * i + gw / 2, a = q.A[i], ya = y(a), ok = a >= q.T[i];
      hits += '<rect class="ep-hit" data-ep-bar="' + i + '" x="' + (L + gw * i).toFixed(1) + '" y="' + TP + '" width="' + gw.toFixed(1) + '" height="' + ph + '" rx="8"/>';
      bars += '<rect class="ep-bar" data-ep-barrect="' + i + '" style="animation-delay:' + (i * 70) + 'ms" x="' + (cx - bw / 2).toFixed(1) + '" y="' + ya.toFixed(1) +
        '" width="' + bw.toFixed(1) + '" height="' + Math.max(TP + ph - ya, 0).toFixed(1) + '" rx="6" fill="url(#' + st.uid + (ok ? '-ok' : '-low') + ')"/>' +
        '<text class="ep-bar-val" x="' + cx.toFixed(1) + '" y="' + (Math.min(ya, y(q.T[i])) - 8).toFixed(1) + '" text-anchor="middle">' + fmt(a) + '</text>';
      labels += '<text class="ep-axis-label ep-axis-x" x="' + cx.toFixed(1) + '" y="' + (H - 10) + '" text-anchor="middle">' + esc(name) + '</text>';
      pts.push(cx.toFixed(1) + ',' + y(q.T[i]).toFixed(1));
      dots += '<circle class="ep-target-dot" cx="' + cx.toFixed(1) + '" cy="' + y(q.T[i]).toFixed(1) + '" r="3.5"/>';
    });
    var sumA = 0, sumT = 0, best = -1;
    q.A.forEach(function (v, i) { sumA += v; sumT += q.T[i]; if (best < 0 || v / (q.T[i] || 1) > q.A[best] / (q.T[best] || 1)) best = i; });
    var rate = sumT ? sumA / sumT * 100 : 0;
    return '<div class="ep-legend"><span><i style="background:linear-gradient(#2f6bff,#7aa2ff)"></i>实际（达成）</span><span><i style="background:linear-gradient(#ff8787,#ffc2c2)"></i>实际（未达成）</span><span><i class="is-target"></i>目标</span><span>单位：' + unit + '</span></div>' +
      '<div class="ep-chart-wrap" data-ep-chartwrap>' +
      '<svg class="ep-chart" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="部门季度业绩图">' +
      '<defs><linearGradient id="' + st.uid + '-ok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2f6bff"/><stop offset="1" stop-color="#8fb0ff"/></linearGradient>' +
      '<linearGradient id="' + st.uid + '-low" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7b7b"/><stop offset="1" stop-color="#ffc9c9"/></linearGradient></defs>' +
      grid + hits + bars + '<polyline class="ep-target-line" points="' + pts.join(' ') + '"/>' + dots + labels + '</svg>' +
      '<div class="ep-tip" data-ep-tip data-ep-volatile></div></div>' +
      '<div class="ep-sum">' +
        '<div class="ep-sum-item"><div class="ep-sum-label">' + esc(st.quarter) + ' 实际合计</div><div class="ep-sum-val">' + fmt(sumA) + ' ' + unit + '</div></div>' +
        '<div class="ep-sum-item"><div class="ep-sum-label">目标合计</div><div class="ep-sum-val">' + fmt(sumT) + ' ' + unit + '</div></div>' +
        '<div class="ep-sum-item"><div class="ep-sum-label">整体完成率</div><div class="ep-sum-val ' + (rate >= 100 ? 'is-good' : 'is-bad') + '">' + rate.toFixed(1) + '%</div></div>' +
        '<div class="ep-sum-item"><div class="ep-sum-label">完成率最佳</div><div class="ep-sum-val">' + (best >= 0 ? esc(q.depts[best]) : '-') + '</div></div>' +
      '</div>';
  }

  function renderNotices(d) {
    return arr(d.announcements).map(function (a, i) {
      a = a || {};
      var c = TAG[a.tag] || TAG['公告'];
      return '<div class="ep-notice" role="button" tabindex="0" data-ep-notice="' + i + '">' +
        '<span class="ep-notice-tag" style="color:' + c[0] + ';background:' + c[1] + '">' + esc(a.tag || '公告') + '</span>' +
        '<div class="ep-notice-main"><div class="ep-notice-title">' + (a.pinned ? '<span class="ep-pin">置顶</span>' : '') + esc(a.title) +
        (a.unread ? '<i class="ep-new-dot"></i>' : '') + '</div><div class="ep-notice-meta">' + esc(a.dept) + ' · ' + esc(a.date) + '</div></div></div>';
    }).join('');
  }

  function renderApps(d) {
    return arr(d.apps).slice(0, 9).map(function (a, i) {
      a = a || {};
      return '<div class="ep-app" role="button" tabindex="0" data-ep-app="' + i + '" title="' + esc(a.name) + '">' +
        '<span class="ep-app-ico" style="--c:' + col(a.color, '#2f6bff') + '">' + icon(a.icon) + '</span>' +
        '<span class="ep-app-name">' + esc(a.name) + '</span>' +
        (num(a.badge) > 0 ? '<span class="ep-app-badge">' + (num(a.badge) > 99 ? '99+' : num(a.badge)) + '</span>' : '') + '</div>';
    }).join('');
  }

  function renderSchedule(d, t) {
    var dow = t.getDay() || 7, week = '';
    for (var i = 0; i < 7; i++) {
      var dt = new Date(t.getFullYear(), t.getMonth(), t.getDate() - dow + 1 + i), today = i === dow - 1;
      week += '<div class="ep-day' + (today ? ' is-today' : '') + '"><span>' + (today ? '今天' : '周' + WEEK[dt.getDay()]) + '</span><b>' + dt.getDate() + '</b></div>';
    }
    var cur = hm(t), nextDone = false;
    var list = arr(d.schedule).filter(Boolean).slice().sort(function (a, b) { return String(a.time).localeCompare(String(b.time)); });
    var items = list.map(function (s, i) {
      var start = String(s.time || ''), end = String(s.end || s.time || ''), cls = '', flag = '';
      if (end < cur) cls = ' is-past';
      else if (start <= cur) { cls = ' is-now'; flag = '进行中'; }
      else if (!nextDone) { cls = ' is-next'; flag = '即将开始'; nextDone = true; }
      return '<div class="ep-sched' + cls + '" role="button" tabindex="0" data-ep-sched="' + i + '">' +
        '<div class="ep-sched-time">' + esc(start) + '</div>' +
        '<div class="ep-sched-body" style="--c:' + (SCHED_C[s.type] || '#2f6bff') + '"><div class="ep-sched-title"><span>' + esc(s.title) + '</span>' +
        (flag ? '<em class="ep-sched-flag">' + flag + '</em>' : '') + '</div>' +
        '<div class="ep-sched-place">' + esc(start) + (s.end ? '–' + esc(s.end) : '') + ' · ' + esc(s.place) + '</div></div></div>';
    }).join('');
    return { week: week, items: items || '<div class="ep-empty">' + icon('inbox') + '<div>今日暂无日程</div></div>', list: list };
  }

  /* ---------- 4. 挂载 / 实例 ---------- */
  function resolve(target) {
    if (!target) return doc.querySelector('[data-e10-portal]') || doc.querySelector('.e10-portal-root');
    if (typeof target === 'string') return doc.querySelector(target);
    return target && target.nodeType === 1 ? target : null;
  }
  function attached(el) { return !!(el && doc.documentElement.contains(el)); }

  function mount(target, data) {
    var t0 = now();
    var root = resolve(target);
    if (!root) return null;
    if (root.__e10Portal) root.__e10Portal.destroy();                               // 同一容器：先回收再挂载（幂等）
    REG.instances.slice().forEach(function (it) { if (!attached(it.root)) it.destroy(); }); // 回收已脱离文档的旧实例

    var src = (data && typeof data === 'object') ? data : (global.PORTAL_MOCK_DATA || DEFAULT_DATA);
    var st = { data: clone(src), tab: 'pending', query: '', quarter: '', uid: 'e10p-' + Math.random().toString(36).slice(2, 8), tipIdx: -1 };
    var qk = quarterKeys(st);
    st.quarter = qk.indexOf((st.data.performance || {}).current) > -1 ? st.data.performance.current : (qk[qk.length - 1] || '');

    var offs = [], timers = [], ro = null, toastTimer = 0, schedList = [];
    var inst = { root: root, version: VERSION, state: st, destroyed: false };

    function on(el, type, fn) { el.addEventListener(type, fn, false); offs.push(function () { el.removeEventListener(type, fn, false); }); }
    function $(sel) { return root.querySelector(sel); }
    function up(node, attr) {
      while (node && node !== root && node.nodeType === 1) { if (node.hasAttribute(attr)) return node; node = node.parentNode; }
      return null;
    }

    function panel(title, tools, body, extra) {
      return '<section class="ep-card ep-panel"' + (extra || '') + '><div class="ep-panel-hd"><div class="ep-panel-title">' + title + '</div>' +
        '<div class="ep-hd-tools">' + tools + '</div></div>' + body + '</section>';
    }
    function more(name) { return '<a class="ep-link" role="button" tabindex="0" data-ep-more="' + name + '">更多 ›</a>'; }

    function renderAll() {
      var t = new Date(), d = st.data, sc = renderSchedule(d, t);
      schedList = sc.list;
      root.innerHTML =
        '<div data-ep-hero>' + renderHero(d, t) + '</div>' +
        '<div class="ep-kpis">' + renderKpis(d, st.uid) + '</div>' +
        '<div class="ep-main"><div class="ep-col">' +
          panel('待办审批中心',
            '<div class="ep-tabs" data-ep-tabs>' + renderTabs(st) + '</div>' +
            '<label class="ep-search">' + icon('search') + '<input type="text" data-ep-search placeholder="搜索标题 / 申请人 / 部门 / 单号" value="' + esc(st.query) + '" autocomplete="off"></label>',
            '<div class="ep-todo-list" data-ep-todolist>' + renderTodoList(st) + '</div>') +
          panel('部门季度业绩', '<div class="ep-tabs" data-ep-qtabs>' + renderQTabs(st) + '</div>', '<div data-ep-chart>' + renderChart(st) + '</div>') +
        '</div><div class="ep-col">' +
          panel('公司公告 · 新闻', more('公司公告'), '<div data-ep-notices>' + renderNotices(d) + '</div>') +
          panel('快捷应用', more('全部应用'), '<div class="ep-apps">' + renderApps(d) + '</div>') +
          panel('日程提醒', more('我的日程'), '<div class="ep-week">' + sc.week + '</div><div class="ep-sched-list">' + sc.items + '</div>') +
        '</div></div>' +
        '<div class="ep-foot">' + esc(d.company || '') + ' 企业门户 · 演示数据均为虚构 · HTML 组件 v' + VERSION + '</div>' +
        '<div class="ep-toast" data-ep-toast data-ep-volatile role="status" aria-live="polite"></div>';
    }
    function refreshTodos() { $('[data-ep-tabs]').innerHTML = renderTabs(st); $('[data-ep-todolist]').innerHTML = renderTodoList(st); }
    function refreshHero() { $('[data-ep-hero]').innerHTML = renderHero(st.data, new Date()); }
    function refreshChart() { st.tipIdx = -1; $('[data-ep-qtabs]').innerHTML = renderQTabs(st); $('[data-ep-chart]').innerHTML = renderChart(st); }

    function toast(title, desc, kind) {
      var el = $('[data-ep-toast]');
      if (!el) return;
      var r = root.getBoundingClientRect();
      el.style.top = Math.max(16, Math.min(16 - r.top, r.height - 110)) + 'px'; // 始终出现在可视区域内
      el.innerHTML = '<span class="ep-toast-ico is-' + (kind || 'ok') + '">' + icon(kind === 'info' ? 'info' : 'check') + '</span>' +
        '<div class="ep-toast-body"><div class="ep-toast-title">' + esc(title) + '</div><div class="ep-toast-desc">' + esc(desc) + '</div></div>' +
        '<button type="button" class="ep-toast-x" data-ep-toast-close aria-label="关闭">×</button>';
      el.classList.add('is-show');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(function () { el.classList.remove('is-show'); }, 3600);
    }
    inst.toast = toast;

    function findTodo(id) {
      var td = st.data.todos || {};
      for (var k in td) if (Object.prototype.hasOwnProperty.call(td, k)) {
        var l = arr(td[k]);
        for (var i = 0; i < l.length; i++) if (l[i] && String(l[i].id) === id) return { list: l, idx: i, item: l[i], key: k };
      }
      return null;
    }
    function approve(id) {
      var f = findTodo(id);
      if (!f || f.key !== 'pending') return;
      var it = f.list.splice(f.idx, 1)[0];
      it.time = hm(new Date());
      st.data.todos.done = arr(st.data.todos.done);
      st.data.todos.done.unshift(it);
      refreshTodos(); refreshHero();
      toast('已同意 · ' + it.id, '「' + it.title + '」已流转至下一审批节点（演示环境，未提交真实流程）。', 'ok');
    }
    function openTodo(id) {
      var f = findTodo(id);
      if (!f) return;
      var it = f.item, link = safeLink(it.link);
      if (link) { global.open(link, '_blank'); return; }
      toast('审批详情 · ' + it.id, (it.applicant || '') + '（' + (it.dept || '') + '）提交的「' + (it.type || '') + '」' + (it.amount ? '，金额 ' + it.amount : '') +
        '。实际部署时可配置 link 字段跳转至 e10 流程表单。', 'info');
    }

    function showTip(i) {
      var wrap = $('[data-ep-chartwrap]'), tip = $('[data-ep-tip]'), bar = $('[data-ep-barrect="' + i + '"]');
      if (!wrap || !tip || !bar) return;
      if (st.tipIdx !== i) {
        st.tipIdx = i;
        var q = quarterData(st, st.quarter), keys = quarterKeys(st), pi = keys.indexOf(st.quarter) - 1;
        var a = q.A[i], t = q.T[i], rate = t ? a / t * 100 : 0, unit = esc((st.data.performance || {}).unit || '');
        var prevA = pi >= 0 ? quarterData(st, keys[pi]).A[i] : 0, qoq = prevA ? (a - prevA) / prevA * 100 : null;
        tip.innerHTML = '<div class="ep-tip-title">' + esc(q.depts[i]) + ' · ' + esc(st.quarter) + '</div>' +
          '<div class="ep-tip-row"><i style="background:' + (a >= t ? '#5b8cff' : '#ff8787') + '"></i>实际<b>' + fmt(a) + ' ' + unit + '</b></div>' +
          '<div class="ep-tip-row"><i style="background:#f59f00"></i>目标<b>' + fmt(t) + ' ' + unit + '</b></div>' +
          '<div class="ep-tip-row">完成率<b class="' + (rate >= 100 ? 'is-good' : 'is-bad') + '">' + rate.toFixed(1) + '%</b></div>' +
          (qoq === null ? '' : '<div class="ep-tip-row">环比上季<b class="' + (qoq >= 0 ? 'is-good' : 'is-bad') + '">' + (qoq >= 0 ? '+' : '') + qoq.toFixed(1) + '%</b></div>');
        var hits = root.querySelectorAll('[data-ep-bar]');
        for (var h = 0; h < hits.length; h++) hits[h].classList[String(h) === String(i) ? 'add' : 'remove']('is-on');
      }
      var wr = wrap.getBoundingClientRect(), br = bar.getBoundingClientRect();
      var x = br.left + br.width / 2 - wr.left, half = (tip.offsetWidth || 170) / 2;
      x = Math.max(half, Math.min(wr.width - half, x));
      tip.style.left = x + 'px';
      tip.style.top = Math.max(br.top - wr.top - 18, 70) + 'px';
      tip.classList.add('is-show');
    }
    function hideTip() {
      var tip = $('[data-ep-tip]');
      if (tip) tip.classList.remove('is-show');
      if (st.tipIdx > -1) {
        var hits = root.querySelectorAll('[data-ep-bar]');
        for (var h = 0; h < hits.length; h++) hits[h].classList.remove('is-on');
      }
      st.tipIdx = -1;
    }

    /* --- 事件：全部委托在 root 上，固定 5 个监听器（+ 无 ResizeObserver 时 1 个 resize 兜底） --- */
    on(root, 'click', function (e) {
      var el, tg = e.target;
      if ((el = up(tg, 'data-ep-toast-close'))) { var te = $('[data-ep-toast]'); if (te) te.classList.remove('is-show'); return; }
      if ((el = up(tg, 'data-ep-approve'))) { approve(el.getAttribute('data-ep-approve')); return; }
      if ((el = up(tg, 'data-ep-tab'))) { st.tab = el.getAttribute('data-ep-tab'); refreshTodos(); return; }
      if ((el = up(tg, 'data-ep-todo'))) { openTodo(el.getAttribute('data-ep-todo')); return; }
      if ((el = up(tg, 'data-ep-q'))) { st.quarter = el.getAttribute('data-ep-q'); refreshChart(); return; }
      if ((el = up(tg, 'data-ep-bar'))) { showTip(+el.getAttribute('data-ep-bar')); return; }
      if ((el = up(tg, 'data-ep-notice'))) {
        var n = arr(st.data.announcements)[+el.getAttribute('data-ep-notice')];
        if (!n) return;
        var nl = safeLink(n.link);
        if (nl) { global.open(nl, '_blank'); }
        n.unread = false;
        $('[data-ep-notices]').innerHTML = renderNotices(st.data); refreshHero();
        if (!nl) toast(n.tag + ' · ' + n.dept, '「' + n.title + '」已标记为已读。可配置 link 字段跳转至 e10 文档 / 公告详情。', 'info');
        return;
      }
      if ((el = up(tg, 'data-ep-app'))) {
        var a = arr(st.data.apps)[+el.getAttribute('data-ep-app')];
        if (!a) return;
        var al = safeLink(a.link);
        if (al) global.open(al, '_blank'); else toast('正在打开「' + a.name + '」', '演示环境：可通过 link 字段配置为 e10 对应流程 / 模块入口（同源相对路径）。', 'info');
        return;
      }
      if ((el = up(tg, 'data-ep-sched'))) {
        var s = schedList[+el.getAttribute('data-ep-sched')];
        if (s) toast('日程 · ' + s.time + (s.end ? '–' + s.end : ''), s.title + ' · ' + s.place + '。已为您设置会前 15 分钟提醒（演示）。', 'ok');
        return;
      }
      if ((el = up(tg, 'data-ep-more'))) { toast('「' + el.getAttribute('data-ep-more') + '」', '演示环境：列表页可链接至 e10 对应模块。', 'info'); }
    });
    on(root, 'keydown', function (e) {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      var t = e.target;
      if (t && t.getAttribute && t.getAttribute('role') === 'button') { e.preventDefault(); t.click(); }
    });
    on(root, 'input', function (e) {
      if (!e.target || !e.target.hasAttribute || !e.target.hasAttribute('data-ep-search')) return;
      st.query = e.target.value;
      $('[data-ep-todolist]').innerHTML = renderTodoList(st);
    });
    on(root, 'mousemove', function (e) {
      var el = up(e.target, 'data-ep-bar');
      if (el) showTip(+el.getAttribute('data-ep-bar')); else if (st.tipIdx > -1) hideTip();
    });
    on(root, 'mouseleave', hideTip);

    /* --- 按组件自身宽度自适应（e10 门户栏宽不固定，比媒体查询可靠） --- */
    function sizeIt(w) {
      if (!w) return;
      var s = w < 640 ? 'sm' : w < 1040 ? 'md' : 'lg';
      if (root.getAttribute('data-ep-size') !== s) root.setAttribute('data-ep-size', s);
    }
    if (global.ResizeObserver) {
      ro = new global.ResizeObserver(function (en) { if (en[0]) sizeIt(en[0].contentRect.width); });
      ro.observe(root);
    } else {
      on(global, 'resize', function () { sizeIt(root.clientWidth); });
    }

    /* --- 时钟：容器脱离文档（SPA 路由切走）时自动回收实例 --- */
    timers.push(setInterval(function () {
      if (!attached(root)) { destroy(); return; }
      var c = $('[data-ep-clock]');
      if (c) c.textContent = clock(new Date());
    }, 1000));

    function destroy() {
      if (inst.destroyed) return;
      inst.destroyed = true;
      for (var i = 0; i < offs.length; i++) offs[i]();
      offs.length = 0;
      for (var j = 0; j < timers.length; j++) clearInterval(timers[j]);
      timers.length = 0;
      clearTimeout(toastTimer);
      if (ro) { ro.disconnect(); ro = null; }
      if (root.__e10Portal === inst) {
        try { delete root.__e10Portal; } catch (e) { root.__e10Portal = undefined; }
        root.innerHTML = '';
        root.removeAttribute('data-e10-portal-mounted');
        root.removeAttribute('data-ep-size');
      }
      var k = REG.instances.indexOf(inst);
      if (k > -1) REG.instances.splice(k, 1);
    }
    inst.destroy = destroy;
    inst.listenerCount = function () { return offs.length; };
    inst.timerCount = function () { return timers.length; };
    inst.update = function (nd) {
      if (nd && typeof nd === 'object') st.data = clone(nd);
      var keys = quarterKeys(st);
      if (keys.indexOf(st.quarter) < 0) st.quarter = keys[keys.length - 1] || '';
      renderAll();
    };

    if (!root.classList.contains('e10-portal-root')) root.classList.add('e10-portal-root');
    renderAll();
    sizeIt(root.clientWidth);
    root.setAttribute('data-e10-portal-mounted', VERSION);
    root.__e10Portal = inst;
    REG.instances.push(inst);
    REG.mounts++;
    REG.lastMountMs = now() - t0;
    return inst;
  }

  function unmount(target) {
    if (!target) { REG.instances.slice().forEach(function (it) { it.destroy(); }); return; }
    var root = resolve(target);
    if (root && root.__e10Portal) root.__e10Portal.destroy();
  }

  global.E10PortalMount = mount;
  global.E10PortalUnmount = unmount;
  global.E10PortalDefaults = function () { return clone(DEFAULT_DATA); };
  global.E10PortalStats = function () {
    var l = 0, t = 0;
    REG.instances.forEach(function (it) { l += it.listenerCount(); t += it.timerCount(); });
    return { version: VERSION, iifeRuns: REG.iifeRuns, mounts: REG.mounts, instances: REG.instances.length, listeners: l, timers: t, lastMountMs: REG.lastMountMs };
  };

  /* ---------- 5. 自动挂载（不依赖 DOMContentLoaded） ---------- */
  function autoMount(tries) {
    var nodes = doc.querySelectorAll('[data-e10-portal]'), found = false;
    for (var i = 0; i < nodes.length; i++) {
      found = true;
      if (!nodes[i].__e10Portal && nodes[i].getAttribute('data-e10-portal') !== 'manual') mount(nodes[i]);
    }
    if (!found && tries < 40) REG.retryTimer = setTimeout(function () { autoMount(tries + 1); }, 150);
  }
  autoMount(0);
})(window);
