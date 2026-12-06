// SPDX-License-Identifier: GPL-3.0-or-later
import { tx } from "@core/i18n";
import { awaitStorage,createMMKVBackend,createStorage,wrapSync,useProxy } from "@core/vendetta/storage";
import { Button,Stack,Text } from "@metro/common/components";
import { after } from "@lib/api/patcher";
import { getStore } from "../common";
import { currentChannelId,getChannel,toastError,command } from "../hooks";
import { definePlugin } from "../api";
import { choose,prompt,showText } from "../ui/dialogs";
import LogList from "../ui/LogList";
import { LocalOverrides } from "../../nebullacord/overrides";
import { Simulation } from "../../nebullacord/simulation";
const storage=wrapSync(createStorage<{json:string}>(createMMKVBackend("NEBULLACORD_LOCAL",{json:"{}"})));
const overridesStorage=wrapSync(createStorage<{json:string}>(createMMKVBackend("NEBULLACORD_OVERRIDES",{json:""})));
const overrides=new LocalOverrides({read:async()=>overridesStorage.json,write:async value=>{overridesStorage.json=value;}});
const sim=new Simulation({read:async()=>storage.json,write:async value=>{storage.json=value;}});
function serverMenu(id:string){
 const entry=sim.list().find(x=>x.id===id);if(!entry)return;
 choose(entry.value.server.name,[
 {label:"Edit server JSON",value:"edit"},{label:"Export JSON",value:"export"},{label:"Generate bots",value:"bots"},{label:"Create bot manually",value:"manual"},{label:"Channels",value:"channels"},{label:"Add channel",value:"addChannel"},{label:"Manage bots",value:"manageBots"},{label:"Delete local server",value:"delete",danger:true}
 ],action=>{
 if(action==="edit")prompt({title:"Edit server JSON",initial:sim.export(id),multiline:true,onSubmit:raw=>sim.import(id,raw)});
 if(action==="export")showText("Server JSON",sim.export(id));
 if(action==="bots")prompt({title:"Number of bots (1–500)",keyboardType:"numeric",onSubmit:async n=>{await sim.addBots(id,Number(n));}});
 if(action==="manual")prompt({title:"Bot profile JSON",multiline:true,initial:JSON.stringify({name:"Alex",avatarUrl:"",personality:"friendly",language:"uk",status:"online",lines:["Привіт!"]},null,2),onSubmit:async raw=>{const {name,...options}=JSON.parse(raw);await sim.addBot(id,name,options);}});
 if(action==="addChannel")prompt({title:"Channel name",onSubmit:name=>sim.addChannel(id,{id:"local-channel-"+Date.now(),name,type:"text"})});
 if(action==="manageBots")choose("Bots",(entry.value.bots??[]).map(b=>({label:b.name,subLabel:b.status,value:b.id})),botId=>choose("Bot actions",[{label:"✎ Edit profile",value:"edit"},{label:"Delete bot",value:"delete",danger:true}],action=>{if(action==="delete")void sim.removeBot(id,botId).catch(toastError);if(action==="edit"){const bot=sim.list().find(x=>x.id===id)?.value.bots?.find(b=>b.id===botId);prompt({title:"Edit bot profile",multiline:true,initial:JSON.stringify(bot,null,2),onSubmit:raw=>sim.editBot(id,botId,JSON.parse(raw))});}}));
 if(action==="channels")choose("Local channels",entry.value.channels.filter(c=>c.type==="text"||c.type==="thread").map(c=>({label:c.name,value:c.id})),channelId=>choose("Local chat",[{label:"Start simulation",value:"start"},{label:"Stop simulation",value:"stop"},{label:"View messages",value:"view"},{label:"✎ Edit channel",value:"rename"},{label:"✎ Edit messages",value:"editMessages"}],a=>{if(a==="rename")prompt({title:"Channel name",initial:entry.value.channels.find(c=>c.id===channelId)?.name??"",onSubmit:name=>sim.renameChannel(id,channelId,name)});if(a==="editMessages"){const messages=(sim.list().find(x=>x.id===id)?.value.messages??[]).filter((m:any)=>m.channelId===channelId&&typeof m.id==="string").slice(-100) as any[];choose("Messages",messages.map(m=>({label:m.author+": "+m.text,value:m.id})),mid=>choose("Message actions",[{label:"✎ Edit",value:"edit"},{label:"Delete",value:"delete",danger:true}],act=>{if(act==="delete")void sim.deleteMessage(id,mid).catch(toastError);if(act==="edit")prompt({title:"Edit message",initial:messages.find(m=>m.id===mid)?.text??"",multiline:true,onSubmit:content=>sim.editMessage(id,mid,content)});}));}if(a==="start")sim.startConversation(id,channelId);if(a==="stop")sim.stopConversation(id,channelId);if(a==="view"){const messages=sim.list().find(x=>x.id===id)?.value.messages??[];showText("Simulated messages",messages.filter((m:any)=>m.channelId===channelId).slice(-100).map((m:any)=>m.author+": "+m.text).join("\n"));}}));
 if(action==="delete")prompt({title:"Type DELETE to confirm",onSubmit:async value=>{if(value!=="DELETE")throw Error("Confirmation required");sim.stopAll();await sim.remove(id);}});
 });
}
function Workspace(){useProxy(storage);return <Stack spacing={12}>
 <Text variant="text-md/medium">NebullaCord · Local simulation</Text>
 <Button text="Create local server" variant="primary" onPress={()=>prompt({title:"Server name",onSubmit:async name=>{await sim.create(name);}})}/>
 <Button text="Import server JSON" variant="secondary" onPress={()=>prompt({title:"Paste server JSON",multiline:true,onSubmit:raw=>sim.import("local-"+Date.now(),raw)})}/>
 <Button text="Edit existing server locally" variant="secondary" onPress={()=>prompt({title:"Discord server ID",keyboardType:"numeric",onSubmit:id=>{if(!/^\d+$/.test(id))throw Error("Invalid server ID");prompt({title:"Local server overrides",multiline:true,initial:JSON.stringify(overrides.guild(id),null,2),onSubmit:raw=>{const data=JSON.parse(raw);return overrides.setGuild(id,data.server??data.guild??data);}});}})}/>
 <Button text="Edit current Discord channel" variant="secondary" onPress={()=>{const c=getChannel(currentChannelId());if(!c?.guild_id){toastError("Open a server channel first");return;}prompt({title:"Local channel name",initial:overrides.channel(c.guild_id,c.id).name??c.name,onSubmit:name=>overrides.setChannel(c.guild_id,c.id,{name})});}}/>
 <Button text="Edit current Discord server" variant="secondary" onPress={()=>{const c=getChannel(currentChannelId());if(!c?.guild_id){toastError("Open a server channel first");return;}const g=getStore("GuildStore")?.getGuild?.(c.guild_id);prompt({title:"Local server JSON",multiline:true,initial:JSON.stringify({name:g?.name,...overrides.guild(c.guild_id)},null,2),onSubmit:raw=>overrides.setGuild(c.guild_id,JSON.parse(raw))});}}/>
 <Button text="Reset current server overrides" variant="secondary" onPress={()=>{const c=getChannel(currentChannelId());if(c?.guild_id)prompt({title:"Type RESET to confirm",onSubmit:async v=>{if(v!=="RESET")throw Error("Confirmation required");await overrides.resetGuild(c.guild_id);}});}}/>
 <LogList title="Local servers" empty="No local servers" entries={sim.list().map(({id,value})=>({key:id,label:value.server.name,subLabel:value.channels.length+" channels · "+(value.bots?.length??0)+" bots",onPress:()=>serverMenu(id)}))}/>
 </Stack>;}
export default definePlugin({id:"nebullacord",name:"NebullaCord",description:tx("Local server simulation"),tags:["Servers","Fun"],enabledByDefault:true,SettingsComponent:Workspace,async start({cleanup}){await awaitStorage(storage);await sim.load();await awaitStorage(overridesStorage);await overrides.load();
 const patch=(storeName:string,key:string,fn:(args:any[],result:any)=>any)=>{const store=getStore(storeName);if(typeof store?.[key]==="function")cleanup(after(key,store,fn));};
 const overlay=(value:any,edit:object)=>value&&Object.keys(edit).length?Object.assign(Object.create(Object.getPrototypeOf(value)),value,edit):value;
 const guild=(value:any)=>value?.id?overlay(value,overrides.guild(value.id)):value;
 patch("GuildStore","getGuild",(_,result)=>guild(result));
 patch("GuildStore","getGuilds",(_,result)=>result&&Object.fromEntries(Object.entries(result).map(([id,value])=>[id,guild(value)])));
 patch("GuildMemberCountStore","getMemberCount",(args,result)=>overrides.guild(args[0]).memberCount??result);
 patch("GuildMemberCountStore","getOnlineCount",(args,result)=>overrides.guild(args[0]).onlineCount??result);
 patch("ChannelStore","getChannel",(_,result)=>result?.guild_id?overlay(result,overrides.channel(result.guild_id,result.id)):result);
 cleanup(command({name:"localedit",description:tx("Edit server or channel locally"),run:(_,ctx)=>{
 const c=getChannel(ctx.channel.id);if(!c?.guild_id){toastError("Open a server channel first");return;}
 choose("NebullaCord",[{label:"✎ Edit server",value:"server"},{label:"✎ Edit channel",value:"channel"},{label:"Reset channel",value:"reset"},{label:"Import server JSON",value:"import"}],action=>{
 if(action==="server"||action==="import")prompt({title:"Local server JSON",multiline:true,initial:action==="server"?JSON.stringify({name:getStore("GuildStore")?.getGuild?.(c.guild_id)?.name,...overrides.guild(c.guild_id)},null,2):"",onSubmit:raw=>{const data=JSON.parse(raw);return overrides.setGuild(c.guild_id,data.server??data.guild??data);}});
 if(action==="channel")prompt({title:"Local channel name",initial:c.name,onSubmit:name=>overrides.setChannel(c.guild_id,c.id,{name})});
 if(action==="reset")void overrides.resetChannel(c.guild_id,c.id).catch(toastError);
 });
 }}));
 cleanup(()=>sim.stopAll());}});
