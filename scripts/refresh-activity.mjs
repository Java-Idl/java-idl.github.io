/*
 * Bake public GitHub repository push timestamps into the standalone portfolio.
 * Runtime visitors do not call GitHub or require an API token.
 * Usage: node scripts/refresh-activity.mjs --input index.html --output index.html
 * Optional --snapshot path (output of gh repo list --json name,url,pushedAt).
 */
import fs from "node:fs/promises";
import path from "node:path";
const args=process.argv.slice(2);
function option(name,fallback){const i=args.indexOf(name);return i>=0?args[i+1]:fallback;}
const input=option("--input","index.html"), output=option("--output",input), snapshotFile=option("--snapshot",null);
const source=await fs.readFile(input,"utf8");
const block=/<script id="project-data" type="application\/json">([\s\S]*?)<\/script>/;
const match=source.match(block);
if(!match)throw new Error("Portfolio project-data JSON block is missing.");
const projects=JSON.parse(match[1]);
if(!Array.isArray(projects))throw new Error("Portfolio project data must be an array.");
const checkedAt=new Date().toISOString();
const snapshot=snapshotFile?new Map(JSON.parse(await fs.readFile(snapshotFile,"utf8")).map(p=>[p.url.toLowerCase(),p])):null;
let refreshed=0,unlinked=0,failed=0;
function parseRepo(url){
  if(!url)return null;
  const u=new URL(url);
  if(u.protocol!=="https:"||u.hostname!=="github.com")return null;
  const parts=u.pathname.replace(/^\/+|\/+$/g,"").split("/");
  return parts.length===2&&parts.every(x=>/^[A-Za-z0-9_.-]+$/.test(x))?parts:null;
}
function validDate(d){return typeof d==="string"&&!Number.isNaN(Date.parse(d));}
async function requestRepo(parts){
  const endpoint="https://api.github.com/repos/"+parts.map(encodeURIComponent).join("/");
  const headers={"Accept":"application/vnd.github+json","User-Agent":"Javagar-Portfolio-Activity-Refresh","X-GitHub-Api-Version":"2022-11-28"};
  const token=process.env.GITHUB_TOKEN||process.env.GH_TOKEN;
  let result=await fetch(endpoint,{headers:token?{...headers,Authorization:"Bearer "+token}:headers,signal:AbortSignal.timeout(12000)});
  // A repo-scoped Actions token may not access other public repos: use public API as fallback.
  if(token&&(result.status===403||result.status===404))result=await fetch(endpoint,{headers,signal:AbortSignal.timeout(12000)});
  if(!result.ok)throw new Error("GitHub API returned HTTP "+result.status);
  return await result.json();
}
async function refresh(project){
  const repo=parseRepo(project.repository);
  if(!repo){unlinked++;return;}
  try{
    const result=snapshot?snapshot.get(project.repository.toLowerCase()):await requestRepo(repo);
    const pushedAt=result?.pushedAt??result?.pushed_at;
    if(!validDate(pushedAt))throw new Error("No valid pushed_at timestamp");
    project.lastPushedAt=pushedAt;
    project.activityCheckedAt=checkedAt;
    refreshed++;
  }catch(e){failed++;console.warn("Could not refresh "+project.text+": "+e.message+" (keeping previous timestamp).");}
}
for(let i=0;i<projects.length;i+=5)await Promise.all(projects.slice(i,i+5).map(refresh));
const encoded=JSON.stringify(projects).replace(/</g,"\\u003c");
const updated=source.replace(block,()=>'<script id="project-data" type="application/json">'+encoded+'</script>');
await fs.mkdir(path.dirname(path.resolve(output)),{recursive:true});
await fs.writeFile(output,updated,"utf8");
console.log(JSON.stringify({refreshed,unlinked,failed,output},null,2));
