// test-local.js
// 假设你的云函数入口文件为 index.js，且已通过 Babel/tsc 转译为 CommonJS
// 如果是纯 ESM，把 require 改成 import 并给 package.json 加 "type": "module"

const { main } = require('./index');

const testEvent = {
  to: 'zhu1033527427@kindle.com',
  title: '本地端到端测试',
  author: 'Test Runner',
  chapters: [
    {
      title: '第一页',
      html: '<div>…田字格HTML…</div>',
    },
    {
      title: '第二页',
      html: '<div>…</div>',
    },
  ],
};

(async () => {
  console.log('>>> 调用云函数 main() ...');
  const start = Date.now();
  const result = await main(testEvent, {});
  const cost = Date.now() - start;

  console.log(`<<< 耗时 ${cost}ms`);
  console.log('返回结果:', JSON.stringify(result, null, 2));

  if (result.success) {
    console.log('✅ 邮件已发出，请到 Kindle 或邮箱检查是否送达。');
    process.exit(0);
  } else {
    console.error('❌ 调用失败:', result.message);
    process.exit(1);
  }
})();
