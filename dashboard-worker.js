// Younis GitHub Dashboard - Cloudflare Worker
// Deploy: Cloudflare Dashboard > Workers & Pages > Create Worker > paste this code > Deploy
// Login: GitHub Device Flow (sign in on github.com, Continue with Google works there)
// Only GitHub user "hammad57" is allowed into the dashboard.

const CLIENT_ID = "Ov23liCyJYL8RkuOsGTz";
const ALLOWED_USER = "hammad57";

const HTML = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GitHub Dashboard</title>
<style>
*{box-sizing:border-box}body{margin:0;font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#0d1117;color:#e6edf3}
.wrap{max-width:1100px;margin:0 auto;padding:20px}
.card{background:#161b22;border:1px solid #30363d;border-radius:14px;padding:22px}
button{background:#238636;color:#fff;border:0;border-radius:9px;padding:12px 20px;font-size:16px;cursor:pointer;font-weight:600}
button.secondary{background:#21262d;border:1px solid #30363d;color:#e6edf3}
input,select{background:#0d1117;border:1px solid #30363d;color:#e6edf3;border-radius:9px;padding:10px 12px;font-size:15px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:14px;margin-top:16px}
.repo{background:#161b22;border:1px solid #30363d;border-radius:14px;padding:16px}
.badge{font-size:12px;padding:2px 9px;border-radius:20px;border:1px solid #30363d}
.pub{color:#3fb950}.priv{color:#d29922}
.row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap}
a{color:#58a6ff;text-decoration:none}.muted{color:#8b949e;font-size:14px}
.code{font-size:34px;letter-spacing:4px;font-weight:800;text-align:center;padding:14px;background:#0d1117;border:1px dashed #30363d;border-radius:12px}
.switch{position:relative;width:54px;height:30px;flex:none}
.switch input{opacity:0;width:0;height:0}
.slider{position:absolute;inset:0;background:#6e7681;border-radius:30px;cursor:pointer;transition:.2s}
.slider:before{content:"";position:absolute;width:24px;height:24px;left:3px;top:3px;background:#fff;border-radius:50%;transition:.2s}
.switch input:checked + .slider{background:#238636}
.switch input:checked + .slider:before{transform:translateX(24px)}
.toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:#21262d;border:1px solid #30363d;padding:12px 18px;border-radius:10px;display:none;max-width:92vw}
.file{padding:10px 12px;border-bottom:1px solid #21262d;display:flex;justify-content:space-between;gap:10px}
</style></head><body><div class="wrap" id="app"></div><div class="toast" id="toast"></div>
<script>
const ALLOWED="${ALLOWED_USER}";
let token=localStorage.getItem("gh_token")||"";
let repos=[], filter="all", query="";
const app=document.getElementById("app");
function toast(m){const t=document.getElementById("toast");t.textContent=m;t.style.display="block";setTimeout(()=>t.style.display="none",3500)}
async function api(path,opts={}){const r=await fetch("https://api.github.com"+path,{...opts,headers:{Authorization:"Bearer "+token,Accept:"application/vnd.github+json","Content-Type":"application/json",...(opts.headers||{})}});
 if(r.status===401){logout();throw new Error("Login khatam ho gaya, dobara login karein")} return r}
function logout(){token="";localStorage.removeItem("gh_token");renderLogin()}
function renderLogin(msg=""){app.innerHTML=\`<div style="max-width:480px;margin:8vh auto" class="card">
<h1 style="margin-top:0">GitHub Dashboard</h1>
<p class="muted">Login with GitHub dabayein. GitHub ka page khulega, wahan <b>Continue with Google</b> se apni Gmail se login karke code confirm karein.</p>
\${msg?'<p style="color:#f85149">'+msg+'</p>':''}
<button onclick="startLogin()" style="width:100%">Login with GitHub</button>
<p class="muted">Login is device par yaad rahega. Logout kabhi bhi kar sakte hain.</p></div>\`}
async function startLogin(){
 app.innerHTML='<div style="max-width:480px;margin:8vh auto" class="card"><p>Code ban raha hai...</p></div>';
 const r=await fetch("/device/code",{method:"POST"}); const d=await r.json();
 if(!d.user_code){renderLogin("Code nahi ban saka, dobara koshish karein");return}
 app.innerHTML=\`<div style="max-width:480px;margin:8vh auto" class="card">
 <h2>Ye code GitHub par daalein</h2><div class="code">\${d.user_code}</div>
 <p class="muted">Neeche wala button dabayein, GitHub page par Continue with Google se login karke ye code daalein aur Authorize karein. Ye page khud aage barh jayega.</p>
 <a href="https://github.com/login/device" target="_blank"><button style="width:100%">GitHub Page Kholein</button></a>
 <p class="muted" id="wait">Intezar ho raha hai...</p>
 <button class="secondary" onclick="renderLogin()">Cancel</button></div>\`;
 const iv=(d.interval||5)*1000, exp=Date.now()+(d.expires_in||900)*1000;
 while(Date.now()<exp){
  await new Promise(s=>setTimeout(s,iv));
  const pr=await fetch("/oauth/token",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({device_code:d.device_code})});
  const p=await pr.json();
  if(p.access_token){token=p.access_token;localStorage.setItem("gh_token",token);loadDash();return}
  if(p.error==="access_denied"){renderLogin("Aap ne ijazat nahi di");return}
  if(p.error==="expired_token"){renderLogin("Code expire ho gaya, dobara login karein");return}
 }
 renderLogin("Code expire ho gaya, dobara login karein");
}
async function loadDash(){
 app.innerHTML='<p>Repos load ho rahi hain...</p>';
 try{
  const me=await (await api("/user")).json();
  if(me.login!==ALLOWED){logout();renderLogin("Ye dashboard sirf "+ALLOWED+" ke liye hai");return}
  repos=[];let page=1;
  while(true){const r=await api("/user/repos?per_page=100&affiliation=owner&page="+page);const list=await r.json();repos=repos.concat(list);if(list.length<100)break;page++}
  renderDash(me);
 }catch(e){renderLogin(e.message)}
}
function renderDash(me){
 const pub=repos.filter(r=>!r.private).length;
 app.innerHTML=\`<div class="row"><div><h1 style="margin:0">GitHub Dashboard</h1>
 <p class="muted">\${me.login} &middot; Total \${repos.length} &middot; Public \${pub} &middot; Private \${repos.length-pub}</p></div>
 <button class="secondary" onclick="logout()">Logout</button></div>
 <div class="row" style="margin-top:10px"><input placeholder="Repo search karein..." value="\${query}" oninput="query=this.value;renderList()" style="flex:1;min-width:200px">
 <select onchange="filter=this.value;renderList()"><option value="all">Sab</option><option value="public">Public</option><option value="private">Private</option></select></div>
 <div class="grid" id="list"></div><div id="files"></div>\`;
 renderList();
}
function renderList(){
 const el=document.getElementById("list");if(!el)return;
 const list=repos.filter(r=>(filter==="all"||(filter==="public")!==r.private)&&r.name.toLowerCase().includes(query.toLowerCase()));
 el.innerHTML=list.map(r=>\`<div class="repo"><div class="row"><b>\${r.name}</b>
 <span class="badge \${r.private?'priv':'pub'}">\${r.private?'Private':'Public'}</span></div>
 <p class="muted">\${r.description||""}</p>
 <p class="muted">\${r.language||""} &middot; Updated \${new Date(r.updated_at).toLocaleDateString()}</p>
 <div class="row"><span class="muted">Public</span>
 <label class="switch"><input type="checkbox" \${r.private?'':'checked'} onchange="toggleRepo('\${r.full_name}',this)"><span class="slider"></span></label></div>
 <div class="row" style="margin-top:12px"><button class="secondary" onclick="showFiles('\${r.full_name}','')">Files Dekhein</button>
 <a href="\${r.html_url}" target="_blank">GitHub par kholein</a></div></div>\`).join("")||'<p class="muted">Koi repo nahi mili</p>';
}
async function toggleRepo(full,el){
 const makePrivate=!el.checked;
 if(!makePrivate && !confirm("WARNING: "+full+" PUBLIC ho jayegi. Har koi iski files dekh aur download kar sakega. Pakka?")){el.checked=false;return}
 el.disabled=true;
 const r=await api("/repos/"+full,{method:"PATCH",body:JSON.stringify({private:makePrivate})});
 const d=await r.json();el.disabled=false;
 if(r.ok){const repo=repos.find(x=>x.full_name===full);repo.private=d.private;toast(full+(d.private?" private ho gayi":" public ho gayi"));loadDash()}
 else{el.checked=!el.checked;toast("Error: "+(d.message||r.status))}
}
async function showFiles(full,path){
 const box=document.getElementById("files");box.innerHTML='<p>Files load ho rahi hain...</p>';
 const r=await api("/repos/"+full+"/contents/"+path);const list=await r.json();
 if(!Array.isArray(list)){box.innerHTML='<p class="muted">Files nahi milin</p>';return}
 list.sort((a,b)=>(a.type===b.type?a.name.localeCompare(b.name):a.type==="dir"?-1:1));
 box.innerHTML=\`<div class="card" style="margin-top:18px"><div class="row"><b>\${full}\${path?"/"+path:""}</b>
 <button class="secondary" onclick="document.getElementById('files').innerHTML=''">Band karein</button></div>\`+
 (path?'<div class="file"><a href="#" onclick="showFiles(\\''+full+'\\',\\''+path.split("/").slice(0,-1).join("/")+'\\');return false">.. Wapas</a></div>':"")+
 list.map(f=>f.type==="dir"
  ?'<div class="file"><a href="#" onclick="showFiles(\\''+full+'\\',\\''+f.path+'\\');return false">📁 '+f.name+'</a><span class="muted">Folder</span></div>'
  :'<div class="file"><a href="'+f.html_url+'" target="_blank">'+f.name+'</a><span class="muted">'+Math.round(f.size/1024)+' KB</span></div>').join("")+"</div>";
 box.scrollIntoView({behavior:"smooth"});
}
if(token)loadDash();else renderLogin();
</script></body></html>`;

function corsHeaders() {
  return {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET,POST,OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };
}

export default {
  async fetch(request) {
    const url = new URL(request.url);
    if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders() });

    if (url.pathname === "/device/code" && request.method === "POST") {
      const r = await fetch("https://github.com/login/device/code", {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ client_id: CLIENT_ID, scope: "repo" }),
      });
      return new Response(await r.text(), { headers: { "Content-Type": "application/json", ...corsHeaders() } });
    }

    if (url.pathname === "/oauth/token" && request.method === "POST") {
      const { device_code } = await request.json();
      const r = await fetch("https://github.com/login/oauth/access_token", {
        method: "POST",
        headers: { "Accept": "application/json", "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
          client_id: CLIENT_ID,
          device_code,
          grant_type: "urn:ietf:params:oauth:grant-type:device_code",
        }),
      });
      return new Response(await r.text(), { headers: { "Content-Type": "application/json", ...corsHeaders() } });
    }

    return new Response(HTML, { headers: { "Content-Type": "text/html; charset=utf-8" } });
  },
};
