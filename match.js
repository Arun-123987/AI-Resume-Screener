'use strict';

// Each profile lists representative skills, not mandatory hiring criteria.
const profiles = [
  ['Data Analyst', /data analy(st|tics)|bi analyst/, 'SQL Excel Python PowerBI Tableau Statistics'],
  ['Frontend Developer', /front ?end|react developer|web designer/, 'HTML CSS JavaScript React TypeScript Git'],
  ['Backend Developer', /back ?end|node( js)? developer/, 'Node Express SQL MongoDB REST Git'],
  ['Full Stack Developer', /full ?stack|web developer|mern/, 'JavaScript React Node Express MongoDB REST Git'],
  ['Mobile Developer', /mobile|react native|android|ios/, 'ReactNative JavaScript Firebase Android Git REST'],
  ['Machine Learning Engineer', /machine learning|data scientist|ai engineer/, 'Python SQL Statistics Pandas ScikitLearn TensorFlow'],
  ['DevOps Engineer', /devops|cloud engineer|site reliability/, 'Linux Docker Kubernetes AWS Git CICD'],
  ['QA Engineer', /qa|test engineer|tester/, 'Testing Selenium SQL Java Postman Git'],
  ['Java Developer', /java developer/, 'Java Spring SQL REST Git Testing'],
  ['Software Engineer', /software (developer|engineer)|sde/, 'Git Algorithms DataStructures Testing SQL REST']
];

const aliases = {
  Node: 'Node.js|nodejs|node js|node', Express: 'Express.js|expressjs|express js|express',
  React: 'React|react.js|reactjs|react js', ReactNative: 'React Native|reactnative',
  JavaScript: 'JavaScript|js|ecmascript', TypeScript: 'TypeScript|ts',
  REST: 'REST API|rest|restful|restful api|rest apis', SQL: 'SQL|mysql|postgresql|sqlite|postgres',
  MongoDB: 'MongoDB|mongo db|mongo', PowerBI: 'Power BI|powerbi',
  ScikitLearn: 'scikit-learn|sklearn', CICD: 'CI/CD|ci cd', Spring: 'Spring|springboot',
  DataStructures: 'Data structures|data structure', Testing: 'Testing|unit tests|test automation',
  AWS: 'AWS|amazon web services', HTML: 'HTML|html5', CSS: 'CSS|css3',
  Cpp: 'C++|cpp', CSharp: 'C#|c sharp', DotNet: '.NET|dotnet',
  Vue: 'Vue|vue.js|vuejs', Next: 'Next.js|nextjs', ML: 'Machine learning|ml',
  NLP: 'NLP|natural language processing', Angular: 'Angular|angularjs'
};
const dictionary = new Set([
  ...profiles.flatMap(p => p[2].split(' ')), ...Object.keys(aliases),
  ...'Python Django Flask FastAPI NumPy PyTorch R Spark Hadoop Looker ETL DAX Azure GCP Terraform Jenkins Figma Tailwind Bootstrap Kotlin Swift Flutter Redis GraphQL PHP Ruby Rust Golang Jira Agile Scrum Communication Leadership'.split(' ')
]);
const label = key => (aliases[key] || key).split('|')[0];
const clean = text => text.toLowerCase().replace(/[-\s]+/g, ' ').trim();
const patterns = [...dictionary].map(key => [key, (aliases[key] || key).split('|').map(value => {
  const literal = clean(value).replace(/[.+]/g, '\\$&');
  return new RegExp('(?:^|[^a-z0-9])' + literal + '(?![a-z0-9])');
})]);

function skills(text) {
  // Do not count the .js suffix in Node.js as a separate abbreviation.
  const normalized = clean(text).replace(/(\w)\.js\b/g, '$1js');
  return patterns.filter(([, rules]) => rules.some(rule => rule.test(normalized))).map(([key]) => key);
}

function target(text, useProfile) {
  const found = skills(text);
  const profile = profiles.find(([, rule]) => new RegExp('\\b(?:' + rule.source + ')\\b').test(clean(text)));
  if (profile && (useProfile || !found.length && text.trim().split(/\s+/).length <= 5)) {
    return {name: profile[0] + ' profile + explicit skills', keys: [...new Set([...profile[2].split(' '), ...found])]};
  }
  if (!found.length) throw Error('No supported skills found. Include specific skills such as SQL, Python or React.');
  return {name: 'Skills in your description', keys: found};
}

function compare(have, keys) {
  const matched = keys.filter(k => have.includes(k));
  const missing = keys.filter(k => !have.includes(k));
  return {matched, missing, score: Math.round(100 * matched.length / keys.length)};
}

function discover(have) {
  return profiles.map(([name,, list]) => ({name, ...compare(have, list.split(' '))}))
    .filter(row => row.score > 0).sort((a,b) => b.score - a.score).slice(0,3);
}

if (typeof module !== 'undefined') module.exports = {skills, target, compare, discover};
