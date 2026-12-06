// SPDX-License-Identifier: GPL-3.0-or-later
import type { LocalStorage } from "./simulation";
export type GuildOverride = {name?:string;iconUrl?:string;bannerUrl?:string;memberCount?:number;onlineCount?:number;premiumSubscriberCount?:number;description?:string};
export type ChannelOverride = {name?:string;topic?:string;messageCount?:number};
type State = {enabled:boolean;guilds:Record<string,GuildOverride>;channels:Record<string,Record<string,ChannelOverride>>};
export class LocalOverrides {
 private state:State={enabled:true,guilds:{},channels:{}};
 private queue:Promise<void>=Promise.resolve();
 constructor(private storage:LocalStorage){}
 async load(){const raw=await this.storage.read();if(raw){const data=JSON.parse(raw);this.state={enabled:data.enabled!==false,guilds:data.guilds??{},channels:data.channels??{}};}}
 private update(fn:(s:State)=>void){const task=this.queue.then(async()=>{const next=JSON.parse(JSON.stringify(this.state)) as State;fn(next);await this.storage.write(JSON.stringify(next));this.state=next;});this.queue=task.catch(()=>{});return task;}
 private check(id:string){if(!/^\d{1,22}$/.test(id))throw Error("Invalid Discord ID");}
 setEnabled(enabled:boolean){return this.update(s=>{s.enabled=enabled;});}
 setGuild(id:string,patch:GuildOverride){this.check(id);return this.update(s=>{s.guilds[id]={...s.guilds[id],...patch};});}
 setChannel(guildId:string,id:string,patch:ChannelOverride){this.check(guildId);this.check(id);return this.update(s=>{s.channels[guildId]??={};s.channels[guildId][id]={...s.channels[guildId][id],...patch};});}
 guild(id:string){return this.state.enabled?{...this.state.guilds[id]}:{};}
 channel(guildId:string,id:string){return this.state.enabled?{...this.state.channels[guildId]?.[id]}:{};}
 resetGuild(id:string){return this.update(s=>{delete s.guilds[id];delete s.channels[id];});}
 resetChannel(guildId:string,id:string){return this.update(s=>{delete s.channels[guildId]?.[id];});}
 resetAll(){return this.update(s=>{s.guilds={};s.channels={};});}
}
