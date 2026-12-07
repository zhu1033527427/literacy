/**
 * dictService 集成测试
 * 运行：右键本文件 → 「运行测试」
 */

const OBJ_NAME = 'dictService'
const TIMEOUT = 30000

const fmt = (v) => JSON.stringify(v, null, 2)
const log = (tag, v) => console.log(`\n[TEST ${tag}] ${fmt(v)}\n`)

describe('dictService @ 真实云端', () => {
  let dict

  beforeAll(() => {
    dict = uniCloudTest.importObject(OBJ_NAME, {
      customUI: true,
      errorOptions: { type: 'none' }
    })
  })

  /* ========== 1. parseText 分词 ========== */
  describe('parseText 分词', () => {
    test('中英混合应切出 en / char / phrase', async () => {
      const tokens = await dict.parseText('我今天hello了一把刻舟求剑')
      log('parseText-中英混合', tokens)

      expect(Array.isArray(tokens)).toBe(true)
      expect(tokens.length).toBeGreaterThan(0)

      const types = tokens.map(t => t.type)
      expect(types).toContain('en')
      expect(types).toContain('char')

      const en = tokens.filter(t => t.type === 'en').map(t => t.text)
      expect(en).toContain('hello')

      const phrase = tokens.filter(t => t.type === 'phrase').map(t => t.text)
      expect(phrase).toContain('刻舟求剑')
    }, TIMEOUT)

    test('纯单字不应产出 en，且全部为 char', async () => {
      const tokens = await dict.parseText('我爱学习')
      log('parseText-纯中文', tokens)
      expect(tokens.every(t => t.type === 'char' || t.type === 'phrase')).toBe(true)
      expect(tokens.some(t => t.type === 'en')).toBe(false)
    }, TIMEOUT)

    test('空串应返回空数组，不抛错', async () => {
      const tokens = await dict.parseText('')
      expect(tokens).toEqual([])
    }, TIMEOUT)

    test('带间隔号的词应被拆开处理', async () => {
      const tokens = await dict.parseText('刻·舟·求·剑')
      log('parseText-间隔号', tokens)
      expect(Array.isArray(tokens)).toBe(true)
    }, TIMEOUT)
  })

  /* ========== 2. querySegments 查词 ========== */
  describe('querySegments 查词', () => {
    test('英文应走有道（source=youdao）—— 验云端外网通不通', async () => {
      const segs = [{ type: 'en', text: 'hello' }]
      const res = await dict.querySegments(segs)
      log('querySegments-英文', res)

      expect(res.length).toBe(1)

      // 🔥 修复点1：word 在 data 里，不在顶层
      expect(res[0].data.word).toBe('hello')

      // 验证 source 是有道（这才是你关心的）
      expect(res[0].data.source).toBe('youdao')
      expect(Array.isArray(res[0].data.zh)).toBe(true)
      expect(res[0].data.zh.length).toBeGreaterThan(0)
    }, TIMEOUT)

    test('单字应纯本地命中，不走网络', async () => {
      const res = await dict.querySegments([{ type: 'char', text: '我' }])
      log('querySegments-单字', res)
      expect(res[0].data.word).toBe('我')
      expect(res[0].data.source).toBe('local')
      expect(res[0].data.explanation).not.toBe('（暂无释义）')
    }, TIMEOUT)

    test('成语 phrase 应命中本地成语库', async () => {
      const res = await dict.querySegments([{ type: 'phrase', text: '刻舟求剑' }])
      log('querySegments-成语', res)
      expect(res[0].data.source).toBe('local')
      expect(res[0].data.word).toBe('刻舟求剑')
    }, TIMEOUT)

    test('词库没有的 phrase 应走拆字兜底，不抛错', async () => {
      const weird = '黢黑咕咚怪'
      const res = await dict.querySegments([{ type: 'phrase', text: weird }])
      log('querySegments-兜底', res)
      expect(res[0].data).toBeTruthy()
      expect(res[0].data.explanation).toBeTruthy()
      expect(['local-decompose', 'none', 'local']).toContain(res[0].data.source)
    }, TIMEOUT)

    test('返回长度必须与输入严格一致（顺序不能乱）', async () => {
      const segs = [
        { type: 'en', text: 'world' },
        { type: 'char', text: '你' },
        { type: 'phrase', text: '刻舟求剑' },
        { type: 'en', text: 'foobar-not-exist-xyz' }
      ]
      const res = await dict.querySegments(segs)
      log('querySegments-长度一致性', res)
      expect(res.length).toBe(segs.length)
      segs.forEach((s, i) => {
        expect(res[i].type).toBe(s.type)
        expect(res[i].text).toBe(s.text)
        expect(res[i].data).toBeTruthy()
      })
    }, TIMEOUT)

    test('批量混合 + 并发压一下（验 slot 限流有没有写崩）', async () => {
      const segs = []
      for (let i = 0; i < 8; i++) segs.push({ type: 'en', text: 'test' + i })
      segs.push({ type: 'char', text: '好' })
      segs.push({ type: 'phrase', text: '敷衍塞责' })

      const t0 = Date.now()
      const res = await dict.querySegments(segs)
      const cost = Date.now() - t0
      log('querySegments-批量', { cost, len: res.length })

      expect(res.length).toBe(segs.length)
      console.log(`[TEST] 批量 ${segs.length} 条耗时 ${cost}ms`)
      expect(cost).toBeGreaterThan(0)
    }, TIMEOUT)

    test('脏输入不能把云函数打挂', async () => {
      const res = await dict.querySegments([
        { type: 'en', text: '' },
        { type: 'char', text: '' },
        { type: 'phrase', text: '   ' }
      ])
      log('querySegments-脏输入', res)
      expect(res.length).toBe(3)
      res.forEach(r => expect(r.data).toBeTruthy())
    }, TIMEOUT)
  })

  /* ========== 3. 全链路 ========== */
  test('parseText → querySegments 全链路冒烟', async () => {
    const text = '我今天hello了一把刻舟求剑真的'
    const tokens = await dict.parseText(text)
    const res = await dict.querySegments(tokens)
    log('全链路', res)

    expect(res.length).toBe(tokens.length)

    // 🔥 修复点2：兼容多种数据结构
    res.forEach(r => {
      expect(r.data).toBeTruthy()

      // 英文词有 zh 数组，中文单字有 defs 对象，拆字兜底有 explanation
      const hasZh = Array.isArray(r.data.zh) && r.data.zh.length > 0
      const hasExplanation = typeof r.data.explanation === 'string' && r.data.explanation.length > 0
      const hasDefs = r.data.defs && typeof r.data.defs === 'object' && Object.keys(r.data.defs).length > 0

      expect(hasZh || hasExplanation || hasDefs).toBe(true)
    })

    // 打印一份人看的成品，方便肉眼验收
    console.log('\n===== 成品预览 =====')
    res.forEach(r => {
      const d = r.data
      let brief = ''
      if (d.zh) brief = d.zh.join(' / ')
      else if (d.explanation) brief = d.explanation
      else if (d.defs) brief = Object.values(d.defs).flat().join('；').slice(0, 60)
      console.log(`${r.type} | ${r.word} | ${brief} | src=${d.source}`)
    })
  }, TIMEOUT)
})