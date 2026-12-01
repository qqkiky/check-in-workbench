import { Capacitor, registerPlugin } from '@capacitor/core'
import { appStorage, flushPrivateStorage } from './appStorage'
import { useStore } from '@/store'
import { observeScheduleChanges } from './coach'
const Native=registerPlugin<{sync(options:{events:unknown[]}):Promise<void>}>('CoachReminders')
const KEY='wb.coach.reminders.v1'
let queue=Promise.resolve()
export function syncCoachReminders(){
 if(Capacitor.getPlatform()!=='android')return Promise.resolve()
 queue=queue.catch(()=>{}).then(async()=>{await flushPrivateStorage();await Native.sync({events:[]})})
 return queue
}
let started=false
export function initCoachReminders(){
 if(started||Capacitor.getPlatform()!=='android')return
 started=true
 let previous=useStore.getState().tasks.map(task=>({...task})),signature=''
 const sync=()=>{
  const state=useStore.getState();if(!state.initialized)return
  observeScheduleChanges(previous,state.tasks);previous=state.tasks.map(task=>({...task}))
  // Calendar owns task notifications; retire the previous local follow-up setting.
  let legacy:{enabled?:boolean}={}
  try{legacy=JSON.parse(appStorage.getItem(KEY)||'{}')??{}}catch{/* Ignore an invalid legacy setting. */}
  if(legacy.enabled)appStorage.setItem(KEY,JSON.stringify({...legacy,enabled:false}))
  const next=JSON.stringify([state.tasks,state.records])
  if(next===signature)return
  signature=next
  void syncCoachReminders().catch(()=>{signature='';window.dispatchEvent(new Event('coach-reminder-error'))})
 }
 useStore.subscribe(sync)
 window.addEventListener('coach-settings-saved',()=>{signature='';sync()})
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){signature='';sync()}})
 setInterval(()=>{if(document.visibilityState==='visible'){signature='';sync()}},3600000)
 sync()
}
