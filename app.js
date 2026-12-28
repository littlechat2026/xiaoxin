const $=s=>document.querySelector(s);
const storageKey="xiaoxin_ai_friends_v1";
const historyKey="xiaoxin_chat_history_v1";
const memoryKey="xiaoxin_ai_memories_v1";
const defaults=[
 {id:"ai-cotton",name:"小棉花",kind:"ai",persona:"温柔陪伴型",color:"",msg:"我会认真听你说话 ♡"},
 {id:"ai-rational",name:"晚风",kind:"ai",persona:"聪明理性型",color:"blue",msg:"陪你一起理清思路"},
 {id:"ai-cute",name:"奶油面包",kind:"ai",persona:"可爱活泼型",color:"yellow",msg:"今天也要开心呀！"}
];
let friends=load(storageKey,defaults);
let histories=load(historyKey,{});
let memories=load(memoryKey,{});
let activeId="";
function load(key,fallback){try{const v=localStorage.getItem(key);return v?JSON.parse(v):fallback}catch{return fallback}}
function save(){try{localStorage.setItem(storageKey,JSON.stringify(friends));localStorage.setItem(historyKey,JSON.stringify(histories));localStorage.setItem(memoryKey,JSON.stringify(memories));return true}catch(err){console.warn("小信本地保存失败：",err);return false}}
function escapeHTML(s){return String(s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function renderPeople(){
 const row=p=>{const h=histories[p.id]||[];const last=h[h.length-1];return `<div class="person" data-person="${escapeHTML(p.id)}"><div class="avatar ${p.color||""}">${p.kind==="ai"?"✧":"♡"}</div><div class="person-main"><b>${escapeHTML(p.name)} <small style="color:#d879a2;font-size:10px">AI</small></b><p>${escapeHTML(last?last.text:p.msg||p.persona)}</p></div><span class="time">AI好友</span></div>`};
 $("#chatList").innerHTML=friends.map(row).join("");
 $("#contactList").innerHTML='<div class="section-title">我的 AI 好友</div>'+friends.map(row).join("")+'<button id="createAiInline" class="add-ai">＋ 添加 AI 好友</button>';
 document.querySelectorAll("[data-person]").forEach(el=>el.addEventListener("click",()=>openChat(el.dataset.person)));
 const add=$("#createAiInline");if(add)add.addEventListener("click",createFriend);
}
function switchPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));$("#"+name+"Page").classList.add("active");document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.page===name))}
function openChat(id){
 const p=friends.find(x=>x.id===id);if(!p)return;activeId=id;$("#chatTitle").textContent=p.name;renderMessages();
 $("#conversationPage").classList.add("active");document.querySelectorAll(".page:not(#conversationPage)").forEach(x=>x.classList.remove("active"));$(".tabbar").style.display="none";
}
function renderMessages(){
 const items=histories[activeId]||[];const intro=items.length?"":'<div class="system-note">当前是零费用本地陪伴模式：回应由预设规则生成，不是真正的云端 AI。聊天记录和记忆保存在这台设备。</div>';$("#messages").innerHTML=intro+items.map(m=>`<div class="bubble ${m.role==="user"?"mine":""}">${escapeHTML(m.text)}</div>`).join("");
 $("#messages").scrollTop=$("#messages").scrollHeight;
}
function localReply(text,friend){
 const s=text.toLowerCase(),name=friend.name;
 const memory=(memories[friend.id]||"").trim();
 const gentle=["我在呢。你可以慢慢说，不用急着把事情讲清楚。","听起来这件事对你挺重要的。想先说说最让你在意的部分吗？","我愿意听你讲。我们不用急着找答案，可以先把感受理一理。"];
 let reply;
 if(/难过|伤心|委屈|哭|崩溃|心累|孤单|孤独/.test(s)) reply="先抱抱你。难过的时候不用强迫自己马上好起来。"+gentle[Math.floor(Math.random()*gentle.length)];
 else if(/开心|高兴|成功|太棒|好消息|快乐/.test(s)) reply="听到你这么说我也替你开心！这份开心值得好好记住。愿意多跟我分享一点吗？";
 else if(/焦虑|担心|害怕|紧张|迷茫|压力/.test(s)) reply="我们先不急着解决全部问题。把眼前最让你担心的一件事找出来，事情可能就没那么挤在一起了。";
 else if(/谢谢|感谢/.test(s)) reply="不用客气呀。你愿意把这些告诉我，就已经很珍贵了 ♡";
 else if(/晚安|睡觉|困了/.test(s)) reply="那就先好好休息吧。今天辛苦了，明天再慢慢来。晚安 ♡";
 else if(/早安|早上好/.test(s)) reply="早安呀！希望今天对你温柔一点。今天有什么小计划吗？";
 else if(/怎么办|怎么做|建议|该不该/.test(s)) reply="我可以陪你一起分析，不过先想确认：你现在更需要我听你说说，还是一起想办法？";
 else reply=gentle[Math.floor(Math.random()*gentle.length)];
 if(memory && /你记得|记住|我之前|上次/.test(s)) reply+=" 我保存的关于你的记忆是："+memory.slice(0,180);
 return reply;
}
function createFriend(){
 const name=prompt("给 AI 好友起个名字吧：","新朋友");if(!name||!name.trim())return;
 const persona=prompt("选择它的交流风格：温柔陪伴型 / 聪明理性型 / 可爱活泼型 / 学习伙伴型","温柔陪伴型")||"温柔陪伴型";
 const id="ai-"+Date.now();friends.push({id,name:name.trim().slice(0,20),kind:"ai",persona,color:"",msg:"很高兴认识你 ♡"});save();renderPeople();switchPage("contacts");
}
$("#backBtn").addEventListener("click",()=>{$("#conversationPage").classList.remove("active");$(".tabbar").style.display="flex";switchPage("chats")});
document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>switchPage(t.dataset.page)));
function sendMessage(e){
 if(e)e.preventDefault();
 const input=$("#messageInput"),value=input.value.trim();
 if(!value)return;
 if(!activeId){alert("请先打开一位 AI 好友的聊天窗口 ♡");return;}
 const friend=friends.find(x=>x.id===activeId);
 if(!friend){alert("没有找到这位 AI 好友，请返回重新打开聊天。");return;}
 histories[activeId]=histories[activeId]||[];
 histories[activeId].push({role:"user",text:value,at:Date.now()});
 histories[activeId].push({role:"assistant",text:localReply(value,friend),at:Date.now()});
 input.value="";renderMessages();renderPeople();save();input.focus();
}
$("#sendForm").addEventListener("submit",sendMessage);
$("#sendForm button[type='submit']").addEventListener("click",e=>{e.preventDefault();sendMessage(e)});
$("#memoryBtn").addEventListener("click",()=>{
 const p=friends.find(x=>x.id===activeId);if(!p)return;
 const current=memories[activeId]||"";const next=prompt("这里可以写下希望 "+p.name+" 长期记住的内容：",current);
 if(next===null)return;memories[activeId]=next.trim();save();alert("这份记忆已保存在当前设备 ♡");
});
$("#addBtn").addEventListener("click",createFriend);
renderPeople();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));
