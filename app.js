"use strict";
const $=id=>document.getElementById(id);
const samples=[
["DEMO001","Aarav Kumar","Computer Science","3","Active"],["DEMO002","Meera Raj","Information Technology","2","Active"],
["DEMO003","Nila Devi","Electronics","4","Graduated"],["DEMO004","Arjun Das","Computer Science","3","Active"],
["DEMO005","Sara Ali","Mechanical","1","Active"],["DEMO006","Kavin Kumar","Information Technology","4","Graduated"],
["DEMO007","Ananya Ravi","Civil","2","On hold"],["DEMO008","Rithik Rao","Computer Science","1","Active"],
["DEMO009","Divya Mani","Electronics","3","Active"],["DEMO010","Vikram Selvan","Information Technology","2","Active"],
["DEMO011","Priya Anand","Computer Science","4","Graduated"],["DEMO012","Sanjay Pal","Mechanical","2","Active"]
].map(([roll_number,name,department,year,status])=>({roll_number,name,department,year,status}));
let demo=samples.map(r=>({...r})), records=demo, token="", live=false, editing=null, deleting=null, toastTimer;
const statuses=["Active","Graduated","On hold"], palette=["#2c9b75","#6587d7","#e4ae55"];
const base=String(window.API_BASE||"").replace(/\/$/,"");
const configured=base.startsWith("https://")&&!base.includes("YOUR-SERVICE")||/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(base);
function toast(message){$("toast").textContent=message;$("toast").hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>$("toast").hidden=true,4000)}
async function api(path,method="GET",body=null,secret=token){
 if(!configured)throw Error("Configure your Render URL in frontend/config.js and redeploy.");
 const options={method,headers:{},signal:AbortSignal.timeout(90000)};
 if(secret)options.headers["X-Demo-Token"]=secret;
 if(body!==null){options.headers["Content-Type"]="application/json";options.body=JSON.stringify(body)}
 const res=await fetch(base+path,options);let data;try{data=await res.json()}catch{throw Error("Unexpected service response. Check Render logs.")}
 if(!res.ok)throw Error(data.error||"Request failed ("+res.status+").");
 return data;
}
function newNode(tag,cls,text){const n=document.createElement(tag);if(cls)n.className=cls;if(text!==undefined)n.textContent=text;return n}
function cell(row,text){const td=newNode("td","",text);row.append(td);return td}
function rowFor(r,actions){
 const tr=newNode("tr"), td=cell(tr), person=newNode("div","person"), initial=r.name.trim().split(/\s+/).slice(0,2).map(x=>x[0]).join("").toUpperCase();
 person.append(newNode("span","avatar",initial),newNode("span","",r.name));td.append(person);
 cell(tr,r.roll_number);cell(tr,r.department);cell(tr,"Year "+(r.year||"1"));
 cell(tr).append(newNode("span","pill "+(r.status||"Active").toLowerCase().replace(" ","-"),r.status||"Active"));
 if(actions){const a=newNode("div","row-actions"),edit=newNode("button","row-btn","Edit"),del=newNode("button","row-btn remove","Delete"); edit.type=del.type="button";edit.setAttribute("aria-label","Edit "+r.name);del.setAttribute("aria-label","Delete "+r.name);edit.onclick=()=>openStudent(r);del.onclick=()=>openDelete(r);a.append(edit,del);cell(tr).append(a)}
 return tr;
}
function fillTable(id,list,actions){const body=$(id);body.replaceChildren();if(!list.length){const tr=newNode("tr"),td=newNode("td","empty","No student records found.");td.colSpan=actions?6:5;tr.append(td);body.append(tr);return}list.forEach(r=>body.append(rowFor(r,actions)))}
function filtered(){const q=$("search").value.trim().toLowerCase(),d=$("deptFilter").value,s=$("statusFilter").value;return records.filter(r=>(!q||(r.name+" "+r.roll_number).toLowerCase().includes(q))&&(!d||r.department===d)&&(!s||r.status===s))}
function renderDirectory(){const rows=filtered();fillTable("directoryRows",rows,true);$("resultCount").textContent=rows.length+" of "+records.length+" records";$("tableFoot").textContent=rows.length+" matching record"+(rows.length===1?"":"s")+(live&&records.length===500?" · API returns up to 500 records":"")}
function render(){
 const counts=Object.create(null);records.forEach(r=>counts[r.department]=(counts[r.department]||0)+1);
 const depts=Object.entries(counts).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
 const sc=statuses.map(s=>records.filter(r=>(r.status||"Active")===s).length);
 $("total").textContent=records.length;$("active").textContent=sc[0];$("departments").textContent=depts.length;$("graduated").textContent=sc[1];$("deptCount").textContent=depts.length+" departments";$("donutTotal").textContent=records.length;
 $("deptChart").replaceChildren();
 if(!depts.length)$("deptChart").append(newNode("p","empty","Add a student to see the distribution."));
 depts.forEach(([name,count])=>{const row=newNode("div","bar-line"),label=newNode("span","bar-label",name),track=newNode("div","track"),bar=newNode("div","fill");label.title=name;bar.style.width=(count/Math.max(1,depts[0][1])*100)+"%";track.append(bar);row.append(label,track,newNode("span","bar-value",String(count)));$("deptChart").append(row)});
 let end=0;const parts=sc.map((count,i)=>{const start=end;end+=count/Math.max(1,records.length)*100;return palette[i]+" "+start+"% "+end+"%"});$("donut").style.background=records.length?"conic-gradient("+parts.join(",")+")":"#e8edf4";
 $("legend").replaceChildren();statuses.forEach((status,i)=>{const n=newNode("div","legend-row"),dot=newNode("i");dot.style.background=palette[i];n.append(dot,newNode("span","",status),newNode("strong","",String(sc[i])));$("legend").append(n)});
 fillTable("overviewRows",records.slice(0,5),false);
 const old=$("deptFilter").value;$("deptFilter").replaceChildren(new Option("All departments",""));depts.forEach(([d])=>$("deptFilter").add(new Option(d,d)));if(counts[old])$("deptFilter").value=old;renderDirectory();
 $("mode").classList.toggle("live",live);$("mode").innerHTML=live?"<i></i> Cloud connected":"<i></i> Sample preview";
 $("notice").classList.toggle("live",live);$("noticeTitle").textContent=live?"Connected to your cloud database":"You're viewing fictional sample data";$("noticeText").textContent=live?"Records are retrieved from your deployed Flask API.":"Explore the dashboard, or connect your deployed backend to work with MongoDB Atlas.";
 for(const id of ["connectBtn","cloudAction"])$(id).textContent=live?"Disconnect":"Connect cloud";$("noticeAction").textContent=live?"Disconnect →":"Connect cloud →";
 $("accessCheck").textContent=live?"Connected to Render and Atlas":"Sample preview";$("databaseInfo").textContent=live?"Records retrieved":"Not verified";
}
function go(view){if(!["overview","students","deployment"].includes(view))return;document.querySelectorAll(".view").forEach(n=>n.hidden=n.id!==view);document.querySelectorAll(".nav").forEach(n=>n.classList.toggle("active",n.dataset.view===view));$("crumb").textContent={overview:"Overview",students:"Student directory",deployment:"Cloud connection"}[view];window.scrollTo(0,0)}
function connectToggle(){
 if(live){token="";live=false;records=demo;$("healthCheck").textContent="Not checked";$("dbCheck").textContent="Connect with a demo token to verify";render();toast("Disconnected. Showing sample data.");return;}
 $("connectError").textContent="";$("cloudToken").value="";$("connectDialog").showModal();
}
$("connectForm").addEventListener("submit",async e=>{e.preventDefault();$("connectSubmit").disabled=true;$("connectError").textContent="";
 try{const secret=$("cloudToken").value;const result=await api("/api/students","GET",null,secret);if(!Array.isArray(result))throw Error("Invalid API response.");token=secret;records=result;live=true;$("cloudToken").value="";$("connectDialog").close();render();toast("Connected to your cloud records.")}
 catch(e){$("connectError").textContent=e.message}finally{$("connectSubmit").disabled=false}});
function openStudent(r=null){editing=r;$("studentForm").reset();$("formError").textContent="";$("formTitle").textContent=r?"Edit student":"Add student";$("roll").readOnly=!!r;
 if(r){$("name").value=r.name;$("roll").value=r.roll_number;const sel=$("department");if(!Array.from(sel.options).some(o=>o.value===r.department))sel.add(new Option(r.department,r.department));sel.value=r.department;$("year").value=r.year||"1";$("studentStatus").value=r.status||"Active"}
 $("studentDialog").showModal();}
async function refresh(){if(live){const rows=await api("/api/students");if(!Array.isArray(rows))throw Error("Invalid API response.");records=rows}else records=demo;render()}
$("studentForm").addEventListener("submit",async e=>{e.preventDefault();const r={name:$("name").value.trim(),roll_number:$("roll").value.trim().toUpperCase(),department:$("department").value,year:$("year").value,status:$("studentStatus").value};$("formError").textContent="";
 if(!r.name||!r.roll_number){$("formError").textContent="Enter a name and roll number.";return}
 $("saveStudent").disabled=true;
 try{if(live){await api(editing?"/api/students/"+encodeURIComponent(editing.roll_number):"/api/students",editing?"PATCH":"POST",r);await refresh()}
 else{if(!editing&&demo.some(x=>x.roll_number===r.roll_number))throw Error("Roll number already exists.");if(editing){const pos=demo.findIndex(x=>x.roll_number===editing.roll_number);demo[pos]=r}else demo.push(r);records=demo;render()}
 $("studentDialog").close();toast(editing?"Student updated.":"Student added.");}
 catch(e){$("formError").textContent=e.message}finally{$("saveStudent").disabled=false}});
function openDelete(r){deleting=r;$("deleteText").textContent="Remove "+r.name+" ("+r.roll_number+")? This action cannot be undone.";$("deleteError").textContent="";$("deleteDialog").showModal()}
$("deleteForm").addEventListener("submit",async e=>{e.preventDefault();$("deleteSubmit").disabled=true;try{if(live){await api("/api/students/"+encodeURIComponent(deleting.roll_number),"DELETE");await refresh()}else{demo=demo.filter(r=>r.roll_number!==deleting.roll_number);records=demo;render()}$("deleteDialog").close();toast("Student deleted.")}
 catch(e){$("deleteError").textContent=e.message}finally{$("deleteSubmit").disabled=false}});
function csvCell(v){let s=String(v??"");if(/^[\s]*[=+\-@]/.test(s)||/^[\t\r\n]/.test(s))s="'"+s;return '"'+s.replaceAll('"','""')+'"'}
$("export").onclick=()=>{const rows=filtered();if(!rows.length){toast("No matching records to export.");return}const fields=["roll_number","name","department","year","status"];const csv=[fields.join(","),...rows.map(r=>fields.map(f=>csvCell(r[f])).join(","))].join("\r\n");const url=URL.createObjectURL(new Blob([csv],{type:"text/csv;charset=utf-8"})),link=document.createElement("a");link.href=url;link.download=live?"campuscloud-records.csv":"campuscloud-sample-records.csv";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);toast("CSV exported.")};
$("check").onclick=async()=>{$("check").disabled=true;$("healthCheck").textContent="Checking...";$("dbCheck").textContent=live?"Checking...":"Connect with a demo token to verify";try{const res=await api("/health","GET",null,"");$("healthCheck").textContent=res.status==="ok"?"Reachable · health endpoint returned OK":"Unexpected health response"}catch(e){$("healthCheck").textContent=e.message}
 if(live){try{const res=await api("/api/status");$("dbCheck").textContent=res.status==="connected"?"Connected · MongoDB ping succeeded":"Unexpected database response"}catch(e){$("dbCheck").textContent=e.message}}$("check").disabled=false};
$("refresh").onclick=async()=>{try{await refresh();toast("Records refreshed.")}catch(e){toast(e.message)}};
for(const id of ["search","deptFilter","statusFilter"])$(id).addEventListener(id==="search"?"input":"change",renderDirectory);
document.querySelectorAll("[data-view]").forEach(n=>n.onclick=()=>go(n.dataset.view));document.querySelectorAll("[data-go]").forEach(n=>n.onclick=()=>go(n.dataset.go));document.querySelectorAll("[data-add]").forEach(n=>n.onclick=()=>openStudent());
document.querySelectorAll("[data-close]").forEach(n=>n.onclick=()=>$(n.dataset.close).close());for(const id of ["connectBtn","noticeAction","cloudAction"])$(id).onclick=connectToggle;
$("frontOrigin").textContent=location.origin;$("apiOrigin").textContent=configured?base:"Configure Render URL";render();
