(() => {
let unpatch, unheader;
let headerMarked=false;
let selected=null;
function redraw(target){
 if(!target)return;
 try{vendetta.metro.common.FluxDispatcher.dispatch({type:"MESSAGE_UPDATE",message:{id:target.id,channel_id:target.channel}});}catch(e){vendetta.logger.warn(e);}
}
function Settings(){
const {React,ReactNative}=vendetta.metro.common;
const {View,Text,TextInput,TouchableOpacity,ScrollView}=ReactNative;
const e=React.createElement;
const [channel,C]=React.useState(null),[message,M]=React.useState(null),[time,T]=React.useState("00:01"),[query,Q]=React.useState("");
const store=n=>vendetta.metro.findByStoreName(n);
const flatten=(x,d=0)=>d>5?[]:Array.isArray(x)?x.flatMap(y=>flatten(y,d+1)):x&&typeof x==="object"?(x.id?[x]:Object.values(x).flatMap(y=>flatten(y,d+1))):[];
let channels=[];try{const cs=store("ChannelStore");channels=flatten(cs?.getMutableGuildChannels?.()||cs?.getChannels?.()||{}).concat(flatten(cs?.getPrivateChannels?.()||{}));const id=store("SelectedChannelStore")?.getChannelId?.();if(id){const ch=cs?.getChannel?.(id);if(ch)channels.unshift(ch);}}catch{}
channels=[...new Map(channels.filter(x=>x.id).map(x=>[x.id,x])).values()];
let messages=[];if(channel)try{const list=store("MessageStore")?.getMessages?.(channel.id);messages=Array.isArray(list)?list:list?.toArray?.()||list?._array||[];}catch{}
const label=x=>x.name||x.rawRecipients?.map(y=>y.username).join(", ")||"Direct message";
const txt=s=>e(Text,{style:{color:"#fff"}},s);
const row=(key,title,fn)=>e(TouchableOpacity,{key,onPress:fn,style:{padding:14,backgroundColor:"#292b30",borderRadius:8}},txt(title));
const field=(placeholder,value,onChangeText)=>e(TextInput,{placeholder,placeholderTextColor:"#aaa",value,onChangeText,style:{color:"#fff",backgroundColor:"#292b30",padding:12,borderRadius:8}});
let body;
if(!channel) body=[field("Search chats",query,Q),...channels.filter(x=>label(x).toLowerCase().includes(query.toLowerCase())).slice(0,100).map(x=>row(x.id,label(x),()=>{C(x);Q("");})),!channels.length&&txt("Open a chat first to load it.")];
else if(!message) body=[row("back","Change chat: "+label(channel),()=>{C(null);M(null);}),...messages.slice(-100).reverse().map(x=>row(x.id,(x.author?.username||"")+" — "+(x.content||"[Attachment]"),()=>M(x))),!messages.length&&txt("Open this chat to load messages.")];
else body=[row("apply","Apply marked preview in chat",()=>{if(!/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time))return;const old=selected;headerMarked=false;selected={id:message.id,channel:channel.id,time};redraw(old);redraw(selected);vendetta.ui.toasts.showToast("Test preview applied; reopen chat");}),row("reset","Restore original time",()=>{const old=selected;selected=null;redraw(old);}),row("backmsg","Choose another message",()=>M(null)),field("Time (HH:mm)",time,T),txt((message.content||"[Attachment]")+" — "+(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)?time:"Invalid time"))];
return e(ScrollView,{contentContainerStyle:{padding:16,gap:10}},txt("Local test preview"),...body);
}
return {onLoad(){
 const React=vendetta.metro.common.React;
 const RN=vendetta.metro.common.ReactNative;
 const header=vendetta.metro.findByName("ChannelHeader",false);
 if(header&&typeof header.default==="function"){
 unheader=vendetta.patcher.after("default",header,(args,result)=>{
 const id=vendetta.metro.findByStoreName("SelectedChannelStore")?.getChannelId?.();
 if(!selected||id!==selected.channel){headerMarked=false;return result;}
 headerMarked=true;
 return React.createElement(RN.View,null,result,React.createElement(RN.Text,{style:{color:"#ffcf70",textAlign:"center",fontSize:12}},"TEST MODE — local timestamp preview"));
 });
 }
 const R=vendetta.metro.findByName("RowManager");
 if(!R?.prototype?.generate)throw new Error("RowManager unavailable");
 unpatch=vendetta.patcher.after("generate",R.prototype,(args,row)=>{
 const msg=args?.[0]?.message;
 if(selected&&msg?.id===selected.id&&row?.type===1&&row.message&&typeof row.message.timestamp==="string"){
 row.message.timestamp=selected.time+(headerMarked?"":" [TEST]");
 row.changeType=2;
 }
 return row;
 });
},onUnload(){const old=selected;selected=null;unpatch?.();unheader?.();headerMarked=false;redraw(old);},settings:Settings};
})()
