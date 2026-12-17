import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['src/utils/accounting.ts'],bundle:true,write:false,format:'esm',platform:'node'})
const {parseExactAmount,filterTransactions,filterTransfers,monthRange}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const tx=(id,amount,patch={})=>({id,type:'expense',categoryId:'food',accountId:'cash',datetime:new Date(2026,11,17).getTime(),amount,...patch})
test('exact amount matches cents with or without trailing zeros and never matches note text or a substring',()=>{
 const rows=[tx('exact',28.3),tx('other',128.3,{note:'28.30'}),tx('cent',28.31),tx('float',0.1+0.2)]
 assert.deepEqual(filterTransactions(rows,{amount:'28.30'}).map(t=>t.id),['exact'])
 assert.deepEqual(filterTransactions(rows,{amount:' 28.3 '}).map(t=>t.id),['exact'])
 assert.deepEqual(filterTransactions(rows,{amount:'0.30'}).map(t=>t.id),['float'])
 assert.equal(filterTransactions(rows,{amount:''}).length,4)
 for(const amount of ['28.301','abc','100-500','90071992547410'])assert.equal(filterTransactions(rows,{amount}).length,0)
 assert.equal(parseExactAmount('0'),0)
})
test('amount combines with account, direction, category, note and period filters',()=>{
 const rows=[tx('match',28.3,{note:'午饭'}),tx('income',28.3,{type:'income'}),tx('bank',28.3,{accountId:'bank'}),tx('shop',28.3,{categoryId:'shop'}),tx('last',28.3,{datetime:new Date(2026,10,17).getTime()})]
 const {start,end}=monthRange(2026,12)
 assert.deepEqual(filterTransactions(rows,{amount:'28.3',type:'expense',categoryId:'food',accountId:'cash',search:'午饭',from:start.getTime(),to:end.getTime()}).map(t=>t.id),['match'])
})
test('transfer amount filtering uses the transferred principal rather than its fee',()=>{
 const rows=[{id:'principal',amount:28.3,fee:1,datetime:1,fromAccountId:'cash',toAccountId:'bank'},{id:'fee',amount:100,fee:28.3,datetime:2,fromAccountId:'cash',toAccountId:'bank'}]
 assert.deepEqual(filterTransfers(rows,{amount:'28.30',accountId:'bank'}).map(t=>t.id),['principal'])
})
