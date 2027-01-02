const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const { spawnSync } = require('node:child_process');
const root = path.resolve(__dirname, '..');
process.chdir(root);
function read(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
}
function ensure(ok, message) {
  if (!ok) throw Error(message);
}
function run(label, binary, args, capture = false) {
  console.log('\n' + label);
  const cli = require.resolve(binary, { paths: [root] });
  const result = spawnSync(process.execPath, [cli, ...args], {
    cwd: root, env: { ...process.env, CI: '1' },
    stdio: capture ? ['ignore','pipe','inherit'] : 'inherit',
    encoding: 'utf8', maxBuffer: 8 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  ensure(result.status === 0, label + ' failed. Check the output above.');
  return result.stdout;
}
function configure() {
  const app = read('app.json');
  const e = app.expo;
  ensure(e?.name?.toLowerCase() === 'talon', 'Run this in the Talon project.');
  ensure(!['app.config.ts','app.config.js','app.config.mjs','app.config.cjs'].some(f=>fs.existsSync(f)), 'Dynamic config detected. Check the Android package in that file first.');
  ensure(!fs.existsSync('android/app/build.gradle')&&!fs.existsSync('android/app/build.gradle.kts'), 'Native Android project detected. Verify the native application ID before continuing.');
  e.android ??= {};
  e.android.package ??= 'com.kencakes.talon';
  e.android.versionCode ??= 1;
  e.version ??= '1.0.0';
  ensure(/^[A-Za-z][A-Za-z0-9_]*(\.[A-Za-z][A-Za-z0-9_]*)+$/.test(e.android.package),'Invalid Android package name.');
  ensure(Number.isInteger(e.android.versionCode)&&e.android.versionCode>0,'Invalid Android version code.');
  const eas=fs.existsSync('eas.json')?read('eas.json'):{};
  eas.build ??= {};
  const profile=eas.build['talon-apk'] ??= {};
  profile.android ??= {};
  profile.android.buildType ??= 'apk';
  profile.distribution ??= 'internal';
  ensure(profile.android.buildType==='apk' && profile.distribution==='internal' && !profile.developmentClient && !profile.extends && !profile.android.gradleCommand,'An existing talon-apk profile conflicts with the standalone APK configuration.');
  for(const [file,value] of [['app.json',app],['eas.json',eas]]) {
    if(!fs.existsSync(file)||JSON.stringify(read(file))!==JSON.stringify(value))
      fs.writeFileSync(file,JSON.stringify(value,null,2)+'\n');
  }
  console.log('Android package',e.android.package,'version',e.version,'build',e.android.versionCode);
}
function check() {
  configure();
  const expo='expo/bin/cli';
  const config=JSON.parse(run('Checking Expo configuration',expo,['config','--type','public','--json'],true));
  const icon=config.android?.adaptiveIcon;
  const splash=config.plugins?.find(p=>Array.isArray(p)&&p[0]==='expo-splash-screen')?.[1];
  for (const asset of [config.icon,icon?.foregroundImage,icon?.monochromeImage,splash?.image,splash?.dark?.image]) {
    ensure(asset&&fs.existsSync(asset)&&fs.statSync(asset).size>0,'Missing icon or splash asset. Run node scripts/talon-brand.cjs first.');
  }
  ensure(config.userInterfaceStyle==='automatic','Expected automatic appearance. Check Step 12A.');
  run('Checking Expo dependency versions',expo,['install','--check']);
  run('Checking TypeScript','typescript/bin/tsc',['--noEmit']);
  const out=fs.mkdtempSync(path.join(os.tmpdir(),'talon-android-'));
  try{
    run('Bundling Android for production',expo,['export','--platform','android','--max-workers','2','--output-dir',out]);
    ensure(fs.readdirSync(out).length,'Expo did not export any files.');
  }finally{fs.rmSync(out,{recursive:true,force:true});}
  console.log('\nTalon checks passed. Ready for the Android APK build.');
}
try{check()}catch(err){console.error('\n'+err.message);process.exitCode=1;}
