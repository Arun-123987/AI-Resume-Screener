const test = require('node:test');
const assert = require('node:assert/strict');
const {skills, compare, target, discover} = require('./match');

test('distinct skills and punctuation', () => {
  assert.deepEqual(skills('JavaScript javascript'), ['JavaScript']);
  assert.deepEqual(skills('Node.js'), ['Node']);
  assert.deepEqual(skills('C++ and C#'), ['Cpp','CSharp']);
  assert.deepEqual(skills('NoSQL'), []);
});
test('deduplicated coverage and gaps', () => {
  const goal = target('SQL Excel Python SQL', false);
  assert.deepEqual(compare(skills('PostgreSQL Python'), goal.keys),
    {matched:['SQL','Python'],missing:['Excel'],score:67});
});
test('title profiles and unsupported inputs', () => {
  assert.ok(target('Senior Data Analyst', true).keys.includes('SQL'));
  assert.throws(() => target('nothing relevant',false));
  assert.deepEqual(discover([]), []);
});
test('role suggestions ranked by overlap', () => {
  assert.equal(discover(skills('Power BI Excel SQL Python'))[0].name,'Data Analyst');
});
