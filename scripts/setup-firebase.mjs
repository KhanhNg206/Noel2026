// Run locally only. Never imported by frontend; never copies the service account.
// node scripts/setup-firebase.mjs D:/path/to/adminsdk.json [--apply-rules]
import fs from 'node:fs';
import crypto from 'node:crypto';
const keyPath=process.argv[2];
if(!keyPath)throw new Error('Provide service-account file path as first argument.');
const key=JSON.parse(fs.readFileSync(keyPath,'utf8'));
const now=Math.floor(Date.now()/1000),enc=value=>Buffer.from(JSON.stringify(value)).toString('base64url');
const message=enc({alg:'RS256',typ:'JWT'})+'.'+enc({iss:key.client_email,scope:'https://www.googleapis.com/auth/cloud-platform',aud:'https://oauth2.googleapis.com/token',iat:now,exp:now+3600});
const auth=await(await fetch('https://oauth2.googleapis.com/token',{method:'POST',body:new URLSearchParams({grant_type:'urn:ietf:params:oauth:grant-type:jwt-bearer',assertion:message+'.'+crypto.sign('RSA-SHA256',Buffer.from(message),key.private_key).toString('base64url')})})).json();
if(!auth.access_token)throw new Error('Could not authenticate service account.');
async function api(url,method='GET',body){const response=await fetch(url,{method,headers:{Authorization:'Bearer '+auth.access_token,'Content-Type':'application/json'},...(body?{body:JSON.stringify(body)}:{})});const result=await response.json();if(!response.ok)throw new Error(`${response.status}: ${result.error?.message||'Firebase request failed'}`);return result;}
const base=`https://firebase.googleapis.com/v1beta1/projects/${key.project_id}`;
let apps=(await api(base+'/webApps')).apps||[];
let app=apps.find(x=>x.displayName==='Noel 2026 Invitation');
if(!app){let op=await api(base+'/webApps','POST',{displayName:'Noel 2026 Invitation'});while(!op.done){await new Promise(r=>setTimeout(r,1000));op=await api('https://firebase.googleapis.com/v1beta1/'+op.name);}app=op.response;}
const config=await api('https://firebase.googleapis.com/v1beta1/'+app.name+'/config');
fs.writeFileSync('.env.local',`VITE_FIREBASE_API_KEY=${config.apiKey}\nVITE_FIREBASE_AUTH_DOMAIN=${config.authDomain}\nVITE_FIREBASE_PROJECT_ID=${config.projectId}\nVITE_FIREBASE_APP_ID=${config.appId}\nVITE_RESULTS_PASSWORD=onalex\n`);
console.log('Firebase Web config written to .env.local (no private key).');
if(process.argv.includes('--apply-rules')){
 const rulesBase=`https://firebaserules.googleapis.com/v1/projects/${key.project_id}`;
 const release=await api(rulesBase+'/releases/cloud.firestore');
 const ruleset=await api('https://firebaserules.googleapis.com/v1/'+release.rulesetName);
 const file=ruleset.source.files.find(x=>x.name==='firestore.rules');
 if(!file)throw new Error('Rules file not found; no changes made.');
 const target=/match\s+\/databases\/\{database\}\/documents\s*\{/;
 if(!target.test(file.content))throw new Error('Unrecognized rules structure; no changes made.');
 const addition=fs.readFileSync('firestore.rules.snippet','utf8');
 const existing=/match\s+\/christmasInvitations2026\/mot-mua-noel-co-cau\/\{group\}\/\{entry\}\s*\{/.exec(file.content);
 let content;
 if(existing){
   let depth=1,end=existing.index+existing[0].length;
   while(end<file.content.length && depth){const c=file.content[end++];if(c==='{')depth++;else if(c==='}')depth--;}
   if(depth)throw new Error('Unrecognized Christmas rules block; no changes made.');
   const replacement=addition.slice(addition.indexOf('match /christmasInvitations2026/')).trim();
   content=file.content.slice(0,existing.index)+replacement+file.content.slice(end);
 }else{
   if(file.content.includes('match /christmasInvitations2026/'))throw new Error('Unexpected Christmas namespace; no changes made.');
   content=file.content.replace(target,match=>match+'\n'+addition+'\n');
 }
 if(content===file.content){console.log('Christmas rules already up to date; original rules untouched.');process.exit(0);}
 fs.writeFileSync(`firebase-rules-backup-${Date.now()}.json`,JSON.stringify(ruleset,null,2));
 const source={files:ruleset.source.files.map(f=>f===file?{...f,content}:f)};
 // Validate the exact source before publishing; preserve every existing match.
 const validation=await api(rulesBase+':test','POST',{source}).catch(error=>{if(error.message.startsWith('403:')){console.log('Rules test permission unavailable; rulesets.create will validate syntax.');return {};}throw error;});
 if(validation.issues?.some(x=>x.severity==='ERROR'))throw new Error('Rules validation failed: '+JSON.stringify(validation.issues));
 const latest=await api(rulesBase+'/releases/cloud.firestore');
 if(latest.rulesetName!==release.rulesetName)throw new Error('Rules changed concurrently; stopped without publishing.');
 const created=await api(rulesBase+'/rulesets','POST',{source});
 await api(rulesBase+'/releases/cloud.firestore','PATCH',{release:{name:release.name,rulesetName:created.name}});
 console.log('Updated only Christmas namespace rules; all other rules preserved. Backup saved locally.');
}
