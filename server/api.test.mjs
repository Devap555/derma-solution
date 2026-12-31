import { test } from 'node:test'
import assert from 'node:assert/strict'
import { once } from 'node:events'
import { randomUUID } from 'node:crypto'
import { MongoClient } from 'mongodb'
import { createApp } from './api.mjs'
import { demoPassword } from '../src/domain.ts'

test('MongoDB catalogue, role checks, order calculations and status transitions', async t => {
  const client = new MongoClient('mongodb://127.0.0.1:27017',{serverSelectionTimeoutMS:4000})
  const dbName = 'derma_test_' + randomUUID().replaceAll('-','')
  await client.connect()
  t.after(async () => {
    try { await client.db(dbName).dropDatabase() } finally { await client.close() }
  })
  const app = await createApp({client,dbName,secret:randomUUID(),demo:true})
  const server = app.listen(0,'127.0.0.1')
  await once(server,'listening')
  t.after(() => server.close())
  const base = 'http://127.0.0.1:'+server.address().port+'/api/'
  let cookie=''
  async function request(endpoint,status=200,input,method=input?'POST':'GET') {
    const r=await fetch(base+endpoint,{method,body:input?JSON.stringify(input):undefined,
      headers:{'Content-Type':'application/json','X-Derma-Request':'1',cookie}})
    if (r.headers.has('set-cookie')) cookie = r.headers.get('set-cookie').split(';')[0]
    const data=await r.json()
    assert.equal(r.status,status,endpoint+' '+JSON.stringify(data.error))
    return data
  }
  const login=role=>request('login',200,{email:role+'@dermasolution.com',password:demoPassword})
  const start=await request('state')
  assert.equal(start.state.products.length,31)
  assert.equal(start.state.companies.length,5)
  assert.deepEqual(start.state.team,[])
  assert.equal(start.user,null)
  await request('orders',401)
  const catalog=await login('catalog')
  assert.equal(catalog.user.verifier,'')
  const change={revision:catalog.revision,action:'Edit catalogue',changes:{products:catalog.state.products}}
  change.changes.products[0].mrp=10000
  change.changes.products[0].discount=15
  change.changes.products[0].moq=2
  await request('admin/team',403,change,'PATCH')
  const {revision}=await request('admin/products',200,change,'PATCH')
  await request('admin/products',409,change,'PATCH')
  await request('logout',200,{})
  const contact={organization:'Test',contact:'Buyer',phone:'9999999999',city:'Pune'}
  await request('orders',400,{contact,bag:{'pack-01':1},revision})
  await request('orders',400,{contact,bag:{'pack-01':2.1},revision})
  const order=await request('orders',201,{contact,bag:{'pack-01':2},unit:1,revision})
  assert.equal(order.items[0].unit,8500)
  assert.deepEqual((await request('state')).state.orders,[])
  const sales=await login('sales')
  assert.equal(sales.state.orders.length,1)
  await request('admin/products',403,{...change,revision},'PATCH')
  const edit=(status,expected=200)=>request('orders/'+order.id,expected,{previous:'New',status,notes:'OK'},'PATCH')
  await edit('Dispatched',409)
  await edit('Quoted')
  assert.equal((await request('orders'))[0].status,'Quoted')
  const owner=await login('owner')
  assert.equal(owner.state.team.length,4)
  assert.ok(owner.state.team.every(u=>!u.salt && !u.verifier))
  assert.equal(owner.state.products[0].mrp,10000)
  await request('logout',200,{})
  const message={...contact,topic:'Delivery',email:'buyer@example.com',message:'Do you deliver to our clinic?'}
  await request('contact',400,{...message,message:' '})
  await request('contact',400,{...message,phone:'bad'})
  await request('contact',400,{...message,email:'bad'})
  const receipt=await request('contact',201,message)
  assert.match(receipt.id,/^MSG-/)
  assert.deepEqual((await request('state')).state.orders,[])
  assert.deepEqual((await login('editor')).state.orders,[])
  const messages=(await login('sales')).state.orders
  assert.equal(messages.find(o=>o.id===receipt.id).inquiry.message,message.message)
  const update=status=>({previous:'New',status,notes:'Reviewed'})
  await request('orders/'+receipt.id,409,update('Quoted'),'PATCH')
  await request('orders/'+receipt.id,200,update('Closed'),'PATCH')
  await request('logout',200,{})
  await request('orders',401)
})
