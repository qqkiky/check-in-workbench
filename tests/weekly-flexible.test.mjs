import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const built=await build({stdin:{contents:"export * from './src/utils/recurrence';export * from './src/services/todayAgenda';export * from './src/services/calendarPlan'",resolveDir:process.cwd()},bundle:true,write:false,format:'esm',platform:'node'})
const {taskRecordOnDate,taskOccursOnDate,recurrenceShortLabel,buildTodayAgenda,buildCalendarEvents}=await import('data:text/javascript;base64,'+Buffer.from(built.outputFiles[0].text).toString('base64'))
const task={id:'weekly',title:'大扫除',recurrence:'weekly',weeklyFlexible:true,scheduledDate:'2026-12-07',createdAt:1,updatedAt:1,categoryId:'life'}
const at=day=>new Date(day+'T12:00:00')
const record={id:'done',taskId:task.id,date:'2026-12-09',completedAt:at('2026-12-09').getTime()}

test('any day may complete a weekly task and it stays absent from pending for the rest of the week',()=>{
 for(const day of ['2026-12-07','2026-12-08','2026-12-09','2026-12-10','2026-12-13'])assert.equal(buildTodayAgenda([task],[],at(day),at(day)).pending.length,1)
 for(const day of ['2026-12-09','2026-12-10','2026-12-13'])assert.equal(buildTodayAgenda([task],[record],at(day),at(day)).pending.length,0)
 assert.equal(buildTodayAgenda([task],[record],at('2026-12-09'),at('2026-12-09')).completed.length,1)
 assert.equal(buildTodayAgenda([task],[record],at('2026-12-10'),at('2026-12-10')).completed.length,0)
 assert.equal(buildTodayAgenda([task],[],at('2026-12-10'),at('2026-12-10')).pending.length,1)
})
test('Monday resets the task across month and year boundaries without deleting previous records',()=>{
 assert.equal(buildTodayAgenda([task],[record],at('2026-12-14'),at('2026-12-14')).pending.length,1)
 const old={...record,date:'2027-01-01'},t={...task,scheduledDate:'2026-12-28'}
 assert.equal(taskRecordOnDate(t,[old],'2027-01-03'),old)
 assert.equal(taskRecordOnDate(t,[old],'2027-01-04'),undefined)
 assert.equal(taskRecordOnDate(t,[old],'2026-12-31'),old)
})
test('start dates, archival and existing fixed-weekday tasks retain their own rules',()=>{
 assert.equal(taskOccursOnDate(task,at('2026-12-06')),false)
 assert.equal(taskOccursOnDate({...task,archivedAt:1},at('2026-12-08')),false)
 const fixed={...task,weeklyFlexible:false,weekdays:[3]}
 assert.equal(taskOccursOnDate(fixed,at('2026-12-08')),false)
 assert.equal(taskOccursOnDate(fixed,at('2026-12-09')),true)
 assert.equal(taskRecordOnDate(fixed,[record],'2026-12-10'),undefined)
 assert.match(recurrenceShortLabel(task),/每周一次/)
})
test('flexible tasks never generate daily calendar reminders even if an old clock remains',()=>{
 assert.deepEqual(buildCalendarEvents({...task,scheduledTime:'09:00',reminderEnabled:true},[],at('2026-12-08')),[])
})
