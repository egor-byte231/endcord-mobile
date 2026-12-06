// SPDX-License-Identifier: GPL-3.0-or-later
import {generateBots,manualBot,BotConversation,type BotProfile,type BotMessage} from "./bots";
export type Channel = {id:string;name:string;type:"text"|"voice"|"category"|"thread";parent?:string;messageCount?:number};
export type Server = {server:{name:string;memberCount:number;onlineCount:number;iconUrl?:string;bannerUrl?:string};channels:Channel[];members?:unknown[];roles?:unknown[];messages?:unknown[];bots?:BotProfile[]};
export interface LocalStorage {read():Promise<string|null>;write(value:string):Promise<void>}
export class Simulation {
 private conversations=new Map<string,BotConversation>();
 private queue:Promise<void>=Promise.resolve();
 private servers:Record<string,Server>={};
 constructor(private storage:LocalStorage){}
 async load(){const raw=await this.storage.read();if(raw)this.servers=JSON.parse(raw);}
 list(){return Object.entries(this.servers).map(([id,value])=>({id,value:JSON.parse(JSON.stringify(value)) as Server}));}
 private async persist(id:string,raw:string){const d=normalizeServerCode(raw);if(!id.startsWith("local-")||!d.server||typeof d.server.name!=="string"||!Array.isArray(d.channels))throw Error("Invalid local server");if(!Number.isSafeInteger(d.server.memberCount)||!Number.isSafeInteger(d.server.onlineCount)||d.server.onlineCount<0||d.server.memberCount<d.server.onlineCount)throw Error("Invalid counts");const ids=new Set<string>();for(const c of d.channels){if(typeof c.id!=="string"||typeof c.name!=="string"||ids.has(c.id)||!["text","voice","category","thread"].includes(c.type))throw Error("Invalid channel");ids.add(c.id)}for(const c of d.channels)if(c.parent&&!ids.has(c.parent))throw Error("Invalid parent");const next={...this.servers,[id]:d};await this.storage.write(JSON.stringify(next));this.servers=next;}
 import(id:string,raw:string){const task=this.queue.then(()=>this.persist(id,raw));this.queue=task.catch(()=>{});return task;}
 edit(id:string,change:(server:Server)=>void){const task=this.queue.then(async()=>{const current=this.servers[id];if(!current)throw Error("Unknown local server");const copy=JSON.parse(JSON.stringify(current)) as Server;change(copy);await this.persist(id,JSON.stringify(copy));});this.queue=task.catch(()=>{});return task;}
 async addBots(id:string,count:number,language="uk"){const bots=generateBots(count,language);await this.edit(id,d=>{if((d.bots?.length??0)+count>500)throw Error("Maximum 500 bots");d.bots=[...(d.bots??[]),...bots];});return bots;}
 async addBot(id:string,name:string,options:Partial<Omit<BotProfile,"id"|"name">>={}){const bot=manualBot(name,options);await this.edit(id,d=>{if((d.bots?.length??0)>=500)throw Error("Maximum 500 bots");d.bots=[...(d.bots??[]),bot];});return bot;}
 async removeBot(id:string,botId:string){await this.edit(id,d=>{d.bots=(d.bots??[]).filter(b=>b.id!==botId);});}
 startConversation(id:string,channelId:string,minSeconds=5,maxSeconds=30){const channel=this.servers[id]?.channels.find(c=>c.id===channelId);if(!channel||!["text","thread"].includes(channel.type))throw Error("Choose a local text channel");const key=id+":"+channelId;this.stopConversation(id,channelId);const session=new BotConversation();session.start({channelId,bots:()=>this.servers[id]?.bots??[],minSeconds,maxSeconds,append:async(m:BotMessage)=>{await this.edit(id,d=>{if(!d.channels.some(c=>c.id===channelId))throw Error("Channel removed");d.messages=[...(d.messages??[]),m].slice(-10000);});},onError:()=>this.conversations.delete(key)});this.conversations.set(key,session);}
 stopConversation(id:string,channelId:string){const key=id+":"+channelId;this.conversations.get(key)?.stop();this.conversations.delete(key);}
 stopAll(){for(const session of this.conversations.values())session.stop();this.conversations.clear();}
 async create(name:string){const id="local-"+Date.now()+"-"+Math.random().toString(36).slice(2);await this.import(id,JSON.stringify({server:{name,memberCount:1,onlineCount:1},channels:[],members:[],roles:[],messages:[]}));return id;}
 async addChannel(id:string,channel:Channel){await this.edit(id,d=>d.channels.push(channel));}
 async renameChannel(id:string,channelId:string,name:string){await this.edit(id,d=>{const c=d.channels.find(c=>c.id===channelId);if(!c)throw Error("Unknown channel");c.name=name;});}
 async deleteChannel(id:string,channelId:string){await this.edit(id,d=>{const removed=new Set([channelId]);let changed=true;while(changed){changed=false;for(const c of d.channels)if(c.parent&&removed.has(c.parent)&&!removed.has(c.id)){removed.add(c.id);changed=true;}}d.channels=d.channels.filter(c=>!removed.has(c.id));d.messages=(d.messages??[]).filter((m:any)=>!removed.has(m?.channelId));for(const cid of removed)this.stopConversation(id,cid);});}
 async editMessage(id:string,messageId:string,content:string){if(typeof content!=="string"||content.length>4000)throw Error("Invalid message");await this.edit(id,d=>{const m=(d.messages??[]).find((v:any)=>v?.id===messageId) as any;if(!m)throw Error("Unknown message");m.text=content;});}
 async deleteMessage(id:string,messageId:string){await this.edit(id,d=>{d.messages=(d.messages??[]).filter((m:any)=>m?.id!==messageId);});}
 async editBot(id:string,botId:string,changes:Partial<Omit<BotProfile,"id">>){await this.edit(id,d=>{const b=d.bots?.find(v=>v.id===botId);if(!b)throw Error("Unknown bot");Object.assign(b,changes,{id:botId});});}
 export(id:string){if(!this.servers[id])throw Error("Unknown server");return JSON.stringify(this.servers[id],null,2);}
 remove(id:string){const task=this.queue.then(async()=>{for(const c of this.servers[id]?.channels??[])this.stopConversation(id,c.id);const next={...this.servers};delete next[id];await this.storage.write(JSON.stringify(next));this.servers=next;});this.queue=task.catch(()=>{});return task;}
}

export function normalizeServerCode(raw:string):Server {
 if(raw.length>5*1024*1024)throw Error("JSON exceeds 5 MB");
 const data=JSON.parse(raw);if(!data||typeof data!=="object"||Array.isArray(data))throw Error("Expected JSON object");
 const g=data.server??data.guild??data;
 const server={...g,memberCount:g.memberCount??0,onlineCount:g.onlineCount??0};
 const channels:Channel[]=Array.isArray(data.channels)?data.channels.map((c:any,i:number)=>({...c,id:String(c.id??"local-channel-"+i),type:c.type??"text",parent:c.parent?String(c.parent):undefined})):[];
 if(!Array.isArray(data.channels)){for(const [key,type] of [["channelCount","text"],["voiceCount","voice"],["threadCount","thread"]] as const){const n=g[key]??0;if(!Number.isSafeInteger(n)||n<0||n>500||channels.length+n>500)throw Error("Invalid channel count");for(let i=0;i<n;i++)channels.push({id:"local-"+type+"-"+i,name:type+"-"+(i+1),type});}}
 if(channels.length>500)throw Error("Too many channels");
 for(const [key,max] of [["members",2000],["roles",250],["messages",10000]] as const)if(data[key]!==undefined&&(!Array.isArray(data[key])||data[key].length>max))throw Error("Invalid "+key);
 return {server,channels,members:data.members,roles:data.roles,messages:data.messages,bots:Array.isArray(data.bots)?data.bots.slice(0,500):[]};
}
