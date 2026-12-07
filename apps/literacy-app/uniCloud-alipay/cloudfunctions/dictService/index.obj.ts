const { Segment, useDefault } = require('segmentit');
const dict = require('./dictionary.js'); // 单字库 { 我: {...} }
const idiomList = require('./data/idiom.json'); // 成语库 [{word, explanation, ...}]
const ciList = require('./data/ci.json'); // 词语库 [{ci, explanation, pinyin, derivation, example}]

const YD_DEBUG =
  process.env.YD_DEBUG === '1' || process.env.YD_DEBUG === 'true';
// 只有英文才请求有道；中文（phrase）只查本地词库。改为 false 则中文也查有道
const EN_ONLY_YOUDAO = true;

/* ============ 0. 本地词库构建 & segmentit 初始化 ============ */
const idiomMap = new Map();
const wordMap = new Map();
const customWords = [];

for (const it of idiomList) {
  if (!it.word) continue;
  idiomMap.set(it.word, it);
  customWords.push(it.word);
}

for (const it of ciList) {
  if (!it.ci || it.ci.length <= 1) continue;
  wordMap.set(it.ci, {
    word: it.ci,
    explanation: it.explanation,
    pinyin: it.pinyin || '',
    derivation: it.derivation || '',
    example: it.example || '',
  });
  customWords.push(it.ci);
}

const segmentit = useDefault(new Segment());
try {
  if (customWords.length) segmentit.loadDict(customWords);
} catch (e) {
  console.warn('[segmentit] 自定义词典加载失败，使用默认词典', e.message);
}

/* ============ 1. 有道请求：间隔 + 并发闸 + 重试 + 缓存 ============ */
const YOUDAO_API = 'https://dict.youdao.com/jsonapi?q=';
const INTERVAL_MS = Number(process.env.YD_INTERVAL || 300);
const CONCURRENCY = Math.max(1, Number(process.env.YD_CONCURRENCY || 2));
const RETRY = 2;
const TIMEOUT_MS = 5000;
const cache = new Map();

let _last = 0;
let _slotChain = Promise.resolve();
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function slot() {
  const task = _slotChain.then(async () => {
    const wait = _last + INTERVAL_MS - Date.now();
    if (wait > 0) await sleep(wait);
    _last = Date.now();
  });
  _slotChain = task.catch(() => {});
  return task;
}

function parseYoudaoBody(txt) {
  const s = txt.trim();
  if (!s.startsWith('<')) return JSON.parse(s);
  const openTag = '<p id="p-0">';
  const open = s.indexOf(openTag);
  const close = s.lastIndexOf('</p>');
  if (open !== -1 && close !== -1 && close > open) {
    return JSON.parse(s.slice(open + openTag.length, close));
  }
  return JSON.parse(s);
}

async function fetchYoudao(word) {
  if (cache.has(word)) return cache.get(word);

  let lastErr;
  for (let i = 0; i <= RETRY; i++) {
    let timer;
    try {
      await slot();
      const ctrl = new AbortController();
      timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);

      const res = await fetch(YOUDAO_API + encodeURIComponent(word), {
        headers: {
          'User-Agent':
            'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/124 Safari/537.36',
          Accept: 'application/json, text/plain, */*',
          'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
          Referer: 'https://dict.youdao.com/',
        },
        signal: ctrl.signal,
      });
      if (!res.ok) throw new Error('HTTP ' + res.status);

      const json = parseYoudaoBody(await res.text());
      if (YD_DEBUG)
        console.log(
          '[youdao] ok:',
          word,
          'topKeys=',
          Object.keys(json || {}).slice(0, 8),
        );
      cache.set(word, json);
      return json;
    } catch (e) {
      lastErr = e;
      if (i < RETRY) await sleep(300 * (i + 1));
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  if (YD_DEBUG) console.warn('[youdao] fail detail:', word, lastErr);
  console.warn('[youdao] fail:', word, lastErr && lastErr.message);
  cache.set(word, null);
  return null;
}

async function pool(items, limit, worker) {
  const ret = new Array(items.length);
  if (!items.length) return ret;

  let idx = 0;
  const n = Math.max(1, Math.min(limit, items.length));
  const runners = Array.from({ length: n }, async () => {
    while (idx < items.length) {
      const i = idx++;
      try {
        ret[i] = await worker(items[i], i);
      } catch (e) {
        console.error('[pool] worker error at index', i, e);
        ret[i] = null;
      }
    }
  });
  await Promise.all(runners);
  return ret;
}

/* ============ 2. 有道返回 → 统一结构 ============ */
function stripHtml(s) {
  return String(s || '').replace(/<[^>]+>/g, '');
}

function normalize(word, raw) {
  if (!raw) return null;
  try {
    const simple = raw.simple?.word?.[0];
    const phonetic = simple
      ? { uk: simple.ukphone || '', us: simple.usphone || '' }
      : {};

    let enDef = '';
    // 不需要英文释义了，直接用 examples 就行
    // const ee = raw.ee?.word?.trs;
    // if (Array.isArray(ee)) {
    // 	enDef = ee.slice(0, 3).map(t => {
    // 		const tr = (t.tr || []).map(x => x?.l?.i).filter(Boolean).join('; ');
    // 		return `${t.pos || ''} ${tr}`.trim();
    // 	}).join(' | ');
    // }

    const pairs = raw.blng_sents_part?.sentence_pair || [];
    const examples = pairs.slice(0, 2).map((p) => ({
      en: stripHtml(p.sentence_eng),
      zh: stripHtml(p.sentence_translation),
      source: p.source || '',
    }));

    // 中文释义：expand_ec（柯林斯/精选）→ ec（基础词典）→ web_trans
    let zh = [];

    const expandEc = raw.expand_ec?.word;
    if (Array.isArray(expandEc)) {
      zh = expandEc
        .slice(0, 4)
        .map((w) => {
          const pos = w.transList?.[0]?.detailPos;
          return `${pos ? pos + ' ' : ''}${w.trans || ''}`.trim();
        })
        .filter(Boolean);
    }

    if (!zh.length) {
      const ec = raw.ec?.word;
      if (Array.isArray(ec)) {
        const buf = [];
        for (const w of ec) {
          for (const tr of w.trs || []) {
            for (const t of tr.tr || []) {
              const i = t.l?.i;
              if (Array.isArray(i)) buf.push(...i);
              else if (typeof i === 'string') buf.push(i);
            }
          }
          if (buf.length >= 4) break;
        }
        zh = buf
          .slice(0, 4)
          .map((s) => String(s).trim())
          .filter(Boolean);
      }
    }

    if (!zh.length) {
      const wt = raw.web_trans?.['web-translation'];
      if (Array.isArray(wt) && wt[0]) {
        zh = (wt[0].trans || [])
          .slice(0, 3)
          .map((t) => t.value)
          .filter(Boolean);
      }
    }

    const rel = [];
    const rels = raw.rel_word?.rels;
    if (Array.isArray(rels)) {
      for (const r of rels) {
        for (const w of (r.words || []).slice(0, 3)) {
          rel.push(`${w.word} ${w.tran || ''}`.trim());
        }
      }
    }

    if (!zh.length && !enDef && !examples.length) return null;

    return {
      word,
      phonetic,
      zh,
      en: enDef,
      examples,
      derivation: rel.join('、'),
      source: 'youdao',
    };
  } catch {
    return null;
  }
}

/* ============ 3. 本地兜底 ============ */
function localFallback(text, type) {
  if (type === 'phrase') {
    const hit = idiomMap.get(text) || wordMap.get(text);
    if (hit) return { word: text, ...hit, source: 'local' };
    return null;
  }
  if (type === 'char') {
    const hit = dict[text];
    if (hit) {
      return {
        word: text,
        ...(typeof hit === 'string' ? { explanation: hit } : hit),
        source: 'local',
      };
    }
    return null;
  }
  return null;
}

// 从单字 data 提取一句简短释义（兼容 dict 的 { defs } 与 { explanation } 两种结构）
function charBrief(hit) {
  if (!hit) return '';
  if (hit.explanation) return hit.explanation;
  if (hit.defs && Object.keys(hit.defs).length) {
    const first = Object.values(hit.defs)[0];
    if (Array.isArray(first) && first.length) return first[0];
  }
  return '';
}

// phrase 未命中：把单字释义拼成一段（用户手动拼的词走这里）
function decomposeFallback(text) {
  const parts = [];
  for (const ch of text) {
    if (!/[\u4e00-\u9fa5]/.test(ch)) continue;
    const hit = localFallback(ch, 'char');
    const brief = charBrief(hit);
    parts.push(brief ? `${ch}：${brief}` : `${ch}：（暂无释义）`);
  }
  if (!parts.length) return null;
  return {
    word: text,
    explanation: parts.join('<br />'),
    source: 'local-decompose',
  };
}

/* ============ 4. 文本预处理：先切英文词 / 中文串，中文才交给 segmentit ============ */
const EN_WORD_SRC = "[A-Za-z]+(?:['\\u2018\\u2019\\u02BC][A-Za-z]+)*";
const ZH_WORD_SRC =
  '[\\u4e00-\\u9fa5]+(?:[\\u00B7\\u2022\\u30FB][\\u4e00-\\u9fa5]+)*';
const TOKEN_RE = new RegExp(`(${EN_WORD_SRC})|(${ZH_WORD_SRC})`, 'g');

function tokenizeText(text) {
  const parts = [];
  let m;
  TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(text)) !== null) {
    if (m[1]) parts.push({ kind: 'en', text: m[1] });
    else if (m[2]) parts.push({ kind: 'zh', text: m[2] });
  }
  return parts;
}

/* ============ 5. 对外接口 ============ */
module.exports = {
  // 分词：en / phrase（命中词库）/ char（单字或未命中多字词拆出的单字）
  async parseText(text) {
    if (!text) return [];
    const out = [];

    const pushChar = (ch) => {
      if (/[\u4e00-\u9fa5]/.test(ch)) out.push({ type: 'char', text: ch });
    };

    for (const part of tokenizeText(text)) {
      // 英文词：整体保留，不再被 segmentit 拆
      if (part.kind === 'en') {
        out.push({ type: 'en', text: part.text });
        continue;
      }

      // 中文串：整段（可能带间隔号）命中词库 → phrase
      if (
        part.text.length > 1 &&
        (wordMap.has(part.text) || idiomMap.has(part.text))
      ) {
        out.push({ type: 'phrase', text: part.text });
        continue;
      }

      // 未命中：按间隔号拆子串，再交给 segmentit
      const subs = part.text.split(/[\u00B7\u2022\u30FB]/).filter(Boolean);
      for (const sub of subs) {
        const tokens = segmentit.doSegment(sub).map((i) => i.w);
        for (const tk of tokens) {
          if (!tk || !/[\u4e00-\u9fa5]/.test(tk)) continue;

          if (tk.length === 1) {
            out.push({ type: 'char', text: tk });
          } else if (wordMap.has(tk) || idiomMap.has(tk)) {
            out.push({ type: 'phrase', text: tk });
          } else {
            // 多字词未命中词库 → 拆成单字，走 char 逻辑
            for (const ch of tk) pushChar(ch);
          }
        }
      }
    }

    if (YD_DEBUG) {
      console.log(
        '[parseText] tokens=',
        out.map((o) => `${o.type}:${o.text}`).join(' | '),
      );
    }
    return out;
  },

  // 批量查词：返回长度与输入一致；phrase 未命中时用单字释义拼成一段
  async querySegments(segments) {
    console.log('[dictService] 云端被调用, 入参长度=', (segments || []).length);
    console.log(
      '[dictService] ENV=',
      process.env.SPACE_ENV || process.env.YD_DEBUG,
    );
    const t0 = Date.now();
    try {
      // 5.1 收集需要走有道的下标：英文全部；phrase 仅在 EN_ONLY_YOUDAO=false 时走
      const needIdx = [];
      for (let i = 0; i < segments.length; i++) {
        const t = segments[i].type;
        if (t === 'en' || (!EN_ONLY_YOUDAO && t === 'phrase')) needIdx.push(i);
      }

      const raws = await pool(
        needIdx.map((i) => segments[i].text),
        CONCURRENCY,
        fetchYoudao,
      );

      const rawByIndex = new Map();
      for (let k = 0; k < needIdx.length; k++) {
        rawByIndex.set(needIdx[k], raws[k]);
      }

      // 5.2 逐个查询，返回长度与输入一致
      const result = segments.map((seg, i) => {
        let data = null;

        if (seg.type === 'char') {
          // 单字：纯本地
          data = localFallback(seg.text, 'char');
          if (!data) {
            data = {
              word: seg.text,
              explanation: '（暂无释义）',
              source: 'none',
            };
          }
        } else if (seg.type === 'en') {
          // 英文：有道优先
          data = normalize(seg.text, rawByIndex.get(i));
          if (!data) {
            data = {
              word: seg.text,
              explanation: '（暂无英文释义）',
              source: 'none',
            };
          }
        } else {
          // phrase：本地 → 拆字拼起来兜底（EN_ONLY_YOUDAO=false 时先有道）
          if (!EN_ONLY_YOUDAO) {
            data = normalize(seg.text, rawByIndex.get(i));
          }
          if (!data) data = localFallback(seg.text, 'phrase');

          // 未命中：把单字释义拼成一段返回（用户手动拼的词走这里）
          if (!data && seg.text.length > 1) {
            data = decomposeFallback(seg.text);
          }

          if (!data) {
            data = {
              word: seg.text,
              explanation: '（词库中未找到该词的释义）',
              source: 'none',
            };
          }
        }

        return { ...seg, data };
      });
      console.log('[dictService] 耗时=', Date.now() - t0, 'ms');
      return result;
    } catch (e) {
      console.error('[dictService] FATAL', e && e.message, e && e.stack);
      throw e; // 别吞掉，让客户端能拿到 errMsg
    }
  },
};
