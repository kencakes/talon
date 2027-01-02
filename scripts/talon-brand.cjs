const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const filename = path.join(root, 'app.json');
const config = JSON.parse(fs.readFileSync(filename, 'utf8').replace(/^\uFEFF/, ''));
const app = config.expo;
if (!app || app.name?.toLowerCase() !== 'talon') throw Error('Expected the Talon app.json in the project root.');
for (const name of ['app.config.ts','app.config.js','app.config.cjs','app.config.mjs']) {
  if (fs.existsSync(path.join(root,name))) throw Error('Dynamic Expo config found. Merge the branding settings there instead.');
}
function asset(name) {
  const relative = './assets/talon/' + name + '.png';
  fs.accessSync(path.join(root,relative));
  return relative;
}
const cream = '#FAF6ED';
app.icon = asset('icon');
app.userInterfaceStyle = 'automatic';
app.android ??= {};
app.android.adaptiveIcon = {
  foregroundImage: asset('foreground'),
  backgroundColor: cream,
  monochromeImage: asset('monochrome')
};
const splash = {image:asset('splash'),imageWidth:240,resizeMode:'contain',backgroundColor:cream,
  dark:{image:asset('splash'),backgroundColor:'#142E24'}};
const id='expo-splash-screen';
const plugins=app.plugins??[];
const matches=p=>(Array.isArray(p)?p[0]:p)===id;
const original=plugins.find(matches);
const opts=Array.isArray(original)?original[1]??{}:{};
const next={...opts,...splash};
if(opts.android)next.android={...opts.android,...splash};
app.plugins=plugins.filter(p=>!matches(p));
app.plugins.push([id,next]);
fs.writeFileSync(filename,JSON.stringify(config,null,2)+'\n');
console.log('Talon icon and splash configured in app.json');
