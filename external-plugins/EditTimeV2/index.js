(() => {
function Settings() {
 const {React,ReactNative}=vendetta.metro.common;
 const {View,Text,TextInput,Button,ScrollView}=ReactNative;
 const [channel,C]=React.useState("");
 const [message,M]=React.useState("");
 const [time,T]=React.useState("00:01");
 const [saved,S]=React.useState(null);
 const valid=/^(?:[01]\d|2[0-3]):[0-5]\d$/.test(time);
 const field=(placeholder,value,onChangeText)=>React.createElement(TextInput,{placeholder,placeholderTextColor:"#aaa",value,onChangeText,style:{color:"#fff",backgroundColor:"#292b30",padding:12,borderRadius:8}});
 return React.createElement(ScrollView,{contentContainerStyle:{padding:16,gap:12}},
 React.createElement(Text,{style:{color:"#aaa"}},"Local test preview"),
 field("Channel ID",channel,C),
 field("Message ID",message,M),
 field("Time (HH:mm)",time,T),
 React.createElement(Button,{title:"Preview",disabled:!valid||!channel.trim()||!message.trim(),onPress:()=>{const store=vendetta.metro.findByStoreName("MessageStore");const msg=store?.getMessage?.(channel.trim(),message.trim());S(msg?{content:msg.content||"",time}:null);}}),
 saved?React.createElement(Text,{style:{color:"#fff",fontSize:18}},saved.content+" — "+saved.time):React.createElement(Text,{style:{color:"#aaa"}},"Select a cached message by its IDs."),
 React.createElement(Button,{title:"Reset",onPress:()=>S(null)}));
}
return {onLoad(){},onUnload(){},settings:Settings};
})()
