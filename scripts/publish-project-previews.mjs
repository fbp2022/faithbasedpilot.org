import fs from 'node:fs/promises';
const repo=process.env.GITHUB_REPOSITORY;
const token=process.env.GITHUB_TOKEN;
const branch='preview/home-projects-community-2026';
if(!repo||!token)throw new Error('GitHub Actions token or repository missing');
for(const name of ['innumerable-stars.jpg','valiant-landing.jpg','atlas-demo.jpg']){
 const rel='images/project-previews/'+name;
 const base64=(await fs.readFile(rel)).toString('base64');
 const endpoint='https://api.github.com/repos/'+repo+'/contents/'+rel;
 const headers={Authorization:'Bearer '+token,Accept:'application/vnd.github+json','X-GitHub-Api-Version':'2022-11-28'};
 const check=await fetch(endpoint+'?ref='+encodeURIComponent(branch),{headers});
 let sha;
 if(check.ok){const x=await check.json();sha=x.sha;}
 else if(check.status!==404)throw new Error('Cannot inspect '+name+': '+check.status+' '+(await check.text()).slice(0,300));
 const body={message:'Capture actual FBP project preview: '+name,content:base64,branch};
 if(sha)body.sha=sha;
 const response=await fetch(endpoint,{method:'PUT',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify(body)});
 if(!response.ok)throw new Error('Cannot save '+name+': '+response.status+' '+(await response.text()).slice(0,400));
 console.log('Saved genuine public app screenshot: '+rel);
}
