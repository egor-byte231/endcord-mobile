(() => {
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
else body=[row("backmsg","Choose another message",()=>M(null)),field("Time (HH:mm)",time,T),txt((message.content||"[Attachment]")+" — "+(/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time)?time:"Invalid time"))];
return e(ScrollView,{contentContainerStyle:{padding:16,gap:10}},txt("Local test preview"),...body);
}
return {onLoad(){},onUnload(){},settings:Settings};
})()
