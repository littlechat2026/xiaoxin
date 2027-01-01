const $=s=>document.querySelector(s);
const storageKey="xiaoxin_ai_friends_v1";
const historyKey="xiaoxin_chat_history_v1";
const memoryKey="xiaoxin_ai_memories_v1";
const userIdKey="xiaoxin_user_id_v1";
let userId=load(userIdKey,"");
// 清除旧版本自动生成的 xx+8位十六进制 ID；用户自定义内容保留。
if(/^xx[0-9a-f]{8}$/i.test(userId)){userId="";try{localStorage.removeItem(userIdKey)}catch{}}
// 部署 AI 中转程序后，把这里替换为 Cloudflare 提供的聊天地址。
const AI_ENDPOINT="https://xiaoxin-ai-gateway.lyhnb6888.workers.dev/chat";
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
 const companion=friends.find(p=>p.is_private_companion)||friends[0];
 if(companion&&!companion.is_private_companion){companion.is_private_companion=true;save()}
 const featured=$("#featuredCompanion");
 if(featured&&companion){
   const avatar=companion.avatar?'<img src="'+escapeHTML(companion.avatar)+'" alt="">':"♡";
   featured.innerHTML='<div class="featured-avatar">'+avatar+'</div><div class="featured-info"><strong>'+escapeHTML(companion.name)+'</strong><p>'+escapeHTML(companion.tagline||companion.persona||"你的专属陪伴")+'</p><small>进入专属聊天空间　›</small></div>';
   featured.onclick=()=>openChat(companion.id);
 }
 const others=friends.filter(p=>!p.is_private_companion);
 $("#chatList").innerHTML=others.map(p=>{
   const avatar=p.avatar?'<img src="'+escapeHTML(p.avatar)+'" alt="">':"♡";
   return '<article class="character-card" data-person="'+escapeHTML(p.id)+'"><div class="character-card-top"><div class="character-avatar">'+avatar+'</div><div><strong>'+escapeHTML(p.name)+'</strong><small>'+escapeHTML(p.persona||"自定义角色")+'</small></div></div><p>'+escapeHTML(p.tagline||p.background||"点击进入，继续你们的故事")+'</p><div class="character-actions"><button data-edit-character="'+escapeHTML(p.id)+'">编辑</button><button data-delete-character="'+escapeHTML(p.id)+'">删除</button></div></article>';
 }).join("")||'<div class="empty-state" style="grid-column:1/-1">还没有其他角色，创造一位你喜欢的吧 ♡</div>';
 const count=$("#characterCount");if(count)count.textContent=others.length+" 位角色";
 document.querySelectorAll("[data-person]").forEach(el=>el.addEventListener("click",e=>{if(e.target.closest("button"))return;openChat(el.dataset.person)}));
 document.querySelectorAll("[data-edit-character]").forEach(el=>el.addEventListener("click",()=>editCharacter(el.dataset.editCharacter)));
 document.querySelectorAll("[data-delete-character]").forEach(el=>el.addEventListener("click",()=>deleteCharacter(el.dataset.deleteCharacter)));
 const inline=$("#createAiInline");if(inline)inline.addEventListener("click",createFriend);
}
function switchPage(name){document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));$("#"+name+"Page").classList.add("active");document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.page===name))}
function openChat(id){
 const p=friends.find(x=>x.id===id);if(!p)return;activeId=id;$("#chatTitle").textContent=p.name;renderMessages();
 $("#conversationPage").classList.add("active");document.querySelectorAll(".page:not(#conversationPage)").forEach(x=>x.classList.remove("active"));$(".tabbar").style.display="none";
}
function renderMessages(){
 const items=histories[activeId]||[];
 const friend=friends.find(x=>x.id===activeId);
 const intro=items.length?"":'<div class="system-note">这里是你和这位好友的专属聊天空间 ♡</div>';
 const ownAvatar=userAvatar?'<img src="'+escapeHTML(userAvatar)+'" alt="">':'♡';
 const friendAvatar=friend&&friend.kind==="ai"?"♡":friend&&friend.color==="blue"?"✧":friend&&friend.color==="yellow"?"☼":"♡";
 $("#messages").innerHTML=intro+items.map((m,i)=>{
   const mine=m.role==="user";
   const stamp=m.at?new Date(m.at).toLocaleTimeString("zh-CN",{hour:"2-digit",minute:"2-digit"}):"";
   return '<div class="message-row '+(mine?"mine":"theirs")+'">'+
     '<div class="message-avatar '+(mine?"my-message-avatar":"friend-message-avatar")+'">'+(mine?ownAvatar:friendAvatar)+'</div>'+
     '<div class="message-content"><div class="bubble '+(mine?"mine":"")+'">'+escapeHTML(m.text)+'</div><time>'+stamp+'</time></div></div>';
 }).join("");
 $("#messages").scrollTop=$("#messages").scrollHeight;
}
function localReply(text,friend){
 const raw=text.trim(),s=raw.toLowerCase(),name=friend.name,persona=friend.persona||"温柔陪伴型";
 const memory=(memories[friend.id]||"").trim();
 const pick=list=>list[Math.floor(Math.random()*list.length)];
 const isGreeting=/^(你好|您好|嗨|哈喽|hello|hi|hey|在吗|在不在|早|晚上好|下午好)[呀啊呢哦！!。.～~]*$/i.test(raw);
 const isHowAreYou=/^(你好吗|你怎么样|最近怎么样|今天怎么样|过得怎么样)[呀啊呢哦？?！!。.～~]*$/i.test(raw);
 const isSmallTalk=/^(没事|没什么|不知道|随便聊聊|想聊天|无聊)[呀啊呢哦？?！!。.～~]*$/i.test(raw);
 let reply="";
 if(isGreeting){
   reply=pick(["你好呀！我在呢，今天过得怎么样？","嗨嗨！终于等到你来聊天啦。","你好～今天想聊点什么？也可以什么都不聊，随便说说。"]);
 }else if(isHowAreYou){
   reply=pick(["我在这儿陪你聊天呢！你今天状态怎么样？","还不错呀，能和你聊聊天就很好。你呢？"]);
 }else if(/^(早安|早上好)[呀啊呢哦！!。.～~]*$/i.test(raw)){
   reply="早安呀！希望你今天有一点小小的开心。睡得还好吗？";
 }else if(/^(晚安|睡觉了|我去睡了)[呀啊呢哦！!。.～~]*$/i.test(raw)){
   reply="晚安，好好休息。我们明天再聊，愿你今晚睡个好觉 ♡";
 }else if(/^(谢谢|感谢你|谢啦)[呀啊呢哦！!。.～~]*$/i.test(raw)){
   reply="不客气呀～你愿意来找我聊天，我也很开心。";
 }else if(/^(哈哈+|笑死|hhh+|😂+)[呀啊呢哦！!。.～~]*$/i.test(raw)){
   reply="哈哈哈，你这么一说我也跟着开心起来了！";
 }else if(/^(没事|没什么|不知道|随便聊聊|想聊天|无聊)[呀啊呢哦？?！!。.～~]*$/i.test(raw)){
   reply=pick(["那我们就随便聊聊，不用特意找话题。你今天有没有遇到什么小事？","没关系呀，我陪着你。要不说说你现在在做什么？","那我来抛个轻松的话题：最近有没有什么喜欢的东西？"]);
 }else if(/难过|伤心|委屈|哭|崩溃|心累|孤单|孤独/.test(s)){
   reply=pick(["听起来你现在真的不太好受。想跟我说说发生了什么吗？","先抱抱你。你不用急着振作，我愿意听你慢慢讲。","这一定不好受。你希望我先听你倾诉，还是陪你一起想办法？"]);
 }else if(/开心|高兴|成功|太棒|好消息|快乐/.test(s)){
   reply="听起来是件让人开心的事！快跟我多讲一点，我想知道发生了什么。";
 }else if(/焦虑|担心|害怕|紧张|迷茫|压力/.test(s)){
   reply="感觉你心里有些不安。具体是哪一部分最让你担心？我们可以一件一件理清楚。";
 }else if(/怎么办|怎么做|建议|该不该/.test(s)){
   reply="我可以陪你一起分析。先告诉我事情的来龙去脉吧，我不想没弄清楚就随便给你建议。";
 }else if(/你觉得|你认为|怎么看/.test(s)){
   reply="我想先了解完整一点再认真回答你。你最在意的是哪一部分？";
 }else if(raw.endsWith("？")||raw.endsWith("?")){
   reply="我看到你在问我呢。不过我现在是本地规则版，理解复杂问题的能力有限。你可以再多告诉我一点背景，我会尽量接住你的意思。";
 }else{
   const short=raw.length<=12;
   if(short) reply=pick(["嗯嗯，我在听。然后呢？","我懂你是在说这件事。愿意再多讲一点吗？","接着说呀，我想听听后面发生了什么。"]);
   else reply=pick(["我先确认一下：你说的是"+raw.slice(0,42)+(raw.length>42?"…":"")+"，对吗？","听到你这么说了。你现在最想让我理解的是哪一点？","我不想随便套一句话敷衍你。你能再讲讲这件事对你意味着什么吗？"]);
 }
 if(persona.includes("理性")) reply=reply.replace("先抱抱你。","我先认真听你说。");
 if(persona.includes("活泼")) reply=reply.replace("我在呢","我在呀").replace("愿意再多讲一点吗？","再跟我讲讲嘛！");
 if(memory && /你记得|记住|我之前|上次/.test(s)) reply+=" 我这里保存着的记忆是："+memory.slice(0,160);
 return reply;
}
function createFriend(){
 const name=prompt("给这位角色取个名字：","新角色");if(!name||!name.trim())return;
 const persona=prompt("设定性格，例如：温柔成熟、傲娇幽默、阳光黏人","温柔陪伴型");if(persona===null)return;
 const tagline=prompt("写一句角色介绍或你们的关系：","会认真听你说话，也会和你分享日常");if(tagline===null)return;
 const background=prompt("角色背景/世界观（可以留空）：","");if(background===null)return;
 const nickname=prompt("TA平时怎么称呼你？","宝宝");if(nickname===null)return;
 const id="ai-"+Date.now();
 friends.push({id,name:name.trim().slice(0,30),kind:"ai",persona:persona.trim(),tagline:tagline.trim(),background:background.trim(),nickname:nickname.trim(),color:"",msg:"期待和你开始新的故事"});
 save();renderPeople();switchPage("chats");
}
function editCharacter(id){
 const p=friends.find(x=>x.id===id);if(!p)return;
 const name=prompt("角色名称：",p.name);if(name===null)return;if(!name.trim()){alert("名称不能为空。");return;}
 const persona=prompt("角色性格：",p.persona||"");if(persona===null)return;
 const tagline=prompt("角色介绍/关系：",p.tagline||"");if(tagline===null)return;
 const background=prompt("角色背景/世界观：",p.background||"");if(background===null)return;
 const nickname=prompt("TA对你的专属称呼：",p.nickname||"宝宝");if(nickname===null)return;
 Object.assign(p,{name:name.trim().slice(0,30),persona:persona.trim(),tagline:tagline.trim(),background:background.trim(),nickname:nickname.trim()});
 save();renderPeople();
}
function deleteCharacter(id){
 const p=friends.find(x=>x.id===id);if(!p||p.is_private_companion)return;
 if(!confirm("确定删除「"+p.name+"」吗？这位角色的聊天记录和独立记忆也会从本机删除。"))return;
 friends=friends.filter(x=>x.id!==id);delete histories[id];delete memories[id];save();renderPeople();
}
$("#backBtn").addEventListener("click",()=>{$("#conversationPage").classList.remove("active");$(".tabbar").style.display="flex";switchPage("chats")});
document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click",()=>switchPage(t.dataset.page)));
async function sendMessage(e){
 if(e)e.preventDefault();
 const input=$("#messageInput"),value=input.value.trim();
 if(!value)return;
 if(!activeId){alert("请先打开一位 AI 好友的聊天窗口 ♡");return;}
 const friend=friends.find(x=>x.id===activeId);
 if(!friend){alert("没有找到这位 AI 好友，请返回重新打开聊天。");return;}
 const sendButton=$("#sendForm button[type='submit']");
 if(sendButton.disabled)return;
 sendButton.disabled=true;
 histories[activeId]=histories[activeId]||[];
 histories[activeId].push({role:"user",text:value,at:Date.now()});
 const replyItem={role:"assistant",text:"正在认真想怎么回复你…",at:Date.now()};
 let requestTimeout;
 histories[activeId].push(replyItem);
 input.value="";renderMessages();renderPeople();save();
 try{
   if(!AI_ENDPOINT){
     await new Promise(resolve=>setTimeout(resolve,350));
     replyItem.text=localReply(value,friend);
   }else{
     const conversation=histories[activeId].filter(m=>m!==replyItem).slice(-24).map(m=>({role:m.role,content:m.text}));
     const controller=new AbortController();
     requestTimeout=setTimeout(()=>controller.abort(),60000);
     const response=await fetch(AI_ENDPOINT,{
       method:"POST",
       signal:controller.signal,
       headers:{"Content-Type":"application/json"},
       body:JSON.stringify({
         friendName:friend.name,
         persona:friend.persona,
         characterBackground:friend.background||"",
         characterTagline:friend.tagline||"",
         preferredNickname:friend.nickname||"",
         memory:memories[activeId]||"",
         messages:conversation
       })
     });
     const data=await response.json().catch(()=>({}));
     if(!response.ok){
       const diagnostic=data.diagnostic?("\n诊断信息："+JSON.stringify(data.diagnostic)): "";
       throw new Error((data.error||"AI 服务暂时不可用")+diagnostic);
     }
     if(!data.reply)throw new Error("AI 暂时没有返回内容");
     replyItem.text=data.reply;
     // AI 在同一次聊天请求中整理长期记忆，不额外增加模型请求。
     if(typeof data.memory==="string" && data.memory.trim()){
       memories[activeId]=data.memory.trim().slice(0,1200);
     }
   }
 }catch(error){
   if(error&&error.name==="AbortError"){
     replyItem.text="这次请求等待超过 60 秒，服务器暂时没有及时回复。你的消息已经保存在本机，可以稍后重试。";
   }else if(error instanceof TypeError){
     replyItem.text="手机或 iPad 与 AI 服务器的连接中断了（网络或跨域连接问题），请检查网络后重试。你的消息仍保存在本机。";
   }else{
     replyItem.text="刚刚连接 AI 时遇到一点问题："+(error.message||"请稍后再试");
   }
 }finally{
   clearTimeout(requestTimeout);
   sendButton.disabled=false;
   input.focus();
 }
 replyItem.at=Date.now();
 save();renderMessages();renderPeople();
}
$("#sendForm").addEventListener("submit",sendMessage);
$("#sendForm button[type='submit']").addEventListener("click",e=>{e.preventDefault();sendMessage(e)});
$("#memoryBtn").addEventListener("click",()=>{
 const p=friends.find(x=>x.id===activeId);if(!p)return;
 const current=memories[activeId]||"";const next=prompt("这里可以写下希望 "+p.name+" 长期记住的内容：",current);
 if(next===null)return;memories[activeId]=next.trim();save();alert("这份记忆已保存在当前设备 ♡");
});
$("#addBtn").addEventListener("click",createFriend);
const createCharacterButton=$("#createCharacter");if(createCharacterButton)createCharacterButton.addEventListener("click",createFriend);
renderPeople();
if("serviceWorker" in navigator)window.addEventListener("load",()=>navigator.serviceWorker.register("./sw.js").catch(()=>{}));


// 朋友圈与虚拟钱包：第一版数据保存在当前设备
const momentsKey="xiaoxin_moments_v1";
const walletKey="xiaoxin_wallet_v1";
let moments=load(momentsKey,[]);
let wallet=load(walletKey,{balance:0,accounts:{},ledger:[]});
let selectedMomentImage="";
const avatarKey="xiaoxin_user_avatar_v1";
const profileKey="xiaoxin_profile_v1";
let profileData=load(profileKey,{bio:"",location:"",birthday:"",interests:""});
let userAvatar=load(avatarKey,"");
function avatarContent(){return userAvatar?`<img src="${escapeHTML(userAvatar)}" alt="我的头像">`:"♡"}
function renderMyAvatar(){const el=$("#myAvatar");if(el)el.innerHTML=avatarContent()}
function renderUserId(){const el=$("#userIdDisplay");if(el)el.textContent=userId||"设置我的名字";}
function openProfileEditor(){
 $("#profileName").value=userId||"";
 $("#profileBio").value=profileData.bio||"";
 $("#profileLocation").value=profileData.location||"";
 $("#profileBirthday").value=profileData.birthday||"";
 $("#profileInterests").value=profileData.interests||"";
 showSocialPage("profile");
}
document.querySelectorAll('[data-open="profile"]').forEach(el=>el.addEventListener("click",openProfileEditor));
document.querySelectorAll('[data-open="about"]').forEach(el=>el.addEventListener("click",()=>showSocialPage("about")));
document.querySelectorAll('#aboutPage [data-back]').forEach(el=>el.addEventListener("click",()=>backToTab("me")));
$("#saveProfile").addEventListener("click",()=>{
 const name=$("#profileName").value.trim();
 if(!name){alert("先填写你的名字吧。");return;}
 userId=name;
 profileData={bio:$("#profileBio").value.trim(),location:$("#profileLocation").value.trim(),birthday:$("#profileBirthday").value,interests:$("#profileInterests").value.trim()};
 try{localStorage.setItem(userIdKey,userId);localStorage.setItem(profileKey,JSON.stringify(profileData));renderUserId();alert("个人资料已保存 ♡");backToTab("me");}
 catch(e){alert("保存失败，可能是设备存储空间不足。");}
});
function saveSocial(){
 try{localStorage.setItem(momentsKey,JSON.stringify(moments));localStorage.setItem(walletKey,JSON.stringify(wallet));return true}
 catch(e){alert("设备存储空间可能不足，请删减图片后再试。");return false}
}
function showSocialPage(name){
 document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
 const page=$("#"+name+"Page");if(page)page.classList.add("active");
 $(".tabbar").style.display="none";
}
function backToTab(name){
 document.querySelectorAll(".page").forEach(p=>p.classList.remove("active"));
 $("#"+name+"Page").classList.add("active");
 $(".tabbar").style.display="flex";
 document.querySelectorAll(".tab").forEach(t=>t.classList.toggle("active",t.dataset.page===name));
}
function momentTime(ts){
 const d=new Date(ts);return d.toLocaleString("zh-CN",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit"});
}
function renderMoments(){
 const feed=$("#momentFeed");if(!feed)return;
 const visible=moments.filter(m=>m.visibility!=="private"||m.owner==="me");
 if(!visible.length){feed.innerHTML='<div class="empty-state">这里还很安静，发布第一条动态吧 ♡</div>';return;}
 feed.innerHTML=visible.slice().reverse().map(m=>'<article class="moment-card" data-moment="'+escapeHTML(m.id)+'"><div class="moment-user"><div class="avatar">'+avatarContent()+'</div><div><b>我的小世界</b><small>'+momentTime(m.at)+'</small></div><span>'+(m.visibility==="private"?"仅自己可见":"好友可见")+'</span></div><p class="moment-content">'+escapeHTML(m.text||"")+'</p>'+(m.image?'<img class="moment-image" src="'+m.image+'" alt="朋友圈图片">':"")+'<div class="moment-actions"><button data-like="'+escapeHTML(m.id)+'">♡ '+(m.likes||0)+' 赞</button><button data-comment="'+escapeHTML(m.id)+'">评论 '+((m.comments||[]).length)+'</button><button data-delete="'+escapeHTML(m.id)+'">删除</button></div>'+((m.comments||[]).length?'<div class="moment-comments">'+m.comments.map(c=>'<p><b>'+escapeHTML(c.name)+':</b> '+escapeHTML(c.text)+'</p>').join("")+'</div>':"")+'</article>').join("");
}
function renderWallet(){
 if(!$("#walletBalance"))return;
 $("#walletBalance").textContent=(Number(wallet.balance)||0).toFixed(2);
 const list=$("#ledgerList");
 if(!wallet.ledger.length){list.innerHTML='<div class="empty-state">还没有账单记录</div>';return;}
 list.innerHTML=wallet.ledger.slice().reverse().map(t=>'<div class="ledger-item"><div><b>'+escapeHTML(t.title)+'</b><small>'+momentTime(t.at)+'</small></div><strong class="'+(t.amount>=0?"income":"")+'">'+(t.amount>=0?"+":"−")+'¥ '+Math.abs(t.amount).toFixed(2)+'</strong></div>').join("");
}
document.addEventListener("click",e=>{
 const entry=e.target.closest("[data-open]");if(!entry)return;
 const type=entry.dataset.open;
 if(type!=="moments"&&type!=="ownMoments")return;
 $("#momentsPage .subpage-head b").textContent=type==="ownMoments"?"我的朋友圈":"朋友圈";
 $("#momentsPage [data-back]").dataset.back=type==="ownMoments"?"me":"discover";
 showSocialPage("moments");renderMoments();
});
document.querySelectorAll('[data-open="wallet"]').forEach(el=>el.addEventListener("click",()=>{showSocialPage("wallet");renderWallet()}));
document.querySelectorAll("[data-back]").forEach(el=>el.addEventListener("click",()=>backToTab(el.dataset.back)));
renderMyAvatar();
renderUserId();
const editUserIdButton=$("#profileInfo");
const editUserId=()=>{
 const next=prompt("设置你喜欢的名字，可使用任意语言、符号和格式：",userId);
 if(next===null)return;
 if(next.length===0){alert("名字不能为空；如果想更换，直接输入新的内容即可。");return;}
 userId=next;try{localStorage.setItem(userIdKey,userId);renderUserId();alert("名字已更新 ♡")}catch{alert("保存失败，内容可能超过设备可用存储空间。")}
};
if(editUserIdButton){editUserIdButton.addEventListener("click",editUserId);editUserIdButton.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();editUserId()}})}
const avatarButton=$("#myAvatar"),avatarInput=$("#avatarUpload");
if(avatarButton&&avatarInput){
 const chooseAvatar=()=>avatarInput.click();
 avatarButton.addEventListener("click",chooseAvatar);
 avatarButton.addEventListener("keydown",e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();chooseAvatar()}});
 avatarInput.addEventListener("change",e=>{
  const file=e.target.files&&e.target.files[0];if(!file)return;
  if(!file.type.startsWith("image/")){alert("请选择图片文件。");return;}
  if(file.size>8*1024*1024){alert("图片请控制在 8MB 以内。");avatarInput.value="";return;}
  const reader=new FileReader();
  reader.onload=()=>{const image=new Image();image.onload=()=>{
   const canvas=document.createElement("canvas"),size=320;canvas.width=size;canvas.height=size;
   const scale=Math.max(size/image.width,size/image.height),w=image.width*scale,h=image.height*scale;
   const ctx=canvas.getContext("2d");ctx.drawImage(image,(size-w)/2,(size-h)/2,w,h);
   const data=canvas.toDataURL("image/jpeg",0.82);
   try{localStorage.setItem(avatarKey,data);userAvatar=data;renderMyAvatar();renderMoments();}
   catch(err){alert("头像保存失败，可能是设备空间不足。");}
  };image.onerror=()=>alert("这张图片暂时无法读取，请换一张试试。");image.src=reader.result;};
  reader.readAsDataURL(file);
 });
}
$("#momentImage").addEventListener("change",e=>{
 const file=e.target.files&&e.target.files[0];if(!file)return;
 if(file.size>2*1024*1024){alert("图片请控制在 2MB 以内。");e.target.value="";return;}
 const reader=new FileReader();reader.onload=()=>{selectedMomentImage=reader.result;$("#imageHint").textContent="已选择图片 ♡"};reader.readAsDataURL(file);
});
$("#publishMoment").addEventListener("click",()=>{
 const text=$("#momentText").value.trim();
 if(!text&&!selectedMomentImage){alert("先写点内容或添加一张图片吧。");return;}
 moments.push({id:"m-"+Date.now(),owner:"me",text,image:selectedMomentImage,visibility:$("#momentVisibility").value,likes:0,comments:[],at:Date.now()});
 if(!saveSocial())return;
 $("#momentText").value="";$("#momentImage").value="";$("#momentVisibility").value="friends";selectedMomentImage="";$("#imageHint").textContent="最多添加一张图片";renderMoments();
});
$("#momentFeed").addEventListener("click",e=>{
 const like=e.target.closest("[data-like]"),comment=e.target.closest("[data-comment]"),del=e.target.closest("[data-delete]");
 if(like){const m=moments.find(x=>x.id===like.dataset.like);if(m){m.likes=(m.likes||0)+1;saveSocial();renderMoments()}}
 if(comment){const m=moments.find(x=>x.id===comment.dataset.comment);if(m){const value=prompt("写下你的评论：");if(value&&value.trim()){m.comments=m.comments||[];m.comments.push({name:"我",text:value.trim().slice(0,300)});saveSocial();renderMoments()}}}
 if(del&&confirm("确定删除这条动态吗？")){moments=moments.filter(x=>x.id!==del.dataset.delete);saveSocial();renderMoments()}
});
$("#topupBtn").addEventListener("click",()=>{
 const value=prompt("输入新的虚拟余额（数字即可）：",String(wallet.balance));
 if(value===null)return;const n=Number(value);
 if(!Number.isFinite(n)||n<0||n>100000000){alert("请输入 0 到 100,000,000 之间的数字。");return;}
 const delta=Number((n-wallet.balance).toFixed(2));wallet.balance=n;
 wallet.ledger.push({title:"调整虚拟余额",amount:delta,at:Date.now()});saveSocial();renderWallet();
});
$("#transferBtn").addEventListener("click",()=>{
 if(!friends.length){alert("先添加一位好友吧。");return;}
 const names=friends.map((f,i)=>(i+1)+". "+f.name).join("\n");
 const choice=prompt("选择转账好友，输入前面的数字：\n"+names);
 if(choice===null)return;const friend=friends[Number(choice)-1];
 if(!friend){alert("没有找到这位好友。");return;}
 const raw=prompt("转账给 "+friend.name+" 多少虚拟余额？");
 if(raw===null)return;const amount=Number(raw);
 if(!Number.isFinite(amount)||amount<=0||amount>1000000){alert("请输入大于 0 且不超过 1,000,000 的金额。");return;}
 if(amount>wallet.balance){alert("余额不足，先调整虚拟余额吧。");return;}
 if(!confirm("确认向 "+friend.name+" 转账 ¥"+amount.toFixed(2)+" 吗？"))return;
 wallet.balance=Number((wallet.balance-amount).toFixed(2));
 wallet.accounts[friend.id]=Number(((wallet.accounts[friend.id]||0)+amount).toFixed(2));
 wallet.ledger.push({title:"转给 "+friend.name,amount:-amount,at:Date.now(),friendId:friend.id});
 saveSocial();renderWallet();alert("虚拟转账成功 ♡");
});
