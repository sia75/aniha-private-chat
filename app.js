(() => {
  const $ = (id) => document.getElementById(id);
  const config = window.ANIHA_CONFIG || {};
  const configured = config.SUPABASE_URL && !config.SUPABASE_URL.includes("YOUR_") &&
                     config.SUPABASE_ANON_KEY && !config.SUPABASE_ANON_KEY.includes("YOUR_");
  let client, channel, typingTimer, typingClearTimer, replyTo = null, messages = [];
  const loginView=$("loginView"), chatView=$("chatView"), messageBox=$("messages");
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const toast = (s) => { const t=$("toast"); t.textContent=s; t.classList.add("show"); setTimeout(()=>t.classList.remove("show"),2200); };
  const userName = () => $("displayName").value;
  const time = (d) => new Date(d).toLocaleTimeString([], {hour:"2-digit",minute:"2-digit"});
  const scrollBottom = () => { messageBox.scrollTop=messageBox.scrollHeight; };

  if (!configured || !window.supabase) {
    $("loginError").textContent = "Setup needed: add your Supabase URL and anon key in config.js first.";
    $("secretCode").disabled = true;
    $("loginForm").querySelector("button").disabled = true;
    return;
  }
  client = window.supabase.createClient(config.SUPABASE_URL, config.SUPABASE_ANON_KEY);

  $("loginForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const code=$("secretCode").value.trim();
    if (!code) return;
    $("loginError").textContent="Checking your private code…";
    const {error}=await client.auth.signInWithPassword({email:config.SHARED_LOGIN_EMAIL,password:code});
    if(error){$("loginError").textContent="That code didn't work. Please try again.";return;}
    $("loginError").textContent="";
    sessionStorage.setItem("aniha_name",userName());
    showChat();
  });

  async function showChat(){
    loginView.classList.add("hidden");chatView.classList.remove("hidden");
    const saved=sessionStorage.getItem("aniha_name");
    if(saved==="Anik"||saved==="Maliha") $("displayName").value=saved;
    await loadMessages(); await startRealtime();
  }
  async function lockChat(){
    if(channel){await client.removeChannel(channel);channel=null;}
    await client.auth.signOut();
    chatView.classList.add("hidden");loginView.classList.remove("hidden");
    $("secretCode").value="";
  }
  $("logoutBtn").addEventListener("click",lockChat);
  $("displayName").addEventListener("change",()=>{sessionStorage.setItem("aniha_name",userName());toast("You're chatting as "+userName());});

  async function loadMessages(){
    const {data,error}=await client.from("messages").select("*").order("created_at",{ascending:true}).limit(500);
    if(error){toast("Couldn't load chat history.");console.error(error);return;}
    messages=data||[];renderMessages();
  }
  function renderMessages(){
    if(!messages.length){messageBox.innerHTML='<div id="emptyState" class="empty-state"><div>♡</div><h3>Your story starts here</h3><p>Send the first message.</p></div>';return;}
    messageBox.innerHTML=messages.map(m=>{
      const mine=m.sender_name===userName();
      const quoted=m.reply_to?messages.find(x=>x.id===m.reply_to):null;
      return `<article class="message ${mine?'mine':''}" data-id="${m.id}">
        <div class="msg-meta"><b>${esc(m.sender_name)}</b><span>${time(m.created_at)}</span>${m.seen_at?'· Seen':''}</div>
        <div class="bubble">${quoted?`<div class="reply-quote">${esc(quoted.sender_name)}: ${esc(quoted.body.slice(0,100))}</div>`:''}${esc(m.body)}</div>
        <div class="message-actions"><button data-action="reply" data-id="${m.id}">Reply</button><button data-action="react" data-id="${m.id}">❤️</button>${mine?`<button data-action="delete" data-id="${m.id}">Delete</button>`:''}</div>
        ${m.reaction?`<div class="reactions">${esc(m.reaction)}</div>`:''}
      </article>`;
    }).join("");
    scrollBottom();
  }
  $("messageForm").addEventListener("submit",async e=>{
    e.preventDefault();const body=$("messageInput").value.trim();if(!body)return;
    const {data:{user}}=await client.auth.getUser();
    const payload={body,sender_name:userName(),user_id:user.id,reply_to:replyTo?.id||null};
    const {error}=await client.from("messages").insert(payload);
    if(error){toast("Message couldn't be sent.");console.error(error);return;}
    $("messageInput").value="";$("messageInput").style.height="auto";clearReply();sendTyping(false);
  });
  $("messageInput").addEventListener("input",()=>{
    const el=$("messageInput");el.style.height="auto";el.style.height=Math.min(el.scrollHeight,110)+"px";
    sendTyping(true);clearTimeout(typingTimer);typingTimer=setTimeout(()=>sendTyping(false),1600);
  });
  function clearReply(){replyTo=null;$("replyPreview").classList.add("hidden");$("replyPreview").innerHTML="";}
  function setReply(id){replyTo=messages.find(m=>m.id===id);if(!replyTo)return;
    $("replyPreview").innerHTML=`Replying to <b>${esc(replyTo.sender_name)}</b>: ${esc(replyTo.body.slice(0,90))}<button type="button" id="cancelReply">×</button>`;
    $("replyPreview").classList.remove("hidden");$("cancelReply").onclick=clearReply;$("messageInput").focus();}
  messageBox.addEventListener("click",async e=>{
    const b=e.target.closest("button[data-action]");if(!b)return;
    const id=b.dataset.id,action=b.dataset.action;
    if(action==="reply")setReply(id);
    if(action==="react"){const m=messages.find(x=>x.id===id);const {error}=await client.from("messages").update({reaction:m?.reaction==="❤️"?"": "❤️"}).eq("id",id);if(error)toast("Couldn't react.");}
    if(action==="delete"){if(!confirm("Delete this message for both of you?"))return;const {error}=await client.from("messages").delete().eq("id",id);if(error)toast("Couldn't delete message.");}
  });
  $("emojiBtn").addEventListener("click",()=>{$("messageInput").value+=" ❤️";$("messageInput").focus();});

  async function sendTyping(isTyping){
    if(!channel)return;
    await channel.track({name:userName(),typing:isTyping,online:true,last_seen:new Date().toISOString()});
  }
  async function startRealtime(){
    const {data:{user}}=await client.auth.getUser();
    const presenceKey = user.id + ":" + (sessionStorage.getItem("aniha_presence_id") || (() => {
      const id = crypto.randomUUID(); sessionStorage.setItem("aniha_presence_id", id); return id;
    })());
    channel=client.channel("aniha-private-room",{config:{presence:{key:presenceKey}}});
    channel.on("postgres_changes",{event:"*",schema:"public",table:"messages"},payload=>{
      if(payload.eventType==="INSERT"){
        if(!messages.some(m=>m.id===payload.new.id))messages.push(payload.new);
        renderMessages();
        if(payload.new.sender_name!==userName()) markSeen(payload.new.id);
      }else if(payload.eventType==="UPDATE"){
        messages=messages.map(m=>m.id===payload.new.id?payload.new:m);renderMessages();
      }else if(payload.eventType==="DELETE"){
        messages=messages.filter(m=>m.id!==payload.old.id);renderMessages();
      }
    }).on("presence",{event:"sync"},()=>{
      const state=channel.presenceState();const others=Object.values(state).flat().filter(p=>p.name!==userName());
      $("presenceText").innerHTML=others.length?'<i></i> Maliha / Anik is online':'<i></i> Private space';
      const typing=others.find(p=>p.typing);$("typingText").textContent=typing?`${typing.name} is typing…`:"";
    }).subscribe(async status=>{if(status==="SUBSCRIBED")await sendTyping(false);});
    // Mark the latest incoming messages as seen when opening the room.
    const incoming=messages.filter(m=>m.sender_name!==userName()&&!m.seen_at);
    for(const m of incoming) await markSeen(m.id);
  }
  async function markSeen(id){
    const {data:{user}}=await client.auth.getUser();
    await client.from("messages").update({seen_at:new Date().toISOString()}).eq("id",id).is("seen_at",null);
  }
  $("themeBtn").addEventListener("click",()=>{document.body.classList.toggle("dark");localStorage.setItem("aniha_dark",document.body.classList.contains("dark")?"1":"0");});
  if(localStorage.getItem("aniha_dark")==="1")document.body.classList.add("dark");
  client.auth.getSession().then(({data})=>{if(data.session)showChat();});
})(); 
