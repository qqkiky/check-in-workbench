import test from 'node:test'
import assert from 'node:assert/strict'
import {build} from 'esbuild'
const bundle=await build({entryPoints:['src/utils/amountCalculator.ts'],bundle:true,write:false,format:'esm',platform:'node'})
const {calculateAmount,pressAmountKey}=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].text).toString('base64'))
const type=(keys,start='')=>[...keys].reduce(pressAmountKey,start)

test('money addition and subtraction use exact cents and can save without equals',()=>{
 assert.equal(calculateAmount(type('28.5+12-5')),35.5)
 assert.equal(calculateAmount('0.1+0.2-0.3'),0)
 assert.equal(calculateAmount('1000.99-999.98'),1.01)
 assert.equal(type('28.5+12-5='),'35.5')
 assert.equal(type('+2=',type('28.5+12-5=')),'37.5')
 assert.equal(calculateAmount('5-10'),-5)
})
test('incomplete expressions and unsafe amounts cannot be saved',()=>{
 for(const text of ['', '12+', '.', '1.234', '12+alert(1)', '90071992547410'])assert.equal(calculateAmount(text),null,text)
 assert.equal(pressAmountKey('12+','='),'12+')
 assert.equal(calculateAmount('90071992547409.91+0.01'),null)
})
test('editing supports replacing operators, decimals, backspace, and clearing',()=>{
 assert.equal(type('12+-2='),'10')
 assert.equal(type('.12.3'),'0.12')
 assert.equal(type('00'),'0')
 assert.equal(pressAmountKey('12+3','del'),'12+')
 assert.equal(type('2',pressAmountKey('12+3','del')),'12+2')
 assert.equal(pressAmountKey('12+3','C'),'')
})
