import test from 'node:test';
import assert from 'node:assert/strict';
import { TOPICS, getDharmaGuide } from '../index.mjs';

// Short excerpts checked against CBETA. Other quoted terms in these topics are
// labels or examples, not scripture. Keep the edition with each reading.
const readings = [
  ['T0251', 'xinjing', '色不异空，空不异色', '色不異空，空不異色'],
  ['T0251', 'xinjing', '无苦集灭道，无智亦无得', '無苦集滅道，無智亦無得'],
  ['T0251', 'kongxing-bore', '色即是空，空即是色', '色即是空，空即是色'],
  ['T0235', 'jingangjing', '应无所住而生其心', '應無所住而生其心'],
  ['T2008', 'liuzutanjing', '何期自性，本自清净', '何期自性，本自清淨'],
  ['T0366', 'amituojing', '执持名号', '執持名號'],
  ['T0262', 'fahua', '诸法实相', '諸法實相'],
  ['T2010', 'huayan', '一即一切，一切即一', '一即一切，一切即一'],
  ['T1060', 'chizhou', '诵持大悲章句', '誦持大悲章句'],
  ['T0251', 'chizhou', '即说咒曰', '即說咒曰'],
];

const forbidden = /池州|Chizhou|天童寺|Tiantong|无余依识|無餘依識|知之为乐|治[好愈癒病]|手到病除|自[愈癒]基因|延[寿壽]|吸引[财財]富|消[业業].{0,12}精神分裂|\b(?:cures?|heals?)\b/i;
const simplified = /[万与专业东两严丧个临为么义乐习书买乱争于产亲仅从仓仪们价众优会传伤伦体余侧倾偿关养内写冲决况净准减几凭击刍划则刚别剧办务动劲劳势区医华协单占卫却压参双发变叙号后吓吗听启员周咨响哗嘱团围国图圆圣场坏坚坛堕声处备复够头夸夹奥娱学宝实审宽对寻导寿将尔尘尝尽局层属巩师带帮并广庆应开异弃张弥强归当录彻征径忆忏忧怀态总恒恳恶恼悦悯惊惧惩惯愈愤愿扎执扩扫扰护报担拥择损换据摄摆撑敌数斋断无旧时显晕暂术朴机杀杂权条来松极构标树样梦检槛欢气汉汤沟没泼洁浅测渐温满灭灯灵灾点炼烦烧熏爱牵牺状独狱环现琐画畅疗瘾盖盗盘着睁码础确碍礼祸禅离种秘积称稳筹签简类粮紧约纯纳纵纸线练细终绍经绑结绕给络绝统继绩绪续维绷缓编缘缚缩罗罚群耻职联肤胀胜脉脑脚脱致节范荐莲获营萨虑虚虽蚝补装见观规视觉触计认讨让训议讯记讲许论设访证评识诊词译试诚话诠询该详语误诱说诵请诸诺读课调谅谈谐谓谛谜谦谨负财责贤败质贪贫贬购贯贵费贿赂资赋赔赖赠赢趋践轨转轮软轻载较辅边达迁过迈运还这进远违连迟迹适选逊遗遥郁酱采释里钟钱铭链锋错锚键长门闭问间闷闻阅阴阶际随隐难静顶项顺须顾顿颂预颈频题额饮饰饲饿骂验骗鱼鲜鸠黄]/u;
function validate(guide, lang) {
  const body = [guide.title, guide.answerFirst, ...guide.keyPoints, ...guide.faqs.flatMap(f => [f.q, f.a])].join('\n');
  assert.doesNotMatch(body, forbidden, guide.slug);
  if (lang === 'en') return;
  assert.doesNotMatch(body, /[a-zA-Z_]/, guide.slug);
  if (lang === 'zh-hant') {
    assert.doesNotMatch(body, simplified, guide.slug);
    assert.doesNotMatch(body, /隻要|併發願|燻|想象|喫|纔|牀|着|誦唸/, guide.slug);
  }
  const expected = readings.filter(r => r[1] === guide.slug);
  const column = lang === 'zh' ? 2 : 3;
  for (const row of expected) assert.ok(body.includes('“' + row[column] + '”'), row[0]);
  for (const match of body.matchAll(/(?:经云|經云|经曰|經曰|佛说|佛說|原文节选|原文節選|》[说說曰])[:：，\s]*[“「『"]([^”」』"]+)[”」』"]/gu)) {
    assert.ok(expected.some(row => row[column] === match[1]), 'unverified scripture: ' + match[1]);
  }
}

test('all guides preserve scripture, script and health boundaries in public responses', () => {
  for (const topic of TOPICS) {
    for (const lang of ['zh', 'zh-hant', 'en']) validate(getDharmaGuide(topic.slug, lang), lang);
  }
  assert.match(getDharmaGuide('donghuachan', 'zh').keyPoints.join(''), /韶关翁源东华山/);
  assert.match(getDharmaGuide('gudu-yiyu', 'zh').keyPoints.join(''), /及时就医/);
});

test('new unsupported scripture, damaged readings, medical claims and mixed script are rejected', () => {
  for (const [slug, lang, addition] of [
    ['liuzutanjing', 'zh', '经云：“未经校对的句子”。'],
    ['jiaolv-yali', 'zh', '保证治好'],
    ['xinjing', 'zh-hant', '我们来谈这个问题。'],
  ]) {
    const copy = structuredClone(getDharmaGuide(slug, lang));
    validate(copy, lang);
    copy.faqs[0].a += addition;
    assert.throws(() => validate(copy, lang), assert.AssertionError);
  }
  for (const [, slug, hans, hant] of readings) {
    for (const [lang, quote] of [['zh', hans], ['zh-hant', hant]]) {
      const source = getDharmaGuide(slug, lang);
      validate(source, lang);
      const damaged = JSON.parse(JSON.stringify(source).replaceAll(quote, '□' + quote.slice(1)));
      assert.throws(() => validate(damaged, lang), assert.AssertionError);
    }
  }
});
